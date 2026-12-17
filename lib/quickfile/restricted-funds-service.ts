/**
 * Restricted funds — QuickFile loader
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Fetches what calculateRestrictedFunds() needs from QuickFile:
 *   1. every invoice tagged Restricted (QuickFile tag search, all time)
 *   2. the payments made by those invoices' clients, with their allocations
 * then runs the pure calculation in restricted-funds.ts.
 *
 * Request cost: 1 tag search + per restricted client 1 payment list +
 * 1 request per payment. All are cached for 15 minutes.
 */

import 'server-only';
import { quickFileRepository, type QuickFileRepository } from '@/lib/repositories/quickfile-repository';
import {
  RESTRICTED_TAG,
  calculateRestrictedFunds,
  type AccountInput,
  type ClientPaymentRecord,
  type RestrictedFundsResult,
} from './restricted-funds';

export async function getRestrictedFunds(
  accounts: AccountInput[],
  asOf?: string,
  repo: QuickFileRepository = quickFileRepository,
): Promise<RestrictedFundsResult> {
  // No date range: restricted money stays restricted until it is spent,
  // however long ago the invoice was raised.
  const restrictedInvoices = await repo.searchInvoices({ tag: RESTRICTED_TAG });
  const restrictedIds = new Set(restrictedInvoices.map((i) => i.id));
  const clientIds = [...new Set(restrictedInvoices.map((i) => i.clientId).filter((id) => id > 0))];

  // One client at a time to stay gentle on QuickFile's rate limits.
  const payments: ClientPaymentRecord[] = [];
  for (const clientId of clientIds) {
    payments.push(...(await repo.clientPaymentsWithAllocations(clientId)));
  }

  return calculateRestrictedFunds(accounts, payments, restrictedIds, asOf);
}
