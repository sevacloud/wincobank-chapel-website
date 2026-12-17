/**
 * Settings form: tick the bank accounts to show on the Overview
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 */

'use client';

import { useActionState } from 'react';
import type { FormState } from '../../actions';
import { saveOverviewAccounts } from '../../settings-actions';
import { primaryButtonClass, secondaryButtonClass } from '../styles';

export default function OverviewAccountsForm({ accounts, selected, defaults, usingDefaults }: {
  accounts: Array<{ bankId: number; name: string; bankType: string }>;
  selected: number[];
  defaults: string[];
  usingDefaults: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveOverviewAccounts, {});

  return (
    <form action={action}>
      <fieldset>
        <legend className="text-sm text-gray-800 mb-3">
          Tick the accounts you want to see on the Overview.{' '}
          {usingDefaults
            ? <>You&apos;re seeing the default accounts: {defaults.join(', ')}.</>
            : <>You&apos;ve chosen your own accounts.</>}
        </legend>
        <ul className="overflow-hidden rounded-lg border border-gray-300 bg-white divide-y divide-gray-300 mb-4">
          {accounts.map((a) => (
            <li key={a.bankId}>
              {/* The whole row is the label, so it's an easy tap target. */}
              <label className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2.5 text-[15px] text-gray-900 hover:bg-gray-50">
                <input
                  type="checkbox"
                  name="bankId"
                  value={a.bankId}
                  defaultChecked={selected.includes(a.bankId)}
                  className="h-5 w-5 accent-chapel-700"
                />
                <span className="flex-1">{a.name}</span>
                {a.bankType && <span className="text-xs text-gray-600">{a.bankType.toLowerCase()}</span>}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      {state.error && <p className="mb-3 text-sm text-red-700" role="alert">{state.error}</p>}
      {state.success && <p className="mb-3 text-sm text-green-800" role="status">✓ {state.success}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" name="intent" value="save" disabled={pending} className={primaryButtonClass}>
          {pending ? 'Saving…' : 'Save'}
        </button>
        {!usingDefaults && (
          <button type="submit" name="intent" value="reset" disabled={pending} className={secondaryButtonClass} formNoValidate>
            Reset to default accounts
          </button>
        )}
      </div>
    </form>
  );
}
