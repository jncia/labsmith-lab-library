/*
 * Paid labs: the rule and its exceptions, the two facts of a paid tier, the words on the pages, the list's filter
 * and the check of the built pages. Works on the committed catalog and on the test catalog (scripts/test-catalog.mts),
 * whose paid labs are invented.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import YAML from "yaml";
import { isFoundBy, isPaid, levelsInTier, paidInList, paidWords, tiersWithLabs, wantedAccess, whatPaidOpens } from "../src/lib/access.ts";
import { ACCOUNT_DOWNLOADS, CatalogError, loadCatalog, type Catalog } from "../src/lib/catalog.ts";
import { downloadRedirects } from "../src/lib/hosting.ts";
import { pageProblems } from "./check-pages.mts";
import { writeTestCatalog, type State } from "./test-catalog.mts";
import { validate } from "./validate-catalog.mts";

const ROOT = path.join(import.meta.dirname, "..");
const COMMITTED = path.join(ROOT, "content", "catalog");
const TROUBLESHOOTING = ["troubleshooting-01-site-1-offline-after-a-circuit-failure", "troubleshooting-11-bringing-site-1-home-after-the-repair"];

const temp = (name: string) => fs.mkdtempSync(path.join(os.tmpdir(), `${name}-`));
function testDir(state: State) {
  const dir = temp("test-catalog");
  writeTestCatalog(dir, state);
  return dir;
}
const load = (dir: string) => loadCatalog(dir, { production: false });

type Raw = { access: Record<string, unknown>[]; labs: Record<string, unknown>[] };
/** The problems of a test catalog after one change to it. */
function problemsAfter(state: State, change: (m: Raw) => void): string {
  const dir = testDir(state);
  const file = path.join(dir, "catalog.yaml");
  const m = YAML.parse(fs.readFileSync(file, "utf8")) as Raw;
  change(m);
  fs.writeFileSync(file, YAML.stringify(m));
  try {
    load(dir);
    return "";
  } catch (e) {
    if (e instanceof CatalogError) return e.problems.join("\n");
    throw e;
  }
}
const tier = (m: Raw, id: string) => m.access.find((a) => a.id === id)!;
const lab = (m: Raw, id: string) => m.labs.find((l) => l.id === id)!;

test("the committed rule: who needs what, by kind and level", () => {
  const c = load(COMMITTED);
  assert.deepEqual(c.accessRule, {
    course: { associate: "open", specialist: "open", professional: "course", expert: "course" },
    library: { associate: "free-account", specialist: "subscription", professional: "subscription", expert: "subscription" },
  });
  assert.equal(levelsInTier(c, "course", "open"), "JNCIA and JNCIS");
  assert.equal(levelsInTier(c, "course", "open", "or"), "JNCIA or JNCIS");
  assert.equal(levelsInTier(c, "library", "free-account"), "JNCIA");
});

test("the committed labs: every library lab above JNCIA needs the subscription, which is not on sale, and no other lab is paid", () => {
  const c = load(COMMITTED);
  const paid = c.labs.filter((l) => isPaid(l.access.id));
  const library = c.labs.filter((l) => l.collection.kind === "library" && l.collection.level !== "jncia-junos");
  assert.deepEqual(paid.map((l) => l.id), library.map((l) => l.id));
  for (const id of TROUBLESHOOTING) assert.ok(paid.some((l) => l.id === id), id);
  assert.ok(paid.every((l) => l.access.id === "subscription" && l.release.status === "released"));
  assert.deepEqual(c.labs.filter((l) => l.exception), []);
  assert.deepEqual(c.access.filter((a) => isPaid(a.id)).map((a) => [a.id, a.delivered, a.onSale]), [["course", false, false], ["subscription", true, false]]);
  assert.match(paidInList(c)!, /^Labs marked “Subscription” are paid.* The subscription is not open yet\.$/);
});

test("an exception needs a reason and a day, and leads only to a freer tier", () => {
  const id = TROUBLESHOOTING[0];
  const exception = { access: "free-account", why: "It was out before.", since: "2026-12-24" };
  const after = (e: unknown, of = id) => problemsAfter("closed", (m) => void (lab(m, of).exception = e));
  assert.equal(after(exception), "");
  assert.match(after({ ...exception, why: undefined }), /exception: why is required/);
  assert.match(after({ ...exception, why: " " }), /why must be a non-empty string/);
  assert.match(after({ ...exception, since: "last week" }), /since must be a YYYY-MM-DD date/);
  assert.match(after({ ...exception, access: "vip" }), /vip is not in access/);
  for (const same of ["subscription", "course"]) assert.match(after({ ...exception, access: same }), /may only be freer than the rule makes it/);
  // Dearer than the rule: a course lab that needs no account cannot be put behind one.
  assert.match(after(exception, "jncis-sp-practice-01-bridge-the-customers-vlans"), /"Free account" is not freer than "Free, no account"/);
  // Without it, the rule holds: the file may only come from the account service, which is where it comes from.
  assert.equal(after(undefined), "");
  assert.match(problemsAfter("closed", (m) => void (lab(m, id).access = "open")), /access is not set by hand/);
});

