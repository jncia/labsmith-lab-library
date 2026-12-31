/*
 * Access: what a learner needs for a lab, and the words the site uses for it.
 *
 * catalog.ts decides each lab's tier (the rule, or a written exception to it). The pages, the lab list,
 * the validator and the check of the built pages all take their words and their tests from here, so a
 * lab says the same thing wherever it is named. This file reads no files, so client components can use it.
 */
import type { AccessTier, Catalog, CatalogLab, CollectionKind, Stage } from "./catalog.ts";
import { listNames } from "./words.ts";

/** The tiers this site knows, from the freest up. The two paid ones stand side by side: an exception never leads
 * from one to the other. */
const RANK: Record<string, number> = { open: 0, "free-account": 1, course: 2, subscription: 2 };

export const isKnownTier = (id: string) => Object.hasOwn(RANK, id);
export const isPaid = (id: string) => RANK[id] === 2;
export const isFreer = (id: string, than: string) => RANK[id] < RANK[than];
/** Everything but an open lab is handed out by the account service, which decides who gets the file. */
export const needsAccount = (id: string) => id !== "open";

/** The paid tiers that open a lab of tier `id`. The subscription opens every paid lab, a course's own ones too. */
const opensWith = (id: string) => (id === "course" ? ["course", "subscription"] : [id]);

/** Whether the Access filter `chosen` finds a lab of tier `id`: the subscription finds every lab it opens. */
export const isFoundBy = (chosen: string, id: string) => opensWith(id).includes(chosen);

const notOpenYet = (names: string[], many = names.length > 1) => `${listNames(names)} ${many ? "are" : "is"} not open yet.`;
const sentence = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

/** Of these ways to a paid lab, what cannot be got yet and where the rest can. */
function forSale(ways: (AccessTier & { what: string })[]) {
  const closed = ways.filter((a) => !a.onSale).map((a) => `the ${a.what}`);
  return {
    /** What cannot be got yet; null once all of it can. */
    notOpen: closed.length ? sentence(notOpenYet(closed)) : null,
    /** Where it can be got: one button for each way that is on sale. */
    get: ways.flatMap((a) => (a.onSale && a.saleUrl ? [{ label: `Get the ${a.what}`, href: a.saleUrl }] : [])),
  };
}

/** The subscription as its own page tells of it: `notOpen` until the tier is on sale, and from then on `get`. */
export function subscriptionOffer(catalog: Pick<Catalog, "access">) {
  return forSale(catalog.access.filter((a) => a.id === "subscription").map((a) => ({ ...a, what: "subscription" })));
}

/** The words on a paid lab's page. A course is named by its level, such as JNCIP-SP. */
export function paidWords(catalog: Pick<Catalog, "access" | "levels">, lab: Pick<CatalogLab, "access" | "collection">) {
  const level = catalog.levels.find((l) => l.id === lab.collection.level)?.name ?? lab.collection.title;
  const ways = catalog.access
    .filter((a) => isFoundBy(a.id, lab.access.id))
    .map((a) => ({ ...a, what: a.id === "course" ? `${level} course` : "subscription" }));
  const subscription = ways.find((a) => a.id === "subscription")?.name ?? "subscription";
  return {
    comesWith: lab.access.id === "course" ? `Comes with the ${level} course or the ${subscription}.` : `Part of the ${subscription}.`,
    ...forSale(ways),
  };
}

/** The tiers that find a lab in the list, in the catalog's order: one filter button each. */
export function tiersWithLabs(access: AccessTier[], labs: { access: AccessTier }[]): AccessTier[] {
  return access.filter((a) => labs.some((l) => isFoundBy(a.id, l.access.id)));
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

/** What each paid tier opens, in words, for the pages that explain them. */
export function whatPaidOpens(catalog: Catalog): string {
  return `The subscription opens every practice lab. A ${levelsInTier(catalog, "course", "course", "or")} course opens its own labs.`;
}

/** What to say about the paid labs in the list. Nothing while the list has none. */
export function paidInList(catalog: Catalog): string | null {
  const paid = catalog.labs.filter((l) => isPaid(l.access.id));
  if (!paid.length) return null;
  const tags = catalog.access.filter((a) => paid.some((l) => l.access.id === a.id)).map((a) => `\u201c${a.short}\u201d`);
  const closed = tiersWithLabs(catalog.access, paid).filter((a) => !a.onSale).map((a) => a.id);
  const names = closed.map((id) => (id === "course" ? "paid courses" : "the subscription"));
  return [
    `Labs marked ${listNames(tags, "or")} are paid, and you can read about each of them here first.`,
    whatPaidOpens(catalog),
    ...(names.length ? [sentence(notOpenYet(names, names.length > 1 || closed[0] === "course"))] : []),
  ].join(" ");
}
