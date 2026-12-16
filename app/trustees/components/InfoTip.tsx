/**
 * Small accessible "ⓘ" tooltip
 * © Liamarjit Bhogal (© Seva Cloud 2026)
 *
 * Opens on hover, on keyboard focus and on tap (for phones), closes with
 * Escape or a second tap. Screen readers get the text through
 * aria-describedby, so it's announced even if never opened.
 */

'use client';

import { useId, useState } from 'react';

export default function InfoTip({ text, label = 'More information' }: { text: string; label?: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex group align-middle">
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        aria-expanded={open}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((o) => !o); }}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
        onBlur={() => setOpen(false)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-gray-700 text-[11px] font-bold leading-none text-gray-900 bg-white hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-chapel-500"
      >
        i
      </button>
      <span
        id={id}
        role="tooltip"
        className={`${open ? 'block' : 'hidden'} group-hover:block group-focus-within:block absolute left-1/2 top-full z-20 mt-2 w-64 -translate-x-1/2 rounded-md bg-gray-900 px-3 py-2 text-left text-xs font-normal leading-snug text-white shadow-lg`}
      >
        {text}
      </span>
    </span>
  );
}
