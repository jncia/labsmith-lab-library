/*
 * Reads the built pages against the catalog they were built from: each lab's page says what the lab needs, a
 * released lab has its download, no paid lab is marked as free, and each of its protocols and skills leads to the
 * list filtered on it. The subscription's page says that it is not open yet until it is on sale, and then leads to
 * where it is sold. The last step of `npm run build`.
 *
 *   node scripts/check-pages.mts [<out folder>]
 */
import fs from "node:fs";
import path from "node:path";
import { isPaid, paidWords, subscriptionOffer } from "../src/lib/access.ts";
import { phonePuzzles } from "../src/lib/arcade.ts";
import { ACCOUNTS, loadCatalog, type Catalog } from "../src/lib/catalog.ts";
import { tagHref } from "../src/lib/tags.ts";

/** A page's words as a reader gets them: no scripts or tags. */
function words(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
}

export function pageProblems(catalog: Catalog, outDir: string): string[] {
  const problems: string[] = [];
  for (const lab of catalog.labs) {
    const file = path.join(outDir, "labs", `${lab.id}.html`);
    if (!fs.existsSync(file)) {
      problems.push(`${lab.id}: has no page`);
      continue;
    }
    const html = fs.readFileSync(file, "utf8");
    const text = words(html);
    const says = (what: string) => {
      if (!text.includes(what)) problems.push(`${lab.id}: its page does not say "${what}"`);
    };
    const data = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
    const facts = data ? (JSON.parse(data[1]) as Record<string, unknown>) : {};
    const paid = isPaid(lab.access.id);
    if (facts.isAccessibleForFree !== !paid) problems.push(`${lab.id}: is ${paid ? "paid" : "free"}, but its page tells search engines otherwise`);
    if (paid && /"(?:offers|price)"/.test(data?.[1] ?? "")) problems.push(`${lab.id}: its page names an offer`);
    if (paid) {
      const w = paidWords(catalog, lab);
      says(w.comesWith);
      if (w.notOpen) says(w.notOpen);
    } else says(`${lab.access.name}.`);
    for (const href of [...lab.protocols.map((t) => tagHref("protocol", t)), ...lab.skills.map((t) => tagHref("skill", t))]) {
      if (!html.includes(`href="${href}"`)) problems.push(`${lab.id}: its page has no link to ${href}`);
    }
    const puzzle = phonePuzzles.get(lab.id);
    const target = puzzle ? `/arcade/p/${puzzle[0]}` : "/arcade/";
    if (puzzle) says(puzzle[1]);
    const practiceLink = /<a\b[^>]*\bclass="lab-puzzle"[^>]*>/.exec(html)?.[0];
    if (!practiceLink?.includes(`href="${target}"`)) problems.push(`${lab.id}: missing phone practice link to ${target}`);
    const button = html.includes(`href="/download/labs/${lab.id}"`);
    if (button !== (lab.release.status === "released")) problems.push(`${lab.id}: is ${lab.release.status}, and its page has ${button ? "a" : "no"} download button`);
  }
  return problems;
}

export function subscriptionProblems(catalog: Catalog, outDir: string): string[] {
  const file = path.join(outDir, "subscription.html");
  if (!fs.existsSync(file)) return ["subscription: has no page"];
  const html = fs.readFileSync(file, "utf8").replace(/<script\b[\s\S]*?<\/script>/g, " ");
  const text = words(html);
  const leadsTo = (address: string) => html.replace(/&amp;/g, "&").includes(`href="${address}"`);
  const { notOpen, get } = subscriptionOffer(catalog);
  const problems: string[] = [];
  if (notOpen) {
    if (!text.includes(notOpen)) problems.push(`does not say "${notOpen}"`);
    if (!leadsTo(`${ACCOUNTS}/account`)) problems.push("does not lead to the account page, where news by email is chosen");
    if (!/tick the box/i.test(text)) problems.push("does not say to tick the box for news");
    if (text.includes("Get the subscription")) problems.push("offers the subscription, which is not on sale");
  } else if (/not open yet|when it opens/i.test(text)) problems.push("says that the subscription is not open yet, and it is on sale");
  for (const g of get) if (!leadsTo(g.href) || !text.includes(g.label)) problems.push(`has no "${g.label}" button to ${g.href}`);
  if (/[$\u20ac\u00a3]\s?\d|\d\s?(?:USD|EUR|GBP)\b/.test(text)) problems.push("names a price, which only the page that sells it may do");
  return problems.map((p) => `subscription: its page ${p}`);
}

// A link in the desktop hero or in the site navigation cannot stand in for
// a phone action. Check each product's own labelled region in the export.
export function phoneIntroProblems(html: string): string[] {
  const errors: string[] = [];
  const arcade = html.match(/<section\b[^>]*aria-labelledby="arcade-name"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? "";
  const windows = html.match(/<section\b[^>]*aria-labelledby="windows-name"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? "";
  if (!/Full Mesh Arcade.*browser simulator/i.test(words(arcade))) errors.push("Label the Arcade browser simulator on phones");
  if (!/Full Mesh Labs.*Windows 11 app/i.test(words(windows))) errors.push("Label the Labs Windows app on phones");
  for (const href of ["/arcade/", "/arcade/daily", "/arcade/p/02"]) {
    if (!arcade.includes(`href="${href}"`)) errors.push(`Phone Arcade section is missing ${href}`);
  }
  for (const href of ["/client", "#labs"]) {
    if (!windows.includes(`href="${href}"`)) errors.push(`Phone Windows section is missing ${href}`);
  }
  if (/href="(?:\/client|\/download\/|\/?#labs|\/labs\/)/.test(arcade)) errors.push("Keep PC links outside the phone Arcade section");
  if (windows.includes('href="/arcade/')) errors.push("Keep puzzles outside the phone Windows section");
  return errors;
}

// These links are read from the rendered page because Arcade is a separate
// application on the same origin. Its files should never enter this export.
export function familyProblems(outDir: string): string[] {
  const html = fs.readFileSync(path.join(outDir, "index.html"), "utf8").replace(/<script\b[\s\S]*?<\/script>/g, " ");
  const errors = phoneIntroProblems(html);
  for (const href of ["https://fullmeshacademy.com/", "/client#watch"]) {
    if (!html.includes(`href="${href}"`)) errors.push(`Home page is missing ${href}`);
  }
  if (fs.existsSync(path.join(outDir, "arcade")) || fs.existsSync(path.join(outDir, "arcade.html"))) {
    errors.push("The Labs export also contains the Arcade route");
  }
  const privacy = fs.readFileSync(path.join(outDir, "privacy.html"), "utf8");
  if (!privacy.includes('id="arcade"')) errors.push("Missing Arcade privacy information");
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const catalog = loadCatalog();
  const out = path.resolve(process.argv[2] ?? "out");
  const problems = [...pageProblems(catalog, out), ...subscriptionProblems(catalog, out), ...familyProblems(out)];
  for (const p of problems) console.error(`  - ${p}`);
  if (problems.length) process.exit(1);
  console.log(`built pages: ${catalog.labs.length} lab page(s) and the subscription's page say what the catalog says`);
}
