"use client";

import { useSignedIn } from "@/lib/signed-in";

// The way to a person's own page, which signs them in first if it has to. On a
// narrow screen a drawing of a person stands in for the word.
export function AccountLink({ href }: { href: string }) {
  const label = useSignedIn() ? "Account" : "Sign in";
  return (
    <a
      href={href}
      className="rounded px-2 py-1.5 font-semibold whitespace-nowrap text-quiet no-underline transition-colors hover:bg-selected sm:px-3"
    >
      <span className="sr-only sm:not-sr-only">{label}</span>
      <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 sm:hidden" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="10" cy="6.5" r="3.4" />
        <path d="M3.5 17c.6-3.4 3.2-5 6.5-5s5.9 1.6 6.5 5" />
      </svg>
    </a>
  );
}
