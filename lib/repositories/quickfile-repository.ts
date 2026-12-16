/**
 * QuickFile Repository
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * GoF Pattern: REPOSITORY (structural / data access)
 * ─────────────────────────────────────────────────────────────────────────
 * Read access to QuickFile sales invoices and client payments. Pages and
 * services ask this repository for typed records; only this file knows
 * QuickFile's endpoint paths and field names.
 *
 * Server-only: it goes through lib/quickfile/client, which holds the API
 * token. Nothing here can be imported into a browser bundle.
 *
 * Benefits (same as BookingRepository):
 * - One place to change if QuickFile renames a field
 * - The HTTP functions are injected, so tests can pass in fakes
 * - Every GET is cached for 15 minutes by the client (5,000 requests/day cap)
 */

import 'server-only';
import { qfGet, qfGetAll } from '@/lib/quickfile/client';
import type { DocumentRow } from '@/lib/quickfile/reports';
import type { ClientPaymentRecord } from '@/lib/quickfile/restricted-funds';

type Query = Record<string, string | number | boolean | undefined>;

/** The HTTP helpers the repository needs (defaults: the real QuickFile client). */
export interface QuickFileHttp {
  get<T>(path: string, query?: Query): Promise<T>;
  getAll<T>(path: string, query?: Query): Promise<T[]>;
}

const defaultHttp: QuickFileHttp = { get: qfGet, getAll: qfGetAll };

/** A sales invoice row, plus the client ID needed to look up its payments. */
export interface InvoiceRecord extends DocumentRow {
  clientId: number;
}

export interface InvoiceSearch {
  /** Issue date range, YYYY-MM-DD. Leave both out to search all time. */
  from?: string;
  to?: string;
  /** QuickFile project tag, e.g. "Restricted". Matched by QuickFile, not by us. */
  tag?: string;
}

const day = (s: unknown) => String(s ?? '').slice(0, 10);
/** Single-record responses may or may not be wrapped in { data }. */
const unwrap = (r: Record<string, unknown>) => (r.data as Record<string, unknown> | undefined) ?? r;

export class QuickFileRepository {
  constructor(private readonly http: QuickFileHttp = defaultHttp) {}

  /**
   * GET /invoices — QuickFile's own invoice search. The tag filter is the
   * `tag_name` query parameter (QuickFile's project tag field), never a
   * text match on the description.
   */
  async searchInvoices({ from, to, tag }: InvoiceSearch = {}): Promise<InvoiceRecord[]> {
    const rows = await this.http.getAll<Record<string, unknown>>('invoices', {
      tag_name: tag,
      type: 'invoice',
      date_from: from,
      date_to: to,
      order_column: 'issue_date',
      order_direction: 'desc',
    });
    return rows.map((i) => ({
      id: Number(i.id ?? 0),
      clientId: Number(i.client_id ?? 0),
      number: String(i.invoice_number ?? ''),
      date: day(i.issue_date),
      party: String(i.client_company_name ?? i.client_contact_name ?? ''),
      description: String(i.description ?? ''),
      status: String(i.status ?? ''),
      net: Number(i.net_total ?? 0),
      gross: Number(i.gross_total ?? 0),
      // The list endpoint doesn't return tags; when we searched by one we know it.
      tags: Array.isArray(i.tags) ? i.tags.map(String) : tag ? [tag] : [],
    }));
  }

  /**
   * Every allocated payment from one client, with the bank account it went
   * into (nominal code) and the invoices it paid.
   *
   * GET /client_payments?client_id= lists payments but not their invoices,
   * so each one is read with GET /client_payments/{id}. Requests run one at a
   * time — QuickFile asks clients to avoid large parallel bursts.
   */
  async clientPaymentsWithAllocations(clientId: number): Promise<ClientPaymentRecord[]> {
    const list = await this.http.getAll<Record<string, unknown>>('client_payments', {
      client_id: clientId,
      type: 'allocated',
      order_column: 'pay_date',
      order_direction: 'desc',
    });
    const payments: ClientPaymentRecord[] = [];
    for (const row of list) {
      const p = unwrap(await this.http.get<Record<string, unknown>>(`client_payments/${Number(row.id)}`));
      const invoices = Array.isArray(p.invoices) ? (p.invoices as Array<Record<string, unknown>>) : [];
      payments.push({
        id: Number(p.id ?? row.id ?? 0),
        date: day(p.date ?? row.date),
        nominalCode: Number(p.nominal_code ?? row.nominal_code ?? 0),
        allocations: invoices.map((inv) => ({ invoiceId: Number(inv.id ?? 0), amount: Number(inv.amount ?? 0) })),
      });
    }
    return payments;
  }
}

/** Shared instance for server components. */
export const quickFileRepository = new QuickFileRepository();
