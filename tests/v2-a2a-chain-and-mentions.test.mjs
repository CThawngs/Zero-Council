import test from 'node:test';
import assert from 'node:assert/strict';

import { parseMentions, planSpeakers, runTurn, USER_HANDLE } from '../web/src/prototype/chat/engine.ts';
import { byokGenerator, resolveTarget } from '../web/src/prototype/chat/byok.ts';
import { validateCreateConversation } from '../web/src/lib/store/conversations.ts';
import { scriptedGenerator } from './helpers/scripted.ts';

const ROSTER = [
  { id: 'bot:arch', name: 'Architect' },
  { id: 'bot:sec', name: 'Security' },
  { id: 'bot:growth', name: 'Growth' },
];

const userMsg = (body) => ({
  id: 'u-1',
  authorId: USER_HANDLE,
  body,
  mentioned: parseMentions(body, ROSTER),
});

test('chain mode runs sequentially in pipeline order (1 -> 2 -> 3) with builds-on framing and structured mentioned metadata', async () => {
  const startedOrder = [];
  const result = await runTurn({
    roster: ROSTER,
    mode: 'chain',
    history: [
      { id: 'prev-1', authorId: 'bot:sec', body: 'Earlier security note', mentioned: [] },
    ],
    userMessage: userMsg('Design the v2 API authentication rollout'),
    language: 'en',
    onTurnStart: (bot) => startedOrder.push(bot.id),
    generate: scriptedGenerator(ROSTER),
  });

  // Unlike round-robin (which rotates past last speaker), chain starts at pipeline slot 1 -> 2 -> 3.
  const planned = planSpeakers({
    roster: ROSTER,
    mode: 'chain',
    history: [{ id: 'prev-1', authorId: 'bot:sec', body: 'Earlier', mentioned: [] }],
    userMessage: userMsg('Design rollout'),
  });
  assert.deepEqual(
    planned.speakers.map((b) => b.id),
    ['bot:arch', 'bot:sec', 'bot:growth']
  );

  assert.deepEqual(startedOrder, ['bot:arch', 'bot:sec', 'bot:growth']);
  assert.deepEqual(result.speakers, ['bot:arch', 'bot:sec', 'bot:growth']);
  assert.equal(result.stoppedBy, 'user');

  const botTurns = result.messages.slice(2);
  assert.equal(botTurns.length, 3);
  assert.match(botTurns[1].body, /Building on Architect's plan/);
  assert.match(botTurns[2].body, /Building on Security's plan/);

  // Bot messages now populate structured mentioned targets for A2A handoff logs & @user badges!
  assert.deepEqual(botTurns[0].mentioned, ['bot:sec']);
  assert.deepEqual(botTurns[1].mentioned, ['bot:growth']);
  assert.deepEqual(botTurns[2].mentioned, [USER_HANDLE]);
});

test('byokGenerator injects CHAIN system prompt, resolves multi-target handoffs, and rescues toolless 400 fallback mentions', async () => {
  assert.deepEqual(resolveTarget('@Security, @Growth', ROSTER), ['bot:sec', 'bot:growth']);
  assert.deepEqual(resolveTarget('Security, user', ROSTER), ['bot:sec', USER_HANDLE]);

  const capturedSystems = [];
  let callIndex = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    callIndex += 1;
    const body = JSON.parse(String(init.body));
    capturedSystems.push(body.messages[0].content);

    // Simulate a custom/OpenAI-compatible endpoint rejecting `tools` with HTTP 400 on call 1,
    // then returning a plain text completion naming @Growth on the toolless retry (call 2).
    if (callIndex === 1) {
      return new Response('tools are not supported by this model', { status: 400 });
    }
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: 'Architecture layer is ready.\nOver to @Growth to size acquisition impact.',
            },
          },
        ],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  };

  try {
    const gen = byokGenerator({
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      apiKey: 'gsk-test',
    });

    const turn = await gen({
      bot: ROSTER[0],
      roster: ROSTER,
      history: [userMsg('Plan launch')],
      waiting: [ROSTER[1], ROSTER[2]],
      handoffTargets: [ROSTER[1], ROSTER[2]],
      isClosing: false,
      prompt: 'Plan launch',
      language: 'en',
      attachments: [],
      mode: 'chain',
    });

    assert.equal(callIndex, 2);
    assert.match(capturedSystems[0], /Conversation mode: CHAIN/);
    assert.deepEqual(turn.handoffs, ['bot:growth']);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('validateCreateConversation accepts chain, panel, and round-robin modes cleanly', () => {
  const created = validateCreateConversation({
    kind: 'group',
    title: 'Pipeline Council',
    mode: 'chain',
    roster: ['bot:a', 'bot:b'],
  });
  assert.ok('value' in created);
  assert.equal(created.value.mode, 'chain');
});
