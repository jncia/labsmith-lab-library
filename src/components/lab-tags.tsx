// Labels on lab cards and lab pages. Not a client module, so the server-rendered
// lab page can use the constant as well as the components.

// A released lab carries no badge: whether it downloads straight away depends on
// its access, which the card's last line says. A paid lab also carries its tier as a tag (PaidTag).
export function StatusPill({ status }: { status: "in-review" | "released" }) {
  return status === "released" ? null : (
    <span className="inline-block rounded-full border border-line bg-surface px-2 py-px text-xs font-semibold text-quiet">
      Coming soon
    </span>
  );
}

// A paid lab says so first, wherever it is listed: "Subscription" or "Course or subscription". A free lab has no such tag.
export function PaidTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-full border border-accent bg-accent px-2 py-px text-xs font-semibold text-on-accent">
      {children}
    </span>
  );
}

// Find-the-fault labs are marked wherever they are listed, so they are easy to pick out.
export const TROUBLESHOOTING = "troubleshooting";

export function TroubleshootingTag() {
  return (
    <span className="inline-block rounded-full border border-not-yet bg-not-yet-soft px-2 py-px text-xs font-semibold text-not-yet">
      Troubleshooting
    </span>
  );
}
