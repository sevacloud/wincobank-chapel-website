/**
 * Trustee Portal — restricted funds "Please check" alert (Overview page)
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Only appears when something needs a trustee's attention:
 * - an account holds less than its restricted money (it may have been spent)
 * - restricted money was paid into an account not shown on the dashboard
 * Restricted and free-to-spend figures themselves are on the account cards
 * and in the Account Summary table. red-800 on red-50 meets WCAG AAA, and the
 * ■ icon and "Please check" label mean it doesn't rely on colour alone.
 */

import { formatGBP } from '@/lib/quickfile/format';
import type { RestrictedFundsResult } from '@/lib/quickfile/restricted-funds';

export default function RestrictedFundsAlert({ result }: { result: RestrictedFundsResult }) {
  const overCommitted = result.accounts.filter((a) => a.overCommitted);
  if (overCommitted.length === 0 && result.unmatched === 0) return null;

  return (
    <div role="alert" className="mb-6 rounded-md border border-red-700 bg-red-50 px-4 py-3 text-sm text-red-800">
      <strong><span aria-hidden="true">■ </span>Please check restricted funds:</strong>
      <ul className="ml-5 mt-1 list-disc">
        {overCommitted.map((a) => (
          <li key={a.bankId}>
            {a.name} holds less than its restricted money ({formatGBP(a.restricted)}). Some restricted money may have been spent.
          </li>
        ))}
        {result.unmatched !== 0 && (
          <li>
            {formatGBP(result.unmatched)} of restricted money was paid into a bank account that isn&apos;t shown on this dashboard.
          </li>
        )}
      </ul>
    </div>
  );
}
