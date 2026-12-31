// Labels on lab cards and lab pages. Not a client module, so the server-rendered
// lab page can use the constant as well as the components.
import type { Tag } from "@/lib/catalog";
import { tagHref, type TagKind } from "@/lib/tags";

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

/** A lab's protocols and skills by name, each in the order its filter shows them. */
export type LabTag = { kind: TagKind; id: string; name: string };

export function labTags(lab: { protocols: string[]; skills: string[] }, named: { protocols: Tag[]; skills: Tag[] }): LabTag[] {
  return [
    ...named.protocols.filter((t) => lab.protocols.includes(t.id)).map((t) => ({ kind: "protocol" as const, ...t })),
    ...named.skills.filter((t) => lab.skills.includes(t.id)).map((t) => ({ kind: "skill" as const, ...t })),
  ];
}

const SMALL_TAG = "inline-block rounded border border-line bg-surface px-1.5 py-px text-xs text-quiet";

// Plain and quiet on a card: they help pick a lab, they are not warnings.
export function SmallTag({ children }: { children: React.ReactNode }) {
  return <span className={SMALL_TAG}>{children}</span>;
}

// On a lab's page each one leads to the other labs that have it. A plain link: the list reads its filters from the
// address when its page loads.
export function TagLink({ tag }: { tag: LabTag }) {
  return (
    <a href={tagHref(tag.kind, tag.id)} title={`See the ${tag.name} labs`} className="inline-flex min-h-8 items-center rounded border border-line bg-card px-2.5 text-sm font-semibold text-ink no-underline hover:bg-selected">
      {tag.name}
    </a>
  );
}