test("a paid lab cannot be released while the site cannot hand it out", () => {
  const { release } = load(COMMITTED).labs.find((l) => l.id === TROUBLESHOOTING[0])!;
  assert.match(problemsAfter("undelivered", (m) => void Object.assign(lab(m, TROUBLESHOOTING[0]), release)), /needs "Full Mesh Labs subscription", which the site cannot deliver yet/);
});

test("the validator prints every exception with its reason", () => {
  assert.deepEqual(validate(ROOT, COMMITTED, { production: false }).exceptions, []);
  const dir = testDir("closed");
  const file = path.join(dir, "catalog.yaml");
  const m = YAML.parse(fs.readFileSync(file, "utf8")) as Raw;
  lab(m, TROUBLESHOOTING[0]).exception = { access: "free-account", why: "It was out before.", since: "2026-12-24" };
  fs.writeFileSync(file, YAML.stringify(m));
  const { problems, exceptions } = validate(ROOT, dir, { production: false });
  assert.deepEqual(problems, []);
  assert.deepEqual(exceptions, [`${TROUBLESHOOTING[0]}: "Free account" and not "Full Mesh Labs subscription", since 2026-12-24. It was out before.`]);
});

test("a paid tier says whether it can be got, and on sale it needs an address and a download behind it", () => {
  assert.match(problemsAfter("closed", (m) => void delete tier(m, "course").onSale), /course is a paid tier, so onSale must be true or false/);
  assert.match(problemsAfter("on-sale", (m) => void delete tier(m, "subscription").saleUrl), /subscription is on sale, so it needs a saleUrl/);
  assert.match(problemsAfter("on-sale", (m) => void (tier(m, "subscription").saleUrl = "http://example.com")), /saleUrl must be an https/);
  assert.match(problemsAfter("undelivered", (m) => void Object.assign(tier(m, "course"), { onSale: true, saleUrl: "https://example.com" })), /course is on sale, but the site cannot deliver/);
  assert.match(problemsAfter("closed", (m) => void (tier(m, "open").onSale = true)), /open is a free tier/);
  assert.match(problemsAfter("closed", (m) => void (tier(m, "open").id = "vip")), /vip is not a tier this site knows/);
});

test("a paid lab is listed always, and released only when the site can hand it out, by the account service", () => {
  assert.ok(load(testDir("undelivered")).labs.filter((l) => isPaid(l.access.id)).every((l) => l.release.status === "in-review" && !l.release.download));
  const c = load(testDir("closed"));
  const released = c.labs.filter((l) => isPaid(l.access.id) && l.release.status === "released");
  assert.deepEqual([...new Set(released.map((l) => l.access.id))].sort(), ["course", "subscription"]);
  const routes = downloadRedirects(c);
  for (const l of released) assert.ok(routes.some((r) => r.source === `/download/labs/${l.id}` && r.destination === `${ACCOUNT_DOWNLOADS}/${l.id}`), l.id);
  for (const id of released.map((l) => l.id)) {
    const elsewhere = problemsAfter("closed", (m) => void ((lab(m, id).download as Record<string, unknown>).url = "https://example.com/x.labpack"));
    assert.match(elsewhere, /needs an account that has paid access, so its url must be/);
  }
});

test("the words of a paid lab follow what can be got today", () => {
  const words = (state: State) => {
    const c = load(testDir(state));
    const of = (id: string) => paidWords(c, c.labs.find((l) => l.id === id)!);
    return { course: of("test-professional-course-one"), subscription: of("test-professional-library-one"), list: paidInList(c) };
  };
  const closed = words("closed");
  assert.deepEqual(closed.subscription, { comesWith: "Part of the Full Mesh Labs subscription.", notOpen: "The subscription is not open yet.", get: [] });
  assert.deepEqual(closed.course, {
    comesWith: "Comes with the JNCIP-SP course or the Full Mesh Labs subscription.",
    notOpen: "The JNCIP-SP course and the subscription are not open yet.",
    get: [],
  });
  assert.match(closed.list!, /^Labs marked “Course or subscription” or “Subscription” are paid.* Paid courses and the subscription are not open yet\.$/);
  const sale = words("on-sale");
  const subscribe = { label: "Get the subscription", href: "https://example.com/subscription" };
  assert.deepEqual(sale.subscription.get, [subscribe]);
  assert.deepEqual(sale.course.get, [{ label: "Get the JNCIP-SP course", href: "https://example.com/course" }, subscribe]);
  assert.equal(sale.subscription.notOpen ?? sale.course.notOpen, null);
  assert.doesNotMatch(sale.list!, /not open/);
});

