/*
 * Access: what a learner needs for a lab, and the words the site uses for it.
 *
 * catalog.ts decides each lab's tier (the rule, or a written exception to it). The pages, the lab list,
 * the validator and the check of the built pages all take their words and their tests from here, so a
 * lab says the same thing wherever it is named. This file reads no files, so client components can use it.
 */
import type { AccessTier, Catalog, CollectionKind, Stage } from "./catalog.ts";
import { listNames } from "./words.ts";

/** The tiers this site knows, from the freest up. The two paid ones stand side by side: neither is freer. */
const RANK: Record<string, number> = { open: 0, "free-account": 1, course: 2, subscription: 2 };

export const isKnownTier = (id: string) => Object.hasOwn(RANK, id);
export const isPaid = (id: string) => RANK[id] === 2;
export const isFreer = (id: string, than: string) => RANK[id] < RANK[than];
/** Everything but an open lab is handed out by the account service, which decides who gets the file. */
export const needsAccount = (id: string) => id !== "open";

/** The words on a paid lab's page. `level` is the level's name, such as JNCIP-SP: a course is named by it. */
export function paidWords(tier: AccessTier, level: string) {
  const course = tier.id === "course";
  const what = course ? `${level} course` : "subscription";
  return {
    comesWith: course ? `Comes with the ${level} course.` : `Part of the ${tier.name}.`,
    /** Said while it cannot be got; null once it can. */
    notOpen: tier.onSale ? null : `The ${what} is not open yet.`,
    /** Where it can be got, once it can. */
    get: tier.onSale && tier.saleUrl ? { label: `Get the ${what}`, href: tier.saleUrl } : null,
  };
}

/** The tiers that have labs, in the catalog's order: one filter button each. */
export function tiersWithLabs(access: AccessTier[], labs: { access: AccessTier }[]): AccessTier[] {
  return access.filter((a) => labs.some((l) => l.access.id === a.id));
}

/** The filter an address asks for: /?access=subscription#labs, or /?account=none#labs for labs that need no account. */
export function wantedAccess(search: string, known: string[]): string | null {
  const address = new URLSearchParams(search);
  const wanted = address.get("access") ?? (address.get("account") === "none" ? "open" : null);
  return wanted && known.includes(wanted) ? wanted : null;
}

/** "JNCIA", "JNCIA and JNCIS": the levels at these stages, by the first part of their names. */
export function levelNames(levels: Catalog["levels"], stages: readonly Stage[], join = "and"): string {
  return listNames([...new Set(levels.filter((l) => stages.includes(l.stage)).map((l) => l.name.split("-")[0]))], join);
}

/** The levels where the rule puts this kind of lab in this tier, in words. */
export function levelsInTier(catalog: Catalog, kind: CollectionKind, tier: string, join = "and"): string {
  const row = catalog.accessRule[kind];
  return levelNames(catalog.levels, (Object.keys(row) as Stage[]).filter((s) => row[s] === tier), join);
}

/** What to say about the paid labs in the list. Nothing while the list has none. */
export function paidInList(catalog: Catalog): string | null {
  const paid = tiersWithLabs(catalog.access, catalog.labs).filter((a) => isPaid(a.id));
  if (!paid.length) return null;
  const marked = `Labs marked ${paid.map((a) => a.short).join(" or ")} are paid, and you can read about each of them here first.`;
  const closed = paid.filter((a) => !a.onSale).map((a) => (a.id === "course" ? "paid courses" : "the subscription"));
  if (!closed.length) return marked;
  const names = listNames(closed);
  const are = closed.length > 1 || closed[0] === "paid courses" ? "are" : "is";
  return `${marked} ${names.charAt(0).toUpperCase()}${names.slice(1)} ${are} not open yet.`;
}
