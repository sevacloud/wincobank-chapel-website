/**
 * Trustee Portal — Overview
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Route: /trustees
 *
 * Balance per bank account for the selected financial year: opening,
 * income, spend, net movement and live (or year-end) balance. Clicking an
 * account opens its transactions.
 *
 * Restricted funds: how much of each balance came from invoices tagged
 * "Restricted" in QuickFile (see lib/quickfile/restricted-funds.ts), and
 * what is left that is free to spend. If that can't be worked out the
 * page still loads, with a warning.
 */

import { requireTrustee } from '@/lib/trustees/auth';
import { getDashboard, type AccountOverview } from '@/lib/quickfile/reports';
import { formatGBP, formatGBPAccounting } from '@/lib/quickfile/format';
import { Card, ErrorBox, PageHeading, RagBadge, WarningList, errorMessage, ragStatus, resolvePeriod, type SearchParams } from '../components/ui';
import { numClass, tableClass, tdClass, thClass } from '../components/styles';
import AccountCards from '../components/AccountCards';
import InfoTip from '../components/InfoTip';
import RestrictedFundsPanel from '../components/RestrictedFundsPanel';
import { getRestrictedFunds } from '@/lib/quickfile/restricted-funds-service';
import { RESTRICTED_TOOLTIP, type RestrictedFundsResult } from '@/lib/quickfile/restricted-funds';

export const metadata = { title: 'Overview' };

const NET_LABELS = { green: 'On budget', amber: 'Near limit', red: 'Over limit' } as const;

