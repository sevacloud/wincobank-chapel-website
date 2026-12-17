/**
 * Tests for the restricted-funds calculation. Run with: npm test
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateRestrictedFunds, forShownAccounts, type AccountInput, type ClientPaymentRecord } from './restricted-funds.ts';

const CURRENT: AccountInput = { bankId: 1, nominalCode: 1200, name: 'Current account', balance: 5000 };
const SAVINGS: AccountInput = { bankId: 2, nominalCode: 1210, name: 'Savings', balance: 2000 };

// Invoices 10 and 11 are tagged Restricted; 20 is not (e.g. a deposit or rent).
const RESTRICTED = new Set([10, 11]);

const pay = (id: number, nominalCode: number, date: string, allocations: Array<[number, number]>): ClientPaymentRecord => ({
  id, nominalCode, date, allocations: allocations.map(([invoiceId, amount]) => ({ invoiceId, amount })),
});

test('restricted money is credited to the account the payment went into', () => {
  const r = calculateRestrictedFunds([CURRENT, SAVINGS], [
    pay(1, 1200, '2026-05-01', [[10, 1500]]),
    pay(2, 1210, '2026-06-01', [[11, 400]]),
  ], RESTRICTED);
  assert.deepEqual(r.accounts.map((a) => [a.name, a.restricted, a.freeToSpend]), [
    ['Current account', 1500, 3500],
    ['Savings', 400, 1600],
  ]);
  assert.deepEqual(r.totals, { balance: 7000, restricted: 1900, freeToSpend: 5100 });
  assert.equal(r.unmatched, 0);
});

test('only invoices tagged Restricted count — other invoices do not', () => {
  const r = calculateRestrictedFunds([CURRENT], [
    pay(1, 1200, '2026-05-01', [[20, 999]]),
    // One payment covering a restricted and an unrestricted invoice: only the restricted part counts.
    pay(2, 1200, '2026-05-02', [[10, 250], [20, 750]]),
  ], RESTRICTED);
  assert.equal(r.accounts[0].restricted, 250);
  assert.equal(r.accounts[0].freeToSpend, 4750);
});

test('nothing tagged means nothing restricted', () => {
  const r = calculateRestrictedFunds([CURRENT, SAVINGS], [pay(1, 1200, '2026-05-01', [[10, 100]])], new Set());
  assert.equal(r.totals.restricted, 0);
  assert.equal(r.totals.freeToSpend, 7000);
});

test('pence are added exactly (no floating-point drift)', () => {
  const r = calculateRestrictedFunds([{ ...CURRENT, balance: 1 }], [
    pay(1, 1200, '2026-05-01', [[10, 0.1]]),
    pay(2, 1200, '2026-05-01', [[11, 0.2]]),
  ], RESTRICTED);
  assert.equal(r.accounts[0].restricted, 0.3);
  assert.equal(r.accounts[0].freeToSpend, 0.7);
});

test('more restricted money than the balance is flagged, not hidden', () => {
  const r = calculateRestrictedFunds([{ ...SAVINGS, balance: 300 }], [pay(1, 1210, '2026-05-01', [[10, 500]])], RESTRICTED);
  assert.equal(r.accounts[0].freeToSpend, -200);
  assert.equal(r.accounts[0].overCommitted, true);
});

test('payments into an account that is not listed are reported as unmatched', () => {
  const r = calculateRestrictedFunds([CURRENT], [pay(1, 1299, '2026-05-01', [[10, 80]])], RESTRICTED);
  assert.equal(r.totals.restricted, 0);
  assert.equal(r.unmatched, 80);
});

test('asOf ignores payments made after that date (past financial years)', () => {
  const payments = [pay(1, 1200, '2026-03-31', [[10, 100]]), pay(2, 1200, '2026-04-01', [[10, 50]])];
  assert.equal(calculateRestrictedFunds([CURRENT], payments, RESTRICTED, '2026-03-31').totals.restricted, 100);
  assert.equal(calculateRestrictedFunds([CURRENT], payments, RESTRICTED).totals.restricted, 150);
});

test('a payment listed twice is only counted once', () => {
  const p = pay(1, 1200, '2026-05-01', [[10, 100]]);
  assert.equal(calculateRestrictedFunds([CURRENT], [p, p], RESTRICTED).totals.restricted, 100);
});

test('an account whose balance failed to load keeps its restricted figure but no free-to-spend', () => {
  const r = calculateRestrictedFunds([{ ...CURRENT, balance: null }, SAVINGS], [pay(1, 1200, '2026-05-01', [[10, 100]])], RESTRICTED);
  assert.equal(r.accounts[0].restricted, 100);
  assert.equal(r.accounts[0].freeToSpend, null);
  assert.deepEqual(r.totals, { balance: 2000, restricted: 100, freeToSpend: 2000 });
});

test('forShownAccounts keeps only the chosen accounts and reports hidden restricted money', () => {
  const full = calculateRestrictedFunds([CURRENT, SAVINGS], [
    pay(1, 1200, '2026-05-01', [[10, 100]]),
    pay(2, 1210, '2026-05-01', [[11, 40.1]]),
  ], RESTRICTED);
  const shown = forShownAccounts(full, [CURRENT.bankId]);
  assert.deepEqual(shown.accounts.map((a) => a.name), ['Current account']);
  assert.deepEqual(shown.totals, { balance: 5000, restricted: 100, freeToSpend: 4900 });
  assert.equal(shown.hiddenRestricted, 40.1);
});
