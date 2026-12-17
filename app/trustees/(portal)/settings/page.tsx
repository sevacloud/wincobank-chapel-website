/**
 * Trustee Portal — Settings
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Route: /trustees/settings
 *
 * Personal settings for the signed-in trustee. For now: which bank accounts
 * appear on the Overview (see lib/quickfile/account-visibility.ts).
 */

import { requireTrustee } from '@/lib/trustees/auth';
import { getBankAccounts, type BankAccount } from '@/lib/quickfile/reports';
import { DEFAULT_OVERVIEW_ACCOUNTS, visibleAccountIds } from '@/lib/quickfile/account-visibility';
import { Card, ErrorBox, PageHeading, errorMessage } from '../../components/ui';
import OverviewAccountsForm from '../../components/forms/OverviewAccountsForm';

export const metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const trustee = await requireTrustee();

  let accounts: BankAccount[];
  try {
    accounts = await getBankAccounts();
  } catch (e) {
    return (<><PageHeading title="Settings" /><ErrorBox message={errorMessage(e)} /></>);
  }

  return (
    <>
      <PageHeading title="Settings">Your own settings. They don&apos;t change what other trustees see.</PageHeading>
      <div className="max-w-xl">
        <Card title="Accounts on the Overview">
          <OverviewAccountsForm
            accounts={accounts.map((a) => ({ bankId: a.bankId, name: a.name, bankType: a.bankType }))}
            selected={visibleAccountIds(accounts, trustee.overviewBankIds)}
            defaults={DEFAULT_OVERVIEW_ACCOUNTS}
            usingDefaults={trustee.overviewBankIds === null}
          />
          <p className="mt-4 text-xs text-gray-700">
            Hiding an account only hides it from the Overview. Restricted money in a hidden account is still counted,
            and the Overview tells you how much there is.
          </p>
        </Card>
      </div>
    </>
  );
}
