/**
 * Trustee Portal — Invoices
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Route: /trustees/invoices?fy=&from=&to=&filter=all|restricted
 *
 * Lists QuickFile invoices in the period (see components/DocumentList),
 * optionally only those tagged Restricted in QuickFile.
 */

import { requireTrustee } from '@/lib/trustees/auth';
import { resolvePeriod, type SearchParams } from '../../components/ui';
import DocumentList from '../../components/DocumentList';
import { invoiceFilter } from '@/lib/quickfile/invoice-filters';

export const metadata = { title: 'Invoices' };

export default async function InvoicesPage({ searchParams }: { searchParams: SearchParams }) {
  await requireTrustee();
  const filter = invoiceFilter((await searchParams).filter);
  return <DocumentList kind="invoice" period={await resolvePeriod(searchParams)} intro="Sales invoices raised in QuickFile." filter={filter} />;
}
