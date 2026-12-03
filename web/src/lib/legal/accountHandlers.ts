/**
 * Testable self-serve personal data export (Decree 13/2023/NĐ-CP Art. 9, GDPR Art. 20)
 * and account erasure handlers (Decree 13/2023/NĐ-CP Art. 16, GDPR Art. 17).
 */

import { isFounder } from '../founder.ts';
import type { Order } from '../payos/orders.ts';
import { enforceRateLimit } from '../security/rate-limit.ts';
import { readBoundedJson, verifySameOrigin } from '../security/request-guard.ts';
import type { AccountUser, Grant } from '../store/account.ts';
import type { BotRecord } from '../store/bots.ts';
import type { ConversationRecord } from '../store/conversations.ts';
import type { ProviderKeyRecord } from '../store/providerKeys.ts';

export interface AuthenticatedCaller {
  user: { id: string; email: string } | null;
  denied: Response | null;
}

export interface AccountRightsDeps {
  resolveCaller: () => Promise<AuthenticatedCaller>;
  getUser: (email: string) => Promise<AccountUser | null>;
  effectivePlan: (email: string) => Promise<{ planId: string; expiresAt: string | null } | null>;
  listGrants: (email: string) => Promise<Grant[]>;
  listBots: (email: string) => Promise<BotRecord[]>;
  listConversations: (email: string) => Promise<ConversationRecord[]>;
  listProviderKeys: (email: string) => Promise<ProviderKeyRecord[]>;
  listOrdersByUser: (email: string) => Promise<Order[]>;
  deleteAllConversations: (email: string) => Promise<number | void>;
  deleteAllBots: (email: string) => Promise<number | void>;
  deleteAllProviderKeys: (email: string) => Promise<number | void>;
  deleteUserAccountRecord: (email: string) => Promise<boolean | void>;
  deleteAuthUser?: (userId: string) => Promise<void>;
}

export const createAccountRightsHandlers = (deps: AccountRightsDeps) => {
  const GET = async (request: Request): Promise<Response> => {
    const { user, denied } = await deps.resolveCaller();
    if (denied || !user) return denied ?? Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

    const limited = enforceRateLimit(request, {
      scope: 'account:export',
      limit: 10,
      windowMs: 60_000,
      subject: user.email,
    });
    if (limited) return limited;

    try {
      const [account, activePlan, grants, bots, conversations, providerConnections, orders] =
        await Promise.all([
          deps.getUser(user.email).catch(() => null),
          deps.effectivePlan(user.email).catch(() => null),
          deps.listGrants(user.email).catch(() => []),
          deps.listBots(user.email).catch(() => []),
          deps.listConversations(user.email).catch(() => []),
          deps.listProviderKeys(user.email).catch(() => []),
          deps.listOrdersByUser(user.email).catch(() => []),
        ]);

      const archive = {
        schema: 'zero-council-personal-data-v1',
        exportedAt: new Date().toISOString(),
        account: {
          id: user.id,
          email: user.email,
          role: account?.role ?? 'user',
          createdAt: account?.createdAt ?? null,
        },
        plan: {
          activePlanId: activePlan?.planId ?? 'free',
          expiresAt: activePlan?.expiresAt ?? null,
          grants,
        },
        providerConnections: providerConnections.map((item) => ({
          provider: item.provider,
          model: item.model,
          models: item.models ?? [item.model],
          label: item.label ?? null,
          protocol: item.protocol ?? null,
          baseUrl: item.baseUrl ?? null,
          updatedAt: item.updatedAt,
        })),
        bots,
        conversations,
        orders: orders.map((order) => {
          const sanitized = { ...order } as Record<string, unknown>;
          delete sanitized.userEmail;
          return sanitized;
        }),
      };

      return new Response(`${JSON.stringify(archive, null, 2)}\n`, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': 'attachment; filename="zero-council-personal-data.json"',
          'Cache-Control': 'no-store',
        },
      });
    } catch (error) {
      console.error('[account/export] failed:', (error as Error).message);
      return Response.json({ ok: false, error: 'EXPORT_FAILED' }, { status: 500 });
    }
  };

  const DELETE = async (request: Request): Promise<Response> => {
    const csrfDenied = verifySameOrigin(request);
    if (csrfDenied) return csrfDenied;

    const { user, denied } = await deps.resolveCaller();
    if (denied || !user) return denied ?? Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

    const limited = enforceRateLimit(request, {
      scope: 'account:delete',
      limit: 5,
      windowMs: 60_000,
      subject: user.email,
    });
    if (limited) return limited;

    if (isFounder(user.email)) {
      return Response.json({ ok: false, error: 'FOUNDER_ACCOUNT_PROTECTED' }, { status: 403 });
    }

    const parsed = await readBoundedJson(request, 4096);
    if (!parsed.ok) return parsed.response;
    const confirm =
      parsed.data && typeof parsed.data === 'object'
        ? (parsed.data as { confirm?: unknown }).confirm
        : undefined;
    if (confirm !== 'DELETE') {
      return Response.json({ ok: false, error: 'CONFIRMATION_REQUIRED' }, { status: 400 });
    }

    try {
      await Promise.all([
        deps.deleteAllConversations(user.email),
        deps.deleteAllBots(user.email),
        deps.deleteAllProviderKeys(user.email),
      ]);
      await deps.deleteUserAccountRecord(user.email);

      if (deps.deleteAuthUser && user.id && !user.id.startsWith('dev-')) {
        await deps.deleteAuthUser(user.id);
      }

      return Response.json({ ok: true });
    } catch (error) {
      console.error('[account/delete] failed:', (error as Error).message);
      return Response.json({ ok: false, error: 'DELETE_ACCOUNT_FAILED' }, { status: 500 });
    }
  };

  return { GET, DELETE };
};
