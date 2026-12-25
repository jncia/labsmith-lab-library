"use client";

import { useSignedIn } from "@/lib/signed-in";

// The download button of a lab that needs an account. The address is the same signed in or not: the account
// service hands over the file, asks for an email first, or says what the account is missing.
export function AccountDownload({ href, className, paid = false }: { href: string; className: string; paid?: boolean }) {
  const signedIn = useSignedIn();
  const free = signedIn ? null : "No account yet? The same link makes your free one. Then the download starts.";
  const bought = signedIn
    ? "If your account does not include this lab, the next page says what is missing."
    : "Already have access? Sign in with the email that has it. Then the download starts.";
  const note = paid ? bought : free;
  return (
    <>
      <a href={href} className={className}>
        {signedIn ? "Download the lab" : "Sign in and download"}
      </a>
      {note ? <p className="m-0 text-sm text-quiet">{note}</p> : null}
    </>
  );
}
