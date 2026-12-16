/**
 * Trustee Portal — shared list of purchases (expenses) or sales invoices
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Server component behind /trustees/expenses and /trustees/invoices: the
 * records dated in the selected period, newest first, each linking to
 * QuickFile when the web-link templates are configured.
 *
 * Invoices can be narrowed with ?filter=all|restricted. Each filter
 * is a strategy in lib/quickfile/invoice-filters.ts that asks QuickFile's
 * invoice search for that tag.
 */

import Link from 'next/link';
import { getInvoices, getPurchases, type DocumentRow } from '@/lib/quickfile/reports';
import { quickFileUrl } from '@/lib/quickfile/links';
import { formatDate, formatGBP } from '@/lib/quickfile/format';
import { isSettled, statusLabel, statusRag } from '@/lib/quickfile/status';
import { INVOICE_FILTERS, type InvoiceFilterStrategy } from '@/lib/quickfile/invoice-filters';
import { RESTRICTED_TOOLTIP } from '@/lib/quickfile/restricted-funds';
import { quickFileRepository } from '@/lib/repositories/quickfile-repository';
import { Card, DateRangeForm, Empty, ErrorBox, PageHeading, RagBadge, errorMessage, type Period } from './ui';
import InfoTip from './InfoTip';
import { numClass, primaryButtonClass, tableClass, tdClass, thClass } from './styles';

const KINDS = {
  purchase: { title: 'Expenses', noun: 'expense', party: 'Supplier', addHref: '/trustees/expenses/new', addLabel: 'Add Expense', load: getPurchases, settledTitle: 'Paid & credit notes' },
  invoice: { title: 'Invoices', noun: 'invoice', party: 'Client', addHref: '/trustees/invoices/new', addLabel: 'Add Invoice', load: getInvoices, settledTitle: 'Paid' },
};

const RAG_EDGE = { green: 'border-l-green-600', amber: 'border-l-amber-500', red: 'border-l-red-600' };

