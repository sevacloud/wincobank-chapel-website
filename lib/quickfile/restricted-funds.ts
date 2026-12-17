/**
 * Restricted funds — pure calculation
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Works out how much of each bank account's balance is restricted money
 * (given for a specific purpose, so it must not be spent on anything else)
 * and how much is free to spend.
 *
 * The rule (Notion decision, 16 Dec 2026):
 *   Only money from sales invoices tagged "Restricted" in QuickFile counts.
 *   It counts in the bank account the client payment was paid into.
 *   Untagged invoices (rent, deposits, room hire…) never count.
 *
 * How the money is traced (QuickFile v2):
 *   client payment ─┬─ nominal_code → the bank account it was paid into
 *                   └─ invoices[]   → which invoices it paid, and how much each
 * So for every payment we add up only the parts allocated to Restricted
 * invoices, and credit that to the payment's bank account.
 *
 * Kept free of server-only imports and path aliases so it can be unit tested
 * with plain Node (see restricted-funds.test.ts).
 */

/** The QuickFile project tag that marks restricted money. */
export const RESTRICTED_TAG = 'Restricted';

/** Shown next to every restricted figure (wording agreed with the client). */
export const RESTRICTED_TOOLTIP =
  "Only money from invoices tagged 'Restricted' in QuickFile is counted here. Tag an invoice as Restricted in QuickFile to include it.";

/** Part of a client payment that settled one invoice. */
export interface PaymentAllocation {
  invoiceId: number;
  amount: number;
}

/** A client payment, reduced to the fields the calculation needs. */
export interface ClientPaymentRecord {
  id: number;
  /** Payment date, YYYY-MM-DD. */
  date: string;
  /** Nominal code of the bank account the money went into. */
  nominalCode: number;
  allocations: PaymentAllocation[];
}

export interface AccountInput {
  bankId: number;
  nominalCode: number;
  name: string;
  /** Current (or year-end) balance; null when it could not be loaded. */
  balance: number | null;
}

export interface AccountRestriction {
  bankId: number;
  name: string;
  balance: number | null;
  restricted: number;
  /** balance − restricted; null when the balance is unknown. */
  freeToSpend: number | null;
  /** True when more restricted money is recorded than the account holds. */
  overCommitted: boolean;
}

export interface RestrictedFundsResult {
  accounts: AccountRestriction[];
  totals: { balance: number; restricted: number; freeToSpend: number };
  /**
   * Restricted money paid into a nominal code that isn't one of the listed
   * accounts (e.g. a hidden account). Shown as a warning so it isn't lost.
   */
  unmatched: number;
}

// Money is summed in whole pence so totals never drift (0.1 + 0.2 ≠ 0.3).
const toPence = (n: number) => Math.round(n * 100);
const toPounds = (p: number) => p / 100;

/**
 * @param accounts            bank accounts with their balances
 * @param payments            client payments with their invoice allocations
 * @param restrictedInvoiceIds IDs of invoices tagged Restricted
 * @param asOf                optional YYYY-MM-DD; ignore payments made after it
 *                            (used when looking at a past financial year)
 */
export function calculateRestrictedFunds(
  accounts: AccountInput[],
  payments: ClientPaymentRecord[],
  restrictedInvoiceIds: ReadonlySet<number>,
  asOf?: string,
): RestrictedFundsResult {
  // 1. Restricted pence per bank nominal code.
  const byNominal = new Map<number, number>();
  const seen = new Set<number>(); // guard against a payment listed twice
  for (const p of payments) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    if (asOf && p.date && p.date > asOf) continue;
    const pence = p.allocations
      .filter((a) => restrictedInvoiceIds.has(a.invoiceId))
      .reduce((sum, a) => sum + toPence(a.amount), 0);
    if (pence !== 0) byNominal.set(p.nominalCode, (byNominal.get(p.nominalCode) ?? 0) + pence);
  }

  // 2. Split each account's balance into restricted and free to spend.
  let balanceP = 0;
  let restrictedP = 0;
  const rows = accounts.map((a): AccountRestriction => {
    const r = byNominal.get(a.nominalCode) ?? 0;
    byNominal.delete(a.nominalCode); // whatever is left afterwards is unmatched
    restrictedP += r;
    if (a.balance === null) {
      return { bankId: a.bankId, name: a.name, balance: null, restricted: toPounds(r), freeToSpend: null, overCommitted: false };
    }
    const b = toPence(a.balance);
    balanceP += b;
    return {
      bankId: a.bankId,
      name: a.name,
      balance: toPounds(b),
      restricted: toPounds(r),
      freeToSpend: toPounds(b - r),
      overCommitted: r > 0 && b - r < 0,
    };
  });

  const unmatchedP = [...byNominal.values()].reduce((s, p) => s + p, 0);

  return {
    accounts: rows,
    totals: {
      balance: toPounds(balanceP),
      restricted: toPounds(restrictedP),
      // Only accounts with a known balance contribute to free-to-spend.
      freeToSpend: toPounds(balanceP - rows.filter((r) => r.balance !== null).reduce((s, r) => s + toPence(r.restricted), 0)),
    },
    unmatched: toPounds(unmatchedP),
  };
}

/**
 * Narrows a result to the accounts a trustee has chosen to show, with totals
 * for just those accounts. `hiddenRestricted` is the restricted money in the
 * accounts left out, so the Overview can still mention it.
 */
export function forShownAccounts(
  result: RestrictedFundsResult,
  shownBankIds: readonly number[],
): RestrictedFundsResult & { hiddenRestricted: number } {
  const shown = new Set(shownBankIds);
  const accounts = result.accounts.filter((a) => shown.has(a.bankId));
  const hidden = result.accounts.filter((a) => !shown.has(a.bankId));
  const known = accounts.filter((a) => a.balance !== null);
  const sumP = (rows: AccountRestriction[], pick: (a: AccountRestriction) => number) =>
    rows.reduce((s, a) => s + toPence(pick(a)), 0);
  return {
    accounts,
    totals: {
      balance: toPounds(sumP(known, (a) => a.balance ?? 0)),
      restricted: toPounds(sumP(accounts, (a) => a.restricted)),
      freeToSpend: toPounds(sumP(known, (a) => a.freeToSpend ?? 0)),
    },
    unmatched: result.unmatched,
    hiddenRestricted: toPounds(sumP(hidden, (a) => a.restricted)),
  };
}
