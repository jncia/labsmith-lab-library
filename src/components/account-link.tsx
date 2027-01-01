"use client";

import { useSignedIn } from "@/lib/signed-in";

export function AccountLink({ href }: { href: string }) {
  const label = useSignedIn() ? "Account" : "Sign in";
  return <a href={href} className="account-link">{label}</a>;
}
