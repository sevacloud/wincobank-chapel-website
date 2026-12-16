/**
 * Invoice list filters
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * GoF Pattern: STRATEGY (behavioural)
 * ─────────────────────────────────────────────────────────────────────────
 * Each filter on the Invoices page (All / Restricted) is a small
 * strategy object that knows how to load its invoices. The page picks one
 * from ?filter= and calls load() — it never needs an if/else per filter.
 * To add a filter (e.g. another tag), add one entry to INVOICE_FILTERS.
 *
 * Tag filters use QuickFile's own invoice search by tag (tag_name), so
 * QuickFile does the filtering. We never match on description text.
 */

import type { InvoiceRecord, QuickFileRepository } from '@/lib/repositories/quickfile-repository';
import { RESTRICTED_TAG } from './restricted-funds';

export type InvoiceFilterKey = 'all' | 'restricted';

export interface InvoiceFilterStrategy {
  key: InvoiceFilterKey;
  /** Button text. */
  label: string;
  /** One line shown under the filter buttons. */
  description: string;
  /** True for the filter whose money counts as restricted (warning style). */
  restricted: boolean;
  load(repo: QuickFileRepository, from: string, to: string): Promise<InvoiceRecord[]>;
}

/** Strategy factory for "only invoices with this QuickFile tag". */
const byTag = (tag: string) =>
  (repo: QuickFileRepository, from: string, to: string) => repo.searchInvoices({ from, to, tag });

export const INVOICE_FILTERS: readonly InvoiceFilterStrategy[] = [
  {
    key: 'all',
    label: 'All',
    description: 'All sales invoices raised in QuickFile.',
    restricted: false,
    load: (repo, from, to) => repo.searchInvoices({ from, to }),
  },
  {
    key: 'restricted',
    label: RESTRICTED_TAG,
    description: `Invoices tagged "${RESTRICTED_TAG}" in QuickFile. Money paid against these is restricted and must only be spent on its purpose.`,
    restricted: true,
    load: byTag(RESTRICTED_TAG),
  },
];

/** Picks the strategy for ?filter=, falling back to All for anything unknown. */
export function invoiceFilter(key: unknown): InvoiceFilterStrategy {
  return INVOICE_FILTERS.find((f) => f.key === key) ?? INVOICE_FILTERS[0];
}
