/**
 * Which bank accounts appear on the trustee Overview
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Each trustee picks their accounts on /trustees/settings. The choice is
 * saved as a list of QuickFile bank IDs on their own login (Supabase
 * user_metadata), so one trustee's choice doesn't change anyone else's view.
 *
 * Rules, in order:
 *   1. Saved choice → those accounts (ignoring any that no longer exist).
 *   2. Nothing saved, or none of the saved accounts still exist →
 *      the default accounts below, matched by name (case-insensitive).
 *   3. None of the default names exist in QuickFile → every account,
 *      so the Overview is never empty.
 *
 * Pure and dependency-free so it can be unit tested with plain Node.
 */

/** Shown on the Overview until a trustee saves their own choice. */
export const DEFAULT_OVERVIEW_ACCOUNTS = ['Trust Account', 'Chapel House Account', 'Chapel Bank Account'];

/** The user_metadata key the choice is saved under. */
export const OVERVIEW_ACCOUNTS_KEY = 'overview_bank_ids';

export interface NamedAccount {
  bankId: number;
  name: string;
}

const normalise = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

/** IDs of the default accounts that exist; every account if none of them do. */
export function defaultAccountIds(accounts: NamedAccount[]): number[] {
  const wanted = new Set(DEFAULT_OVERVIEW_ACCOUNTS.map(normalise));
  const matched = accounts.filter((a) => wanted.has(normalise(a.name))).map((a) => a.bankId);
  return matched.length ? matched : accounts.map((a) => a.bankId);
}

/** Reads a saved value defensively: it comes from user metadata, so trust nothing. */
export function parseSavedIds(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null;
  const ids = value.map(Number).filter((n) => Number.isInteger(n) && n > 0);
  return ids.length ? [...new Set(ids)] : null;
}

/** The bank IDs to show, following the rules at the top of this file. */
export function visibleAccountIds(accounts: NamedAccount[], saved: number[] | null): number[] {
  if (saved) {
    const existing = new Set(accounts.map((a) => a.bankId));
    const kept = saved.filter((id) => existing.has(id));
    if (kept.length) return kept;
  }
  return defaultAccountIds(accounts);
}
