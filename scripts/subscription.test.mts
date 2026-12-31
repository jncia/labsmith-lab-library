/*
 * The subscription's own page, before and after it is on sale: one switch in the catalog turns it on, and the check of
 * the built pages finds a page that says the wrong one of the two. Works on the committed catalog and on the test
 * catalog (scripts/test-catalog.mts).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { subscriptionOffer } from "../src/lib/access.ts";
import { ACCOUNTS, loadCatalog, type Catalog } from "../src/lib/catalog.ts";
import { subscriptionProblems } from "./check-pages.mts";
import { writeTestCatalog, type State } from "./test-catalog.mts";

const COMMITTED = path.join(import.meta.dirname, "..", "content", "catalog");
const temp = (name: string) => fs.mkdtempSync(path.join(os.tmpdir(), `${name}-`));
function testCatalog(state: State): Catalog {
  const dir = temp("test-catalog");
  writeTestCatalog(dir, state);
  return loadCatalog(dir, { production: false });
}
function problems(catalog: Catalog, html: string | null): string {
  const out = temp("pages");
  if (html !== null) fs.writeFileSync(path.join(out, "subscription.html"), html);
  return subscriptionProblems(catalog, out).join("\n");
}

const CLOSED = `<p><strong>The subscription is not open yet.</strong></p><a href="${ACCOUNTS}/account">Hear when it opens</a> <p>Tick the box.</p>`;
const ON_SALE = `<a href="https://example.com/subscription">Get the subscription</a>`;

test("one switch: not open yet until the tier is on sale, and then the button that sells it", () => {
  const closed = { notOpen: "The subscription is not open yet.", get: [] };
  assert.deepEqual(subscriptionOffer(loadCatalog(COMMITTED, { production: false })), closed);
  for (const state of ["undelivered", "closed"] as const) assert.deepEqual(subscriptionOffer(testCatalog(state)), closed);
  assert.deepEqual(subscriptionOffer(testCatalog("on-sale")), {
    notOpen: null,
    get: [{ label: "Get the subscription", href: "https://example.com/subscription" }],
  });
});

test("only the subscription's own tier turns its page on, not the courses'", () => {
  const c = testCatalog("on-sale");
  const without = (id: string) => subscriptionOffer({ access: c.access.map((a) => (a.id === id ? { ...a, onSale: false } : a)) });
  assert.equal(without("course").notOpen, null);
  assert.deepEqual(without("subscription"), { notOpen: "The subscription is not open yet.", get: [] });
});

test("while it is closed, the built page says so, leads to the free account and sells nothing", () => {
  const c = testCatalog("closed");
  assert.equal(problems(c, CLOSED), "");
  assert.match(problems(c, null), /has no page/);
  assert.match(problems(c, CLOSED.replace("not open yet", "open")), /does not say "The subscription is not open yet\."/);
  assert.match(problems(c, CLOSED.replace("/account", "/")), /does not lead to the account page/);
  assert.match(problems(c, CLOSED.replace("Tick the box.", "")), /does not say to tick the box/);
  assert.match(problems(c, CLOSED + ON_SALE), /offers the subscription, which is not on sale/);
});

test("once it is on sale, the built page leads to the sale and no longer says that it is not open", () => {
  const c = testCatalog("on-sale");
  assert.equal(problems(c, ON_SALE), "");
  assert.match(problems(c, ON_SALE + CLOSED), /says that the subscription is not open yet, and it is on sale/);
  assert.match(problems(c, ON_SALE.replace("/subscription", "/")), /has no "Get the subscription" button to https:\/\/example\.com\/subscription/);
  // Words in a script are not words on the page, and a sale address keeps its & in the page's own spelling.
  assert.equal(problems(c, `${ON_SALE}<script>"not open yet"</script>`), "");
  const access = c.access.map((a) => (a.id === "subscription" ? { ...a, saleUrl: "https://example.com/buy?a=1&b=2" } : a));
  assert.equal(problems({ ...c, access }, ON_SALE.replace("/subscription", "/buy?a=1&amp;b=2")), "");
});

test("the page never names a price, open or not", () => {
  for (const [state, page] of [["closed", CLOSED], ["on-sale", ON_SALE]] as const) {
    for (const price of ["$10", "\u20ac 10", "10 USD"]) assert.match(problems(testCatalog(state), `${page} ${price} a month`), /names a price/);
  }
});
