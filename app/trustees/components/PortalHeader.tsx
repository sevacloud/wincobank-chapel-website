/**
 * Trustee portal header
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Replaces the public site header on portal pages (the site Header hides
 * itself there), so trustees only see portal navigation:
 * - Phones/tablets: a burger button opens the portal menu (passed in as
 *   children from the server layout: name, PortalNav, sign out).
 * - Desktop: the menu lives in the sidebar instead; the header just has the
 *   name of the site and a link back to the public website.
 */

'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function PortalHeader({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
        <Link href="/trustees" className="text-lg font-bold text-gray-900 hover:text-chapel-700 transition-colors">
          Wincobank Chapel <span className="font-normal text-gray-700">· Trustee Portal</span>
        </Link>

        <Link href="/" className="hidden lg:inline text-sm text-gray-700 hover:text-gray-900 underline">
          View public website
        </Link>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="lg:hidden p-2 rounded-md text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-chapel-500"
          aria-label={open ? 'Close portal menu' : 'Open portal menu'}
          aria-expanded={open}
          aria-controls="portal-menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            {open ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu. Closes when a link inside it is followed. */}
      <div
        id="portal-menu"
        hidden={!open}
        onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false); }}
        className="lg:hidden border-t border-gray-200 bg-gray-50 px-4 py-4 max-h-[calc(100vh-4.5rem)] overflow-y-auto"
      >
        {children}
        <Link href="/" className="mt-4 mb-2 inline-block text-[15px] text-gray-900 underline">View public website</Link>
      </div>
    </header>
  );
}
