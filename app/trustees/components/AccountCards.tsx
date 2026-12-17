'use client';

/**
 * Trustee Portal — one card per bank account
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Shows the balance and, when known, how much of it is restricted and how
 * much is free to spend. Clicking the account opens its transactions.
 * The card is a <div> holding the "open" button, so the ⓘ tooltip button
 * isn't nested inside another button (invalid HTML).
 */

import { useCallback, useState } from 'react';
import { formatGBP } from '@/lib/quickfile/format';
import { RESTRICTED_TOOLTIP } from '@/lib/quickfile/restricted-funds';
import InfoTip from './InfoTip';
import TransactionDrawer from './TransactionDrawer';

interface AccountCard {
  bankId: number;
  name: string;
  balance: number | null;
  opening: number | null;
  error: string | null;
  /** Restricted money in this account; undefined when it couldn't be worked out. */
  restricted?: number;
  freeToSpend?: number | null;
  overCommitted?: boolean;
}

export default function AccountCards({ accounts, balanceLabel, from, to }: {
  accounts: AccountCard[];
  balanceLabel: string;
  from: string;
  to: string;
}) {
  const [open, setOpen] = useState<AccountCard | null>(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 mb-6">
        {accounts.map((a) => (
          <div
            key={a.bankId}
            className={`bg-white border border-gray-200 border-t-4 rounded-lg hover:shadow-md transition-shadow ${
              a.error ? 'border-t-red-600' : 'border-t-chapel-400'
            }`}
          >
            <button
              type="button"
              onClick={() => setOpen(a)}
              className="block w-full text-left p-5 pb-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-chapel-500"
            >
              <div className="text-sm text-gray-700">{a.name}</div>
              {a.error ? (
                <div className="text-sm text-red-700 mt-2">{a.error}</div>
              ) : (
                <>
                  <div className="text-2xl font-bold text-gray-900 tabular-nums mt-1">{formatGBP(a.balance)}</div>
                  <div className="text-xs text-gray-600 mt-1">{balanceLabel} · Opening {formatGBP(a.opening)}</div>
                </>
              )}
              <div className="text-xs text-chapel-700 mt-2">View transactions →</div>
            </button>

            {!a.error && a.restricted !== undefined && (
              <dl className="mx-5 mb-5 border-t border-gray-200 pt-3 text-sm space-y-1">
                <div className={`flex items-center justify-between gap-2 rounded px-2 py-1 ${a.restricted > 0 ? 'bg-amber-50 text-amber-950' : 'text-gray-800'}`}>
                  <dt className="flex items-center gap-1.5">
                    <span aria-hidden="true">⚠</span> Restricted
                    <InfoTip text={RESTRICTED_TOOLTIP} label={`How restricted funds are counted for ${a.name}`} />
                  </dt>
                  <dd className="font-semibold tabular-nums">{formatGBP(a.restricted)}</dd>
                </div>
                <div className={`flex items-center justify-between gap-2 rounded px-2 py-1 ${a.overCommitted ? 'bg-red-50 text-red-800' : 'text-green-900'}`}>
                  <dt className="flex items-center gap-1.5">
                    <span aria-hidden="true">{a.overCommitted ? '■' : '✓'}</span> Free to spend
                  </dt>
                  <dd className="font-semibold tabular-nums">{formatGBP(a.freeToSpend)}</dd>
                </div>
                {a.overCommitted && (
                  <p className="px-2 text-xs text-red-800">Less money than the restricted amount — please check.</p>
                )}
              </dl>
            )}
          </div>
        ))}
      </div>
      {open && <TransactionDrawer bankId={open.bankId} name={open.name} defaultFrom={from} defaultTo={to} onClose={close} />}
    </>
  );
}