test("a course lab with only one of its two ways on sale offers that one and says the other is not open yet", () => {
  const c = load(testDir("on-sale"));
  const course = c.labs.find((l) => l.id === "test-expert-course-one")!;
  const closed = (id: string) => paidWords({ ...c, access: c.access.map((a) => (a.id === id ? { ...a, onSale: false } : a)) }, course);
  assert.deepEqual([closed("subscription").notOpen, closed("subscription").get.map((g) => g.label)], ["The subscription is not open yet.", ["Get the JNCIE-SP course"]]);
  assert.deepEqual([closed("course").notOpen, closed("course").get.map((g) => g.label)], ["The JNCIE-SP course is not open yet.", ["Get the subscription"]]);
});

test("the subscription is every practice lab, wherever the tiers are explained", () => {
  const c = load(COMMITTED);
  assert.equal(whatPaidOpens(c), "The subscription opens every practice lab. A JNCIP or JNCIE course opens its own labs.");
  assert.ok(paidInList(load(testDir("closed")))!.includes(whatPaidOpens(c)));
  const said = (id: string) => c.access.filter((a) => a.id === id).map((a) => [a.short, a.note])[0];
  assert.deepEqual(said("course"), ["Course or subscription", "Comes with its course or the Full Mesh Labs subscription."]);
  assert.deepEqual(said("subscription"), ["Subscription", "Every practice lab, course labs included."]);
});

test("the list has one access filter for each tier that has labs, and an address can choose one", () => {
  const names = (c: Catalog) => tiersWithLabs(c.access, c.labs).map((a) => a.short);
  assert.deepEqual(names(load(COMMITTED)), ["No account", "Free account", "Subscription"]);
  assert.deepEqual(names(load(testDir("closed"))), ["No account", "Free account", "Course or subscription", "Subscription"]);
  const known = ["open", "subscription"];
  assert.equal(wantedAccess("?access=subscription", known), "subscription");
  assert.equal(wantedAccess("?access=course", known), null);
  assert.equal(wantedAccess("?account=none", known), "open", "the address in use before this filter had tiers");
  assert.equal(wantedAccess("", known), null);
});

test("the subscription filter also finds the paid course labs, and no other filter finds more than its own", () => {
  const { access, labs } = load(testDir("closed"));
  const paid = labs.filter((l) => isPaid(l.access.id));
  const course = paid.filter((l) => l.access.id === "course");
  const found = (chosen: string, from = labs) => from.filter((l) => isFoundBy(chosen, l.access.id));
  assert.deepEqual(found("subscription"), paid);
  assert.ok(course.length > 0 && course.length < paid.length);
  assert.deepEqual(found("course"), course);
  for (const id of ["open", "free-account"]) assert.deepEqual(found(id), labs.filter((l) => l.access.id === id));
  // With course labs alone in the list the subscription still has its button, because it opens them.
  assert.deepEqual(tiersWithLabs(access, course).map((a) => a.id), ["course", "subscription"]);
});

test("the check of the built pages tells a paid page that is marked free, says too little or lacks its download or a tag's link", () => {
  const all = load(testDir("closed"));
  const c = { ...all, labs: all.labs.filter((l) => l.id === "test-specialist-library-one") };
  const page = (free: boolean, text: string) =>
    `<script type="application/ld+json">${JSON.stringify({ isAccessibleForFree: free })}</script><p>${text}</p><a class="lab-puzzle" href="/arcade/">Puzzles</a><a href="/download/labs/test-specialist-library-one">x</a><a href="/?protocol=ospf#labs">OSPF</a>`;
  const good = "<strong>Part of the Full Mesh Labs subscription.</strong> <!-- -->The subscription is not open yet.";
  const problems = (html: string) => {
    const out = temp("pages");
    fs.mkdirSync(path.join(out, "labs"));
    if (html) fs.writeFileSync(path.join(out, "labs", "test-specialist-library-one.html"), html);
    return pageProblems(c, out).join("\n");
  };
  assert.equal(problems(page(false, good)), "");
  assert.match(problems(""), /has no page/);
  assert.match(problems(page(true, good)), /is paid, but its page tells search engines otherwise/);
  assert.match(problems(page(false, good).replace("}</script>", ',"offers":{"price":"0"}}</script>')), /names an offer/);
  assert.match(problems(page(false, "Part of the Full Mesh Labs subscription.")), /does not say "The subscription is not open yet\."/);
  assert.match(problems(page(false, good).replace("/arcade/", "/arcade/p/02")), /missing phone practice link/);
  assert.match(problems(page(false, good).replace("/download/", "/")), /no download button/);
  assert.match(problems(page(false, good).replace("?protocol=", "?topic=")), /has no link to \/\?protocol=ospf#labs/);
});

test("the test catalog never builds for production and never writes over a folder that holds something", () => {
  const dir = testDir("closed");
  assert.throws(() => loadCatalog(dir, { production: true }), /development catalog can never be built for production/);
  assert.throws(() => writeTestCatalog(dir), /is not empty/);
});
