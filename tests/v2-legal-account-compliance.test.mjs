import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const { getOperatorDisclosure } = await import('../web/src/lib/legal/operatorInfo.ts');
const { createAccountRightsHandlers } = await import('../web/src/lib/legal/accountHandlers.ts');
const { FOUNDER_EMAIL } = await import('../web/src/lib/founder.ts');
const { resetRateLimitStore } = await import('../web/src/lib/security/rate-limit.ts');
const { copy } = await import('../web/src/prototype/i18n.ts');

async function withEnv(overrides, fn) {
  const saved = new Map();
  for (const [key, value] of Object.entries(overrides)) {
    saved.set(key, process.env[key]);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await fn();
  } finally {
    for (const [key, value] of saved.entries()) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test('operatorInfo: never fabricates unverified registration fields and honors NEXT_PUBLIC_OPERATOR_*', async () => {
  await withEnv(
    {
      NEXT_PUBLIC_OPERATOR_LEGAL_NAME: undefined,
      NEXT_PUBLIC_OPERATOR_TAX_ID: '   ',
      NEXT_PUBLIC_OPERATOR_REPRESENTATIVE: undefined,
      NEXT_PUBLIC_OPERATOR_ADDRESS: undefined,
      NEXT_PUBLIC_OPERATOR_PHONE: undefined,
      NEXT_PUBLIC_OPERATOR_EMAIL: undefined,
      NEXT_PUBLIC_OPERATOR_MOIT_URL: undefined,
    },
    () => {
      const info = getOperatorDisclosure();
      assert.equal(info.brandName, 'Zero Council');
      assert.equal(info.legalEntityName, null);
      assert.equal(info.taxId, null);
      assert.equal(info.registeredAddress, null);
      assert.equal(info.moitBadgeUrl, null);
      assert.equal(info.supportEmail, 'nguyenchithang2804@gmail.com');
    }
  );

  await withEnv(
    {
      NEXT_PUBLIC_OPERATOR_LEGAL_NAME: 'Công ty TNHH MTV Zero Council',
      NEXT_PUBLIC_OPERATOR_TAX_ID: '0319998887',
      NEXT_PUBLIC_OPERATOR_REPRESENTATIVE: 'Nguyễn Chí Thắng',
      NEXT_PUBLIC_OPERATOR_ADDRESS: 'TP. Hồ Chí Minh, Việt Nam',
      NEXT_PUBLIC_OPERATOR_MOIT_URL: 'http://online.gov.vn/Home/WebDetails/99999',
    },
    () => {
      const info = getOperatorDisclosure();
      assert.equal(info.legalEntityName, 'Công ty TNHH MTV Zero Council');
      assert.equal(info.taxId, '0319998887');
      assert.equal(info.legalRepresentative, 'Nguyễn Chí Thắng');
      assert.equal(info.registeredAddress, 'TP. Hồ Chí Minh, Việt Nam');
      assert.equal(info.moitBadgeUrl, 'http://online.gov.vn/Home/WebDetails/99999');
    }
  );
});

test('accountHandlers GET /api/account/export: enforces auth and exports portable JSON with zero API key secrets', async () => {
  resetRateLimitStore();
  let caller = null;

  const handlers = createAccountRightsHandlers({
    resolveCaller: async () =>
      caller
        ? { user: caller, denied: null }
        : { user: null, denied: Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 }) },
    getUser: async (email) => ({ email, role: 'user', createdAt: '2026-12-01T00:00:00.000Z' }),
    effectivePlan: async () => ({ planId: 'pro', expiresAt: '2026-12-31T00:00:00.000Z' }),
    listGrants: async (email) => [
      {
        id: 'g1',
        userEmail: email,
        planId: 'pro',
        source: 'payos',
        orderCode: 99001,
        percent: null,
        startsAt: '2026-12-01T00:00:00.000Z',
        expiresAt: '2026-12-31T00:00:00.000Z',
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    listBots: async () => [
      {
        id: 'b1',
        name: 'Strategist',
        instruction: 'Analyze tradeoffs',
        provider: 'openai',
        model: 'gpt-4o-mini',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    listConversations: async () => [
      {
        id: 'c1',
        kind: 'group',
        title: 'Product Council',
        roster: ['bot:b1'],
        mode: 'chain',
        messages: [{ id: 'm1', authorId: 'user', body: 'Hello council', mentioned: [] }],
        turns: 1,
        stoppedBy: null,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    listProviderKeys: async () => [
      {
        provider: 'openai',
        model: 'gpt-4o-mini',
        models: ['gpt-4o-mini'],
        updatedAt: '2026-12-01T00:00:00.000Z',
        encrypted: 'MUST_NEVER_BE_EXPORTED_CIPHERTEXT',
        apiKey: 'sk-MUST_NEVER_BE_EXPORTED_PLAINTEXT',
      },
    ],
    listOrdersByUser: async (email) => [
      {
        orderCode: 99001,
        planId: 'pro',
        amountVnd: 139000,
        amountUsd: '5.99',
        status: 'PAID',
        createdAt: '2026-12-01T00:00:00.000Z',
        userEmail: email,
      },
    ],
    deleteAllConversations: async () => 0,
    deleteAllBots: async () => 0,
    deleteAllProviderKeys: async () => 0,
    deleteUserAccountRecord: async () => true,
  });

  const unauth = await handlers.GET(new Request('https://zerocouncil.app/api/account/export'));
  assert.equal(unauth.status, 401);

  caller = { id: 'usr-1', email: 'member@zerocouncil.app' };
  const res = await handlers.GET(new Request('https://zerocouncil.app/api/account/export'));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-disposition') ?? '', /zero-council-personal-data\.json/);

  const rawText = await res.text();
  assert.equal(rawText.includes('MUST_NEVER_BE_EXPORTED'), false);
  assert.equal(rawText.includes('sk-'), false);

  const archive = JSON.parse(rawText);
  assert.equal(archive.schema, 'zero-council-personal-data-v1');
  assert.equal(archive.account.email, 'member@zerocouncil.app');
  assert.equal(archive.plan.activePlanId, 'pro');
  assert.equal(archive.bots.length, 1);
  assert.equal(archive.conversations[0].mode, 'chain');
  assert.equal(archive.orders[0].userEmail, undefined);
});

test('accountHandlers DELETE /api/account: enforces CSRF, auth, founder guard, confirmation, and full data erasure', async () => {
  resetRateLimitStore();
  let caller = { id: 'usr-del', email: 'member@zerocouncil.app' };
  const deletedSteps = [];

  const handlers = createAccountRightsHandlers({
    resolveCaller: async () =>
      caller
        ? { user: caller, denied: null }
        : { user: null, denied: Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 }) },
    getUser: async () => null,
    effectivePlan: async () => null,
    listGrants: async () => [],
    listBots: async () => [],
    listConversations: async () => [],
    listProviderKeys: async () => [],
    listOrdersByUser: async () => [],
    deleteAllConversations: async (email) => {
      deletedSteps.push(`conversations:${email}`);
    },
    deleteAllBots: async (email) => {
      deletedSteps.push(`bots:${email}`);
    },
    deleteAllProviderKeys: async (email) => {
      deletedSteps.push(`keys:${email}`);
    },
    deleteUserAccountRecord: async (email) => {
      deletedSteps.push(`account:${email}`);
    },
    deleteAuthUser: async (id) => {
      deletedSteps.push(`auth:${id}`);
    },
  });

  await withEnv({ NEXT_PUBLIC_SITE_URL: 'https://zerocouncil.app' }, async () => {
    // Missing Origin -> 403 CSRF
    const noOrigin = await handlers.DELETE(
      new Request('https://zerocouncil.app/api/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE' }),
      })
    );
    assert.equal(noOrigin.status, 403);

    // Founder protected -> 403
    caller = { id: 'usr-founder', email: FOUNDER_EMAIL };
    const founderRes = await handlers.DELETE(
      new Request('https://zerocouncil.app/api/account', {
        method: 'DELETE',
        headers: { Origin: 'https://zerocouncil.app', 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE' }),
      })
    );
    assert.equal(founderRes.status, 403);
    assert.deepEqual(await founderRes.json(), { ok: false, error: 'FOUNDER_ACCOUNT_PROTECTED' });

    // Missing explicit confirmation -> 400
    caller = { id: 'usr-del', email: 'member@zerocouncil.app' };
    const missingConfirm = await handlers.DELETE(
      new Request('https://zerocouncil.app/api/account', {
        method: 'DELETE',
        headers: { Origin: 'https://zerocouncil.app', 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'yes' }),
      })
    );
    assert.equal(missingConfirm.status, 400);
    assert.equal(deletedSteps.length, 0);

    // Valid DELETE -> 200 and purges every store + auth user
    const okRes = await handlers.DELETE(
      new Request('https://zerocouncil.app/api/account', {
        method: 'DELETE',
        headers: { Origin: 'https://zerocouncil.app', 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE' }),
      })
    );
    assert.equal(okRes.status, 200);
    assert.deepEqual(await okRes.json(), { ok: true });
    assert.deepEqual(deletedSteps.sort(), [
      'account:member@zerocouncil.app',
      'auth:usr-del',
      'bots:member@zerocouncil.app',
      'conversations:member@zerocouncil.app',
      'keys:member@zerocouncil.app',
    ]);
  });
});

test('Vietnam & international legal compliance UI contracts: consent checkbox, cookie preferences, and statutory policies', () => {
  const signUpSrc = fs.readFileSync(
    path.join(repoRoot, 'web', 'src', 'prototype', 'components', 'SignUpView.tsx'),
    'utf8'
  );
  assert.match(signUpSrc, /id="signup-legal-consent"/);
  assert.match(signUpSrc, /useState\(false\)/, 'Sign-up consent checkbox must default to unchecked');

  const footerSrc = fs.readFileSync(
    path.join(repoRoot, 'web', 'src', 'prototype', 'components', 'Footer.tsx'),
    'utf8'
  );
  assert.match(footerSrc, /id="footer-cookie-preferences-btn"/);
  assert.match(footerSrc, /resetAnalyticsConsent/);

  const accountViewSrc = fs.readFileSync(
    path.join(repoRoot, 'web', 'src', 'prototype', 'components', 'AccountView.tsx'),
    'utf8'
  );
  assert.match(accountViewSrc, /id="account-export-data-btn"/);
  assert.match(accountViewSrc, /id="account-delete-open-btn"/);
  assert.match(accountViewSrc, /id="account-delete-confirm-input"/);

  // Verify statutory coverage in both EN and VI legal policies
  const enPrivacyText = JSON.stringify(copy.en.legal.privacy);
  const viPrivacyText = JSON.stringify(copy.vi.legal.privacy);
  assert.match(enPrivacyText, /13\/2023\/NĐ-CP/);
  assert.match(enPrivacyText, /GDPR/);
  assert.match(enPrivacyText, /CCPA\/CPRA/);
  assert.match(viPrivacyText, /13\/2023\/NĐ-CP/);
  assert.match(viPrivacyText, /Luật Bảo vệ dữ liệu cá nhân/);

  const enTermsText = JSON.stringify(copy.en.legal.terms);
  const viTermsText = JSON.stringify(copy.vi.legal.terms);
  assert.match(enTermsText, /52\/2013\/NĐ-CP/);
  assert.match(enTermsText, /EU AI Act/);
  assert.match(viTermsText, /Luật Bảo vệ quyền lợi người tiêu dùng 2023/);
});