export default async function OverviewPage({ searchParams }: { searchParams: SearchParams }) {
  await requireTrustee();
  const period = await resolvePeriod(searchParams);
  const { fy, isCurrentFY } = period;

  let rows: AccountOverview[];
  try {
    rows = await getDashboard(fy, isCurrentFY);
  } catch (e) {
    return (<><PageHeading title="Overview" period={period} /><ErrorBox message={errorMessage(e)} /></>);
  }

  // Restricted vs free-to-spend, measured at the same moment as the balance:
  // today for the current year, the year end for past years.
  let restricted: RestrictedFundsResult | null = null;
  let restrictedError: string | null = null;
  try {
    restricted = await getRestrictedFunds(
      rows.map((r) => ({ bankId: r.account.bankId, nominalCode: r.account.nominalCode, name: r.account.name, balance: r.error ? null : r.closing })),
      isCurrentFY ? undefined : fy.to,
    );
  } catch (e) {
    restrictedError = errorMessage(e);
  }
  const restrictionFor = (bankId: number) => restricted?.accounts.find((a) => a.bankId === bankId);

  const ok = rows.filter((r) => !r.error);
  const totals = ok.reduce(
    (t, r) => ({
      opening: t.opening + (r.opening ?? 0),
      income: t.income + r.income,
      expenditure: t.expenditure + r.expenditure,
      closing: t.closing + (r.closing ?? 0),
    }),
    { opening: 0, income: 0, expenditure: 0, closing: 0 },
  );
  const totalNet = totals.income - totals.expenditure;
  const balanceLabel = isCurrentFY ? 'Live balance' : 'Closing balance';

  return (
    <>
      <PageHeading title="Overview" period={period}>Financial year {fy.label} · {fy.from} to {fy.to}</PageHeading>

      <WarningList
        items={[
          ...rows.filter((r) => r.error).map((r) => ({ label: r.account.name, message: r.error! })),
          ...(restrictedError ? [{ label: 'Restricted funds', message: `Could not be worked out, so restricted money is not shown. ${restrictedError}` }] : []),
        ]}
      />

      {restricted && <RestrictedFundsPanel result={restricted} balanceLabel={balanceLabel} />}

      <AccountCards
        accounts={rows.map((r) => ({
          bankId: r.account.bankId,
          name: r.account.name,
          balance: r.closing,
          opening: r.opening,
          error: r.error,
          restricted: restrictionFor(r.account.bankId)?.restricted,
          freeToSpend: restrictionFor(r.account.bankId)?.freeToSpend,
          overCommitted: restrictionFor(r.account.bankId)?.overCommitted,
        }))}
        balanceLabel={balanceLabel}
        from={fy.from}
        to={fy.to}
      />

      <Card title={`Account Summary — Financial Year ${fy.label}`}>
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr>
                <th className={thClass}>Account</th>
                <th className={`${thClass} ${numClass}`}>Opening balance</th>
                <th className={`${thClass} ${numClass}`}>Income</th>
                <th className={`${thClass} ${numClass}`}>Spend</th>
                <th className={`${thClass} ${numClass}`}>Net movement</th>
                <th className={`${thClass} ${numClass}`}>{balanceLabel}</th>
                {restricted && (
                  <>
                    <th className={`${thClass} ${numClass}`}>
                      <span className="inline-flex items-center gap-1.5"><span aria-hidden="true">⚠</span> Restricted <InfoTip text={RESTRICTED_TOOLTIP} label="How restricted funds are counted" /></span>
                    </th>
                    <th className={`${thClass} ${numClass}`}>Free to spend</th>
                  </>
                )}
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const net = r.income - r.expenditure;
                const rf = restrictionFor(r.account.bankId);
                return (
                  <tr key={r.account.bankId}>
                    <td className={`${tdClass} font-medium`}>{r.account.name}</td>
                    {r.error ? (
                      <td className={`${tdClass} text-red-700`} colSpan={restricted ? 8 : 6}>{r.error}</td>
                    ) : (
                      <>
                        <td className={`${tdClass} ${numClass}`}>{formatGBP(r.opening)}</td>
                        <td className={`${tdClass} ${numClass}`}>{formatGBP(r.income)}</td>
                        <td className={`${tdClass} ${numClass}`}>{formatGBP(r.expenditure)}</td>
                        <td className={`${tdClass} ${numClass} font-semibold`}>{formatGBPAccounting(net)}</td>
                        <td className={`${tdClass} ${numClass} font-bold`}>{formatGBP(r.closing)}</td>
                        {restricted && (
                          <>
                            <td className={`${tdClass} ${numClass} ${rf?.restricted ? 'bg-amber-50 text-amber-950 font-semibold' : ''}`}>{formatGBP(rf?.restricted)}</td>
                            <td className={`${tdClass} ${numClass} font-semibold ${rf?.overCommitted ? 'bg-red-50 text-red-800' : ''}`}>
                              {rf?.overCommitted && <span aria-hidden="true">■ </span>}{formatGBPAccounting(rf?.freeToSpend)}
                              {rf?.overCommitted && <span className="sr-only"> (less than the restricted amount)</span>}
                            </td>
                          </>
                        )}
                        <td className={tdClass}><RagBadge status={ragStatus(net)} labels={NET_LABELS} /></td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 font-bold">
                <td className={tdClass}>Combined</td>
                <td className={`${tdClass} ${numClass}`}>{formatGBP(totals.opening)}</td>
                <td className={`${tdClass} ${numClass}`}>{formatGBP(totals.income)}</td>
                <td className={`${tdClass} ${numClass}`}>{formatGBP(totals.expenditure)}</td>
                <td className={`${tdClass} ${numClass}`}>{formatGBPAccounting(totalNet)}</td>
                <td className={`${tdClass} ${numClass}`}>{formatGBP(totals.closing)}</td>
                {restricted && (
                  <>
                    <td className={`${tdClass} ${numClass} bg-amber-50 text-amber-950`}>{formatGBP(restricted.totals.restricted)}</td>
                    <td className={`${tdClass} ${numClass}`}>{formatGBPAccounting(restricted.totals.freeToSpend)}</td>
                  </>
                )}
                <td className={tdClass}><RagBadge status={ragStatus(totalNet)} labels={NET_LABELS} /></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <p className="text-xs text-gray-500">
        Figures cached for up to 15 minutes. Opening balance = {balanceLabel.toLowerCase()} minus all transactions in the period.
      </p>
    </>
  );
}
