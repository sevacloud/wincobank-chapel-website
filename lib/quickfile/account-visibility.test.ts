/**
 * Tests for Overview account visibility. Run with: npm test
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultAccountIds, parseSavedIds, visibleAccountIds } from './account-visibility.ts';

const ACCOUNTS = [
  { bankId: 1, name: 'Trust Account' },
  { bankId: 2, name: 'Chapel House Account' },
  { bankId: 3, name: 'Chapel Bank Account' },
  { bankId: 4, name: 'Petty Cash' },
  { bankId: 5, name: 'Old Savings' },
];

test('defaults to Trust, Chapel House and Chapel Bank accounts', () => {
  assert.deepEqual(visibleAccountIds(ACCOUNTS, null), [1, 2, 3]);
});

test('default names match regardless of case and spacing', () => {
  assert.deepEqual(defaultAccountIds([{ bankId: 9, name: '  trust   ACCOUNT ' }, { bankId: 8, name: 'Other' }]), [9]);
});

test('if none of the default names exist, every account is shown', () => {
  const other = [{ bankId: 7, name: 'Current' }, { bankId: 8, name: 'Savings' }];
  assert.deepEqual(visibleAccountIds(other, null), [7, 8]);
});

test('a saved choice wins over the defaults', () => {
  assert.deepEqual(visibleAccountIds(ACCOUNTS, [4, 1]), [4, 1]);
});

test('saved accounts that no longer exist are ignored', () => {
  assert.deepEqual(visibleAccountIds(ACCOUNTS, [99, 5]), [5]);
});

test('if no saved account still exists, fall back to the defaults', () => {
  assert.deepEqual(visibleAccountIds(ACCOUNTS, [99]), [1, 2, 3]);
});

test('saved values are read defensively', () => {
  assert.equal(parseSavedIds(undefined), null);
  assert.equal(parseSavedIds('1,2'), null);
  assert.equal(parseSavedIds([]), null);
  assert.deepEqual(parseSavedIds([1, '2', 2, -3, 'x', 1.5]), [1, 2]);
});
