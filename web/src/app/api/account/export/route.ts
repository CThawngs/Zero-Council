/**
 * GET /api/account/export
 *
 * Self-serve personal data portability archive (Vietnam Decree 13/2023/NĐ-CP Art. 9 & GDPR Art. 20).
 * Exports the caller's profile, plan grants, custom bots, conversations, billing receipts, and
 * non-secret provider connection metadata — never plaintext or ciphertext API keys.
 */

import { currentUserOnly } from '@/lib/api/currentUserOnly';
import { createAccountRightsHandlers } from '@/lib/legal/accountHandlers';
import { listOrdersByUser } from '@/lib/payos/orders';
import { deleteUserAccountRecord, effectivePlan, getUser, listGrants } from '@/lib/store/account';
import { deleteAllBots, listBots } from '@/lib/store/bots';
import { deleteAllConversations, listConversations } from '@/lib/store/conversations';
import { deleteAllProviderKeys, listProviderKeys } from '@/lib/store/providerKeys';

const handlers = createAccountRightsHandlers({
  resolveCaller: currentUserOnly,
  getUser,
  effectivePlan,
  listGrants,
  listBots,
  listConversations,
  listProviderKeys,
  listOrdersByUser,
  deleteAllConversations,
  deleteAllBots,
  deleteAllProviderKeys,
  deleteUserAccountRecord,
});

export async function GET(request: Request) {
  return handlers.GET(request);
}
