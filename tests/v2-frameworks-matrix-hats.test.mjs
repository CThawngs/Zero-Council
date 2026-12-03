import test from 'node:test';
import assert from 'node:assert/strict';

import {
  HAT_ORDER,
  MATRIX_CRITERIA_ORDER,
  buildDefaultDecisionMatrix,
  scoreMatrix,
} from '../web/src/lib/deliberation/plan.ts';
import {
  buildConclusionPrompt,
  buildFallbackConclusion,
  parseConclusionResponse,
} from '../web/src/prototype/chat/conclusion.ts';

const ANALYST = {
  id: 'bot:chair',
  name: 'Chair Analyst',
  archetype: 'Strategist',
  model: 'gpt-4o',
  provider: 'openai',
  colorToken: 'persona-sage',
  colorHex: '#7C9885',
  stance: 'Balanced synthesis',
  instructions: 'Synthesize clearly',
  sampleQuote: '',
};

test('scoreMatrix computes weighted totals and shifts leading option dynamically when sliders move', () => {
  const base = buildDefaultDecisionMatrix({
    optionA: 'Full rollout',
    optionB: 'Pilot first',
    optionC: 'Hold',
  });

  // Under balanced weights (cost:3, speed:4, risk:4, reversibility:3 -> maxTotal 140), Pilot leads.
  const initial = scoreMatrix(base);
  assert.equal(initial.maxTotal, 140);
  assert.equal(initial.leaderId, 'optionB');
  assert.deepEqual(
    initial.criteria.map((c) => c.id),
    MATRIX_CRITERIA_ORDER
  );

  // When only Speed matters (speed:5, everything else 0), Full rollout (speed 8 -> 40) beats Pilot (speed 7 -> 35).
  const speedOnly = scoreMatrix(base, { cost: 0, speed: 5, risk: 0, reversibility: 0 });
  assert.equal(speedOnly.maxTotal, 50);
  assert.equal(speedOnly.leaderId, 'optionA');
  assert.equal(speedOnly.options.find((o) => o.id === 'optionA')?.total, 40);
  assert.equal(speedOnly.options.find((o) => o.id === 'optionB')?.total, 35);

  // Zeroing all weights produces leaderId = null rather than a bogus winner.
  const zeroed = scoreMatrix(base, { cost: 0, speed: 0, risk: 0, reversibility: 0 });
  assert.equal(zeroed.maxTotal, 0);
  assert.equal(zeroed.leaderId, null);
});

test('buildConclusionPrompt and parseConclusionResponse synthesize Scenarios, Six Thinking Hats, and Decision Matrix', () => {
  const enPrompt = buildConclusionPrompt('SaaS Pricing Shift', '[Bot A]: Try hybrid.', ANALYST, 'en');
  const viPrompt = buildConclusionPrompt('Đổi mô hình giá', '[Bot A]: Thử hybrid.', ANALYST, 'vi');
  assert.match(enPrompt.prompt, /"hats"/);
  assert.match(enPrompt.prompt, /"matrix"/);
  assert.match(viPrompt.prompt, /"hats"/);
  assert.match(viPrompt.prompt, /"matrix"/);

  const fallback = buildFallbackConclusion(
    'SaaS Pricing Shift',
    [{ id: '1', authorId: 'bot:chair', body: 'Run a 14-day pilot.', mentioned: [] }],
    [ANALYST],
    ANALYST,
    'en'
  );
  assert.equal(fallback.hats.length, 6);
  assert.deepEqual(
    fallback.hats.map((h) => h.id),
    HAT_ORDER
  );
  assert.equal(fallback.matrix.options.length, 3);

  const llmJson = JSON.stringify({
    summary: 'Adopt hybrid managed credits + BYOK.',
    dissent: 'Pure BYOK caps casual conversion.',
    recommendation: 'Launch a 30-day hybrid tier.',
    scenarios: {
      good: { title: 'Upside', description: 'Higher conversion.', actions: ['Ship credits'] },
      normal: { title: 'Baseline', description: 'Steady growth.', actions: ['Monitor CAC'] },
      bad: { title: 'Downside', description: 'Token margin squeeze.', actions: ['Cap free tier'] },
    },
    hats: {
      white: 'Free conversion is 2.1% today.',
      red: 'Non-technical buyers dislike pasting API keys.',
      black: 'Uncapped token usage could erode margin.',
      yellow: 'Managed credits unlock 10x larger TAM.',
      green: 'Offer 0%-markup BYOK alongside topped-up AI credits.',
      blue: 'Review gross margin after first 100 paid users.',
    },
    matrix: {
      weights: { cost: 4, speed: 5, risk: 4, reversibility: 5 },
      options: [
        { id: 'optionA', label: 'Hybrid Credits + BYOK', scores: { cost: 8, speed: 8, risk: 8, reversibility: 9 } },
        { id: 'optionB', label: 'Pure BYOK Pass', scores: { cost: 9, speed: 9, risk: 7, reversibility: 7 } },
        { id: 'optionC', label: 'All-you-can-eat SaaS', scores: { cost: 3, speed: 6, risk: 3, reversibility: 4 } },
      ],
    },
  });

  const parsed = parseConclusionResponse(llmJson, fallback, ANALYST, 'en');
  assert.equal(parsed.hats.find((h) => h.id === 'green')?.insight, 'Offer 0%-markup BYOK alongside topped-up AI credits.');
  assert.equal(parsed.matrix.options[0].label, 'Hybrid Credits + BYOK');
  const scored = scoreMatrix(parsed.matrix);
  assert.equal(scored.leaderId, 'optionA');
});
