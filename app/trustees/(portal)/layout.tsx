/**
 * Trustee portal shell — auth gate, navigation, period selector
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Every route in the (portal) group renders inside this layout, which
 * redirects anyone who isn't a signed-in trustee to /trustees/login.
 * Pages and actions still call requireTrustee() themselves: layouts don't
 * re-run on client-side navigation, so they can't be the only check.
 *
 * Navigation: the public site header is hidden here. On desktop the portal
 * menu is the sticky sidebar; on smaller screens it sits in PortalHeader's
 * burger menu, so the page content starts at the top of the screen.
 */

import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireTrustee } from '@/lib/trustees/auth';
import { signOut } from '../actions';
import PortalNav from '../components/PortalNav';
import PortalHeader from '../components/PortalHeader';

export const metadata: Metadata = {
  title: { default: 'Trustee Portal', template: '%s — Trustee Portal' },
  robots: { index: false, follow: false },
};

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  // Pages enforce the temporary-password redirect themselves (the account page must stay reachable).
  const trustee = await requireTrustee({ allowTemporaryPassword: true });

  // Same menu in both places; only one is shown at a time (lg breakpoint).
  const menu = (
    <>
      <p className="mb-5 text-sm text-gray-700 truncate" title={trustee.email}>
        Signed in as <strong className="text-gray-900">{trustee.name}</strong>
      </p>
      <Suspense>
        <PortalNav />
      </Suspense>
      <form action={signOut} className="mt-2">
        <button type="submit" className="w-full min-h-11 rounded-lg border border-gray-400 bg-white px-4 py-2.5 text-left text-[15px] font-medium text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-chapel-500">
          Sign out
        </button>
      </form>
    </>
  );

  return (
    <>
    <PortalHeader>{menu}</PortalHeader>
    <div className="bg-gray-50 min-h-full">
      <div className="max-w-7xl mx-auto px-4 py-6 lg:flex lg:gap-8">
        {/* Desktop only. Sticky below the portal header (~4rem tall) while the content scrolls. */}
        <aside className="hidden lg:block lg:w-56 lg:shrink-0 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          {menu}
        </aside>
        <div className="flex-1 min-w-0">
          {children}
        </div>
      </div>
    </div>
    </>
  );
}
