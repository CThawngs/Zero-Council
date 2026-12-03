/**
 * DELETE /api/account
 *
 * Self-serve account erasure endpoint (Vietnam Decree 13/2023/NĐ-CP Art. 16 & GDPR Art. 17).
 * Purges the caller's conversations, custom bots, encrypted BYOK keys, account profile/grants,
 * and Supabase Auth user record when configured.
 */

import { currentUserOnly } from '@/lib/api/currentUserOnly';
import { createAccountRightsHandlers } from '@/lib/legal/accountHandlers';
import { listOrdersByUser } from '@/lib/payos/orders';
import { verifySameOrigin } from '@/lib/security/request-guard';
import { serverEnv } from '@/lib/serverEnv';
import { deleteUserAccountRecord, effectivePlan, getUser, listGrants } from '@/lib/store/account';
import { deleteAllBots, listBots } from '@/lib/store/bots';
import { deleteAllConversations, listConversations } from '@/lib/store/conversations';
import { deleteAllProviderKeys, listProviderKeys } from '@/lib/store/providerKeys';
import { createAdminClient } from '@/lib/supabase/server';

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
  deleteAuthUser: async (userId: string) => {
    const hasSupabaseAdmin = Boolean(
      (serverEnv('SUPABASE_URL') ?? serverEnv('NEXT_PUBLIC_SUPABASE_URL')) &&
        (serverEnv('SUPABASE_SERVICE_ROLE_KEY') ?? serverEnv('SUPABASE_SERVICE_KEY'))
    );
    if (!hasSupabaseAdmin) return;
    const admin = createAdminClient();
    const { error: authErr } = await admin.auth.admin.deleteUser(userId);
    if (authErr) {
      console.error('[account/delete] supabase auth delete failed:', authErr.message);
    }
  },
});

export async function DELETE(request: Request) {
  const csrfDenied = verifySameOrigin(request);
  if (csrfDenied) return csrfDenied;
  return handlers.DELETE(request);
}
