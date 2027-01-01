"use client";

import { useRef, useState } from "react";

// Only share the canonical lab page. A download can require Windows or a
// particular account, and the current address may contain query parameters.
export function LabLink({ title, url }: { title: string; url: string }) {
  const [manual, setManual] = useState(false);
  const [result, setResult] = useState<"ready" | "copied" | "blocked">("ready");
  const field = useRef<HTMLInputElement>(null);

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `${title} · Full Mesh Labs`, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    setManual(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      field.current?.focus();
      field.current?.select();
      setResult("blocked");
    }
  }

  if (manual) {
    return (
      <div className="lab-copy">
        <label htmlFor="pc-lab-link" aria-live="polite">
          {result === "blocked" ? "Touch and hold the link to copy it." : "Open this link on your PC"}
        </label>
        <input ref={field} id="pc-lab-link" value={url} readOnly onFocus={(event) => event.currentTarget.select()} />
        <button type="button" onClick={copy} aria-live="polite">{result === "copied" ? "Copied" : "Copy"}</button>
      </div>
    );
  }
  return (
    <button type="button" className="lab-share" onClick={share}>
      <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 12V2m-4 4 4-4 4 4M5 8H3v10h14V8h-2" />
      </svg>
      Share PC lab link
    </button>
  );
}
