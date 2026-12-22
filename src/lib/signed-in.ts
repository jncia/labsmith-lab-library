"use client";

import { useSyncExternalStore } from "react";

// The account service gives a signed-in browser one cookie this site can read,
// `fml_in=1`. It names nobody and opens nothing: it only lets a page say
// "Account" in place of "Sign in". The service decides what a browser may have.
const signedIn = () => /(^|; )fml_in=1(;|$)/.test(document.cookie);

// Signing in happens on another page, so look again on coming back to this one.
function whenBack(look: () => void) {
  document.addEventListener("visibilitychange", look);
  window.addEventListener("pageshow", look);
  return () => {
    document.removeEventListener("visibilitychange", look);
    window.removeEventListener("pageshow", look);
  };
}

/** Whether this browser is signed in. The page as built, and with no script, says it is not. */
export function useSignedIn() {
  return useSyncExternalStore(whenBack, signedIn, () => false);
}
