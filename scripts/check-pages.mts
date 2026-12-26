/*
 * Reads the built pages against the catalog they were built from: each lab's page says what the lab needs, a
 * released lab has its download, no paid lab is marked as free, and each of its protocols and skills leads to the
 * list filtered on it. The last step of `npm run build`.
 *
 *   node scripts/check-pages.mts [<out folder>]
 */
import fs from "node:fs";
import path from "node:path";
import { isPaid, paidWords } from "../src/lib/access.ts";
import { loadCatalog, type Catalog } from "../src/lib/catalog.ts";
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
    const button = html.includes(`href="/download/labs/${lab.id}"`);
    if (button !== (lab.release.status === "released")) problems.push(`${lab.id}: is ${lab.release.status}, and its page has ${button ? "a" : "no"} download button`);
  }
  return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const catalog = loadCatalog();
  const problems = pageProblems(catalog, path.resolve(process.argv[2] ?? "out"));
  for (const p of problems) console.error(`  - ${p}`);
  if (problems.length) process.exit(1);
  console.log(`built pages: ${catalog.labs.length} lab page(s) say what the catalog says`);
}
