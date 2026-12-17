'use client';

/**
 * Trustee portal menu (sidebar on desktop, burger menu on smaller screens)
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 */

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

const REPORTS = [
  { href: '/trustees', label: 'Overview' },
  { href: '/trustees/monthly', label: 'Monthly Summary' },
  { href: '/trustees/projects', label: 'Projects' },
  { href: '/trustees/utilities', label: 'Utilities' },
  { href: '/trustees/annual-statement', label: 'Annual Statement' },
  { href: '/trustees/year-comparison', label: '3-Year Comparison' },
];

// Also active on sub-pages, e.g. /trustees/expenses/new.
const RECORDS = [
  { href: '/trustees/expenses', label: 'View Expenses', prefix: true },
  { href: '/trustees/invoices', label: 'View Invoices', prefix: true },
];

type NavItem = { href: string; label: string; prefix?: boolean };

/**
 * One menu section: a heading, then a bordered list with a line between
 * items, so each option reads as its own row. Rows are full width with
 * 44px+ tap targets and a › chevron. The current page is dark green with
 * white text (AAA) plus a "Current page" marker, so it doesn't rely on colour.
 */
function NavGroup({ title, items, query }: { title: string; items: NavItem[]; query: string }) {
  const pathname = usePathname();
  return (
    <div className="mb-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-2">{title}</h2>
      <ul className="overflow-hidden rounded-lg border border-gray-300 bg-white divide-y divide-gray-300">
        {items.map((item) => {
          const active = pathname === item.href || (item.prefix && pathname.startsWith(`${item.href}/`));
          return (
            <li key={item.href}>
              <Link
                href={item.href + query}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 items-center justify-between gap-2 px-4 py-2.5 text-[15px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-chapel-500 ${
                  active ? 'bg-chapel-700 font-semibold text-white' : 'text-gray-900 hover:bg-gray-100'
                }`}
              >
                <span>{item.label}</span>
                {active
                  ? <span className="text-xs font-normal">Current page</span>
                  : <span aria-hidden="true" className="text-lg leading-none text-gray-600">›</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function PortalNav() {
  const fy = useSearchParams().get('fy');
  const query = fy ? `?fy=${encodeURIComponent(fy)}` : '';
  return (
    <nav aria-label="Trustee portal">
      <NavGroup title="Reports" items={REPORTS} query={query} />
      <NavGroup title="Expenses & Invoices" items={RECORDS} query={query} />
      <NavGroup
        title="Admin"
        items={[
          { href: '/trustees/settings', label: 'Settings' },
          { href: '/trustees/admin', label: 'Manage Trustees' },
          { href: '/trustees/account', label: 'Change Password' },
        ]}
        query=""
      />
    </nav>
  );
}
