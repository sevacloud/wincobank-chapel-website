/**
 * Trustee settings server actions — Overview account choice
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Saves which bank accounts this trustee sees on the Overview, on their own
 * Supabase login (user_metadata). Only IDs of real QuickFile accounts are
 * kept, and at least one must be chosen.
 */

'use server';

import { revalidatePath } from 'next/cache';
import { createSupabaseServerClient, requireTrustee } from '@/lib/trustees/auth';
import { getBankAccounts } from '@/lib/quickfile/reports';
import { OVERVIEW_ACCOUNTS_KEY } from '@/lib/quickfile/account-visibility';
import type { FormState } from './actions';

export async function saveOverviewAccounts(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireTrustee();

  // "Reset" clears the saved choice, so the default accounts apply again.
  if (formData.get('intent') === 'reset') {
    return save(null, 'Back to the default accounts.');
  }

  let accounts;
  try {
    accounts = await getBankAccounts();
  } catch {
    return { error: 'Could not load the bank accounts from QuickFile. Please try again.' };
  }
  const known = new Set(accounts.map((a) => a.bankId));
  const ids = formData.getAll('bankId').map(Number).filter((id) => known.has(id));
  if (ids.length === 0) return { error: 'Choose at least one account to show.' };

  return save(ids, `Saved. The Overview now shows ${ids.length} account${ids.length === 1 ? '' : 's'}.`);
}

async function save(ids: number[] | null, success: string): Promise<FormState> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ data: { [OVERVIEW_ACCOUNTS_KEY]: ids } });
  if (error) return { error: `Could not save your settings: ${error.message}` };
  // Re-render the portal so the Overview and this page pick up the change.
  revalidatePath('/trustees', 'layout');
  return { success };
}
