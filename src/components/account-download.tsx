"use client";

import { useSignedIn } from "@/lib/signed-in";

// The download button of a lab that needs a free account. The address is the same
// signed in or not: the account service hands over the file or asks for an email first.
export function AccountDownload({ href, className }: { href: string; className: string }) {
  const signedIn = useSignedIn();
  return (
    <>
      <a href={href} className={className}>
        {signedIn ? "Download the lab" : "Sign in and download"}
      </a>
      {signedIn ? null : (
        <p className="m-0 text-sm text-quiet">
          No account yet? The same link makes your free one. Then the download starts.
        </p>
      )}
    </>
  );
}
