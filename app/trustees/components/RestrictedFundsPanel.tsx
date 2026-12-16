/**
 * Trustee Portal — restricted vs free-to-spend summary (Overview page)
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Two side-by-side figures:
 *   ⚠ Restricted — do not spend   (amber warning style)
 *   ✓ Free to spend               (green)
 * Colour pairs meet WCAG AAA (amber-950 on amber-50 ≈ 13:1, green-900 on
 * green-50 ≈ 9:1, red-800 on red-50 ≈ 7.6:1), and every state also has an
 * icon and a text label, so nothing relies on colour alone.
 */

import { formatGBP } from '@/lib/quickfile/format';
import { RESTRICTED_TOOLTIP, type RestrictedFundsResult } from '@/lib/quickfile/restricted-funds';
import InfoTip from './InfoTip';

export default function RestrictedFundsPanel({ result, balanceLabel }: {
  result: RestrictedFundsResult;
  balanceLabel: string;
}) {
  const { totals, unmatched } = result;
  const overCommitted = result.accounts.filter((a) => a.overCommitted);

  return (
    <section aria-labelledby="restricted-heading" className="mb-6">
      <h2 id="restricted-heading" className="sr-only">Restricted and free-to-spend funds</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border-2 border-amber-700 bg-amber-50 p-5 text-amber-950">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span aria-hidden="true">⚠</span>
            <span>Restricted funds — do not spend</span>
            <InfoTip text={RESTRICTED_TOOLTIP} label="How restricted funds are counted" />
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums">{formatGBP(totals.restricted)}</div>
          <p className="mt-1 text-sm">Money given for a set purpose. Only spend it on that purpose.</p>
        </div>

        <div className={`rounded-lg border-2 p-5 ${totals.freeToSpend < 0 ? 'border-red-700 bg-red-50 text-red-800' : 'border-green-700 bg-green-50 text-green-900'}`}>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span aria-hidden="true">{totals.freeToSpend < 0 ? '■' : '✓'}</span>
            <span>Free to spend</span>
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums">{formatGBP(totals.freeToSpend)}</div>
          <p className="mt-1 text-sm">
            {balanceLabel} {formatGBP(totals.balance)} minus restricted {formatGBP(totals.restricted)}.
          </p>
        </div>
      </div>

      {(overCommitted.length > 0 || unmatched !== 0) && (
        <div role="alert" className="mt-4 rounded-md border border-red-700 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong><span aria-hidden="true">■ </span>Please check:</strong>
          <ul className="ml-5 mt-1 list-disc">
            {overCommitted.map((a) => (
              <li key={a.bankId}>
                {a.name} holds less than its restricted money ({formatGBP(a.restricted)}). Some restricted money may have been spent.
              </li>
            ))}
            {unmatched !== 0 && (
              <li>
                {formatGBP(unmatched)} of restricted money was paid into a bank account that isn&apos;t shown on this dashboard.
              </li>
            )}
          </ul>
        </div>
      )}
    </section>
  );
}