/** All / Restricted buttons. Links keep the current period. */
function FilterBar({ period, active }: { period: Period; active: InvoiceFilterStrategy }) {
  const href = (key: string) => {
    const q = new URLSearchParams({ fy: period.fy.label, from: period.from, to: period.to });
    if (key !== 'all') q.set('filter', key);
    return `?${q}`;
  };
  return (
    <nav aria-label="Filter invoices by QuickFile tag" className="mb-4">
      <ul className="flex flex-wrap gap-2">
        {INVOICE_FILTERS.map((f) => {
          const current = f.key === active.key;
          return (
            <li key={f.key}>
              <Link
                href={href(f.key)}
                aria-current={current ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-chapel-500 ${
                  current ? 'border-chapel-700 bg-chapel-700 text-white' : 'border-gray-400 bg-white text-gray-900 hover:bg-gray-50'
                }`}
              >
                {f.restricted && <span aria-hidden="true">⚠</span>}
                {current && <span aria-hidden="true">✓</span>}
                {f.label}
              </Link>
            </li>
          );
        })}
      </ul>
      {active.restricted ? (
        <p className="mt-3 flex items-start gap-2 rounded-md border-2 border-amber-700 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <span aria-hidden="true">⚠</span>
          <span><strong>Restricted money.</strong> {active.description}</span>
          <InfoTip text={RESTRICTED_TOOLTIP} label="How restricted funds are counted" />
        </p>
      ) : (
        <p className="mt-2 text-sm text-gray-700">{active.description}</p>
      )}
    </nav>
  );
}

export default async function DocumentList({ kind, period, intro, filter }: {
  kind: keyof typeof KINDS;
  period: Period;
  intro: string;
  /** Invoices only: which tag filter strategy to apply. */
  filter?: InvoiceFilterStrategy;
}) {
  const k = KINDS[kind];
  const keep: Record<string, string> = filter && filter.key !== 'all' ? { filter: filter.key } : {};
  const filterBar = kind === 'invoice' && filter ? <FilterBar period={period} active={filter} /> : null;
  let rows: DocumentRow[];
  try {
    rows = kind === 'invoice' && filter
      ? await filter.load(quickFileRepository, period.from, period.to)
      : await k.load(period.from, period.to);
  } catch (e) {
    return (<><PageHeading title={k.title} period={period} /><DateRangeForm period={period} keep={keep} />{filterBar}<ErrorBox message={errorMessage(e)} /></>);
  }
  // Newest first (ISO dates sort as strings); ties by ID, i.e. most recently created first.
  rows = [...rows].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const total = rows.reduce((s, r) => s + r.gross, 0);
  const hasLinks = rows.some((r) => quickFileUrl(kind, r.id));
  const columns = hasLinks ? 8 : 7;
  // Unpaid first, as a group: they're the treasurer's priority.
  const groups = [
    { title: 'Unpaid', rows: rows.filter((r) => !isSettled(r.status)) },
    { title: k.settledTitle, rows: rows.filter((r) => isSettled(r.status)) },
  ].filter((g) => g.rows.length > 0);

  return (
    <>
      <PageHeading title={k.title} period={period}>{intro}</PageHeading>
      <DateRangeForm period={period} keep={keep} />
      {filterBar}

      <Card
        title={`${rows.length} ${k.noun}${rows.length === 1 ? '' : 's'}`}
        aside={<Link href={k.addHref} className={`${primaryButtonClass} inline-block`}>{k.addLabel}</Link>}
      >
        {rows.length === 0 ? (
          <Empty>No {filter && filter.key !== 'all' ? `${filter.label} ` : ''}{k.noun}s in this period.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Number</th>
                  <th className={thClass}>Date</th>
                  <th className={thClass}>{k.party}</th>
                  <th className={thClass}>Description</th>
                  <th className={thClass}>Project</th>
                  <th className={thClass}>Status</th>
                  <th className={`${thClass} ${numClass}`}>Amount</th>
                  {hasLinks && <th className={thClass}><span className="sr-only">Links</span></th>}
                </tr>
              </thead>
              {groups.map((g) => (
                <tbody key={g.title}>
                  {g.title && (
                    <tr className="bg-gray-100">
                      <th scope="rowgroup" colSpan={columns} className="px-3 py-2 text-left font-semibold text-gray-900 border-l-[3px] border-l-transparent">
                        {g.title} · {g.rows.length} · {formatGBP(g.rows.reduce((s, r) => s + r.gross, 0))}
                      </th>
                    </tr>
                  )}
                  {g.rows.map((r) => {
                    const url = quickFileUrl(kind, r.id);
                    const rag = statusRag(r.status);
                    const label = statusLabel(r.status);
                    return (
                      <tr key={r.id}>
                        <td className={`${tdClass} whitespace-nowrap border-l-[3px] ${RAG_EDGE[rag]}`}>{r.number || '—'}</td>
                        <td className={`${tdClass} whitespace-nowrap`}>{r.date ? formatDate(r.date) : '—'}</td>
                        <td className={tdClass}>{r.party || '—'}</td>
                        <td className={tdClass}>{r.description || '—'}</td>
                        <td className={tdClass}>{r.tags.join(', ') || '—'}</td>
                        <td className={`${tdClass} whitespace-nowrap`}><RagBadge status={rag} labels={{ green: label, amber: label, red: label }} /></td>
                        <td className={`${tdClass} ${numClass}`}>{formatGBP(r.gross)}</td>
                        {hasLinks && (
                          <td className={`${tdClass} whitespace-nowrap`}>
                            {url && (
                              <a href={url} target="_blank" rel="noopener noreferrer" className="text-chapel-600 hover:underline">
                                View in QuickFile<span className="sr-only"> ({k.noun} {r.number}, opens in a new tab)</span>
                              </a>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              ))}
              <tfoot>
                <tr className="bg-gray-50 font-bold">
                  <td className={`${tdClass} border-l-[3px] border-l-transparent`} colSpan={6}>Total</td>
                  <td className={`${tdClass} ${numClass}`}>{formatGBP(total)}</td>
                  {hasLinks && <td className={tdClass} />}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
