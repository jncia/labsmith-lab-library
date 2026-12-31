/*
 * Writes a test catalog: the released labs of content/catalog and invented ones at JNCIS, JNCIP and JNCIE level, so
 * that paid labs of every kind can be looked at and tested. Every invented lab says so in its title.
 *
 *   node scripts/test-catalog.mts [--state undelivered|closed|on-sale] <folder>
 *
 * undelivered: the paid labs can only be in review, the real ones too. closed: the site can hand them out, and
 * neither paid tier can be got yet. on-sale: both can. It is a development catalog, so it never builds for production.
 * The folder must be new or empty.
 */
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { isPaid } from "../src/lib/access.ts";
import { ACCOUNT_DOWNLOADS, loadCatalog, type LabMeta } from "../src/lib/catalog.ts";
import { protocolsFor, sizeFor, skillsFor } from "../src/lib/tags.ts";

export const STATES = ["undelivered", "closed", "on-sale"] as const;
export type State = (typeof STATES)[number];

const SOURCE = path.join(import.meta.dirname, "..", "content", "catalog");

const COLLECTIONS = [
  { id: "test-jncis-sp-library", level: "jncis-sp", kind: "library" },
  { id: "test-jncip-sp-course", level: "jncip-sp", kind: "course" },
  { id: "test-jncip-sp-library", level: "jncip-sp", kind: "library" },
  { id: "test-jncie-sp-course", level: "jncie-sp", kind: "course" },
  { id: "test-jncie-sp-library", level: "jncie-sp", kind: "library" },
];

/** [id, collection, title, still in review whatever the state] */
const LABS: [string, string, string, boolean?][] = [
  ["test-specialist-library-one", "test-jncis-sp-library", "Invented: two areas and a quiet LAN"],
  ["test-specialist-library-two", "test-jncis-sp-library", "Invented: a lab still in review", true],
  ["test-professional-course-one", "test-jncip-sp-course", "Invented: a customer with two sites"],
  ["test-professional-library-one", "test-jncip-sp-library", "Invented: a path that prefers the long way"],
  ["test-expert-course-one", "test-jncie-sp-course", "Invented: a day in the operations room"],
  ["test-expert-library-one", "test-jncie-sp-library", "Invented: four faults before lunch"],
];

function invented(id: string, title: string, level: string): LabMeta {
  const node = (n: number) => ({ id: `r${n}`, label: `R${n}`, shape: "router" as const, tier: n, order: 0, locals: [{ interface: "lo0", address: `203.0.113.${n}/32` }] });
  const link = (a: number, b: number) => ({
    a: { node: `r${a}`, interface: `ge-0/0/${b}`, address: `192.0.2.${a * 4 + 1}/30` },
    b: { node: `r${b}`, interface: `ge-0/0/${a}`, address: `192.0.2.${a * 4 + 2}/30` },
    subnet: `192.0.2.${a * 4}/30`,
  });
  const nodes = [node(1), node(2), node(3)];
  const topics = ["Invented topic", "OSPF areas"];
  return {
    schema: "labpack-site.lab.v1",
    id,
    title,
    summary: "This lab does not exist. It is here to show how a lab's page looks before a real one is listed.",
    prerequisites: "Nothing: this lab is invented.",
    labType: "build",
    level,
    certifications: [level],
    topics,
    protocols: protocolsFor(title, topics),
    skills: skillsFor(title, topics),
    estimatedMinutes: 60,
    stages: [
      { id: "stage-1", title: "The first invented stage", goal: "Bring the three routers up, so that each reaches the others." },
      { id: "stage-2", title: "The second invented stage", goal: "Make the far router reachable when the middle link is down." },
    ],
    devices: [1, 2, 3].map((n) => ({ id: `r${n}`, label: `R${n}`, context: n === 1 ? ("main" as const) : ("logical-system" as const) })),
    topology: { nodes, links: [link(1, 2), link(2, 3)] },
    size: sizeFor(nodes),
    requirements: { routers: 1, image: { vendor: "Juniper", product: "vJunos-router", version: "26.2R1.7" }, minimumFreeMemoryGb: 6, minimumCores: 4 },
    qualification: { status: "passed", date: "2026-12-24" },
  };
}

type Entry = Record<string, unknown> & { id: string };

export function writeTestCatalog(dir: string, state: State = "closed") {
  const m = YAML.parse(fs.readFileSync(path.join(SOURCE, "catalog.yaml"), "utf8")) as Record<string, Entry[]> & { kind: string };
  m.kind = "development";
  const delivered = state !== "undelivered";
  for (const a of m.access) {
    if (a.id !== "course" && a.id !== "subscription") continue;
    Object.assign(a, { delivered, onSale: state === "on-sale" }, state === "on-sale" ? { saleUrl: `https://example.com/${a.id}` } : {});
  }
  if (!delivered) {
    const paid = new Set(loadCatalog(SOURCE).labs.filter((l) => isPaid(l.access.id)).map((l) => l.id));
    m.labs = m.labs.map((l) => (paid.has(l.id) ? { id: l.id, collection: l.collection, status: "in-review" } : l));
    // A level whose labs are all paid has none released then, so it is not available yet.
    const levelOf = new Map(m.collections.map((c) => [c.id, c.level]));
    const out = new Set(m.labs.filter((l) => l.status === "released").map((l) => levelOf.get(l.collection as string)));
    for (const level of m.levels) if (level.status === "available" && !out.has(level.id)) level.status = "in-review";
  }
  for (const c of COLLECTIONS) {
    const level = m.levels.find((l) => l.id === c.level)!;
    if (level.status !== "available") level.status = delivered ? "available" : "in-review";
    const course = c.kind === "course";
    m.collections.push({
      ...c,
      title: `${level.name as string} ${course ? "course labs" : "practice library"} (invented)`,
      short: course ? "Course labs" : "Practice library",
      summary: "Invented labs.",
      unlistedInReview: 0,
    });
  }
  // It never writes over a catalog: a development catalog can hold a person's real labs.
  if (fs.existsSync(dir) && fs.readdirSync(dir).length) throw new Error(`${dir} is not empty: name a new folder`);
  fs.cpSync(path.join(SOURCE, "labs"), path.join(dir, "labs"), { recursive: true });
  for (const [id, collection, title, inReview] of LABS) {
    const release = {
      status: "released",
      learnerReadOn: "2026-12-24",
      download: { url: `${ACCOUNT_DOWNLOADS}/${id}`, fileName: `${id}.labpack`, bytes: 20000, sha256: "0".repeat(64) },
    };
    m.labs.push({ id, collection, ...(delivered && !inReview ? release : { status: "in-review" }) });
    const level = COLLECTIONS.find((c) => c.id === collection)!.level;
    fs.writeFileSync(path.join(dir, "labs", `${id}.json`), JSON.stringify(invented(id, title, level), null, 2) + "\n");
  }
  fs.writeFileSync(path.join(dir, "catalog.yaml"), YAML.stringify(m));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const i = args.indexOf("--state");
  const state = (i < 0 ? "closed" : args.splice(i, 2)[1]) as State;
  if (args.length !== 1 || !STATES.includes(state)) {
    console.error(`usage: node scripts/test-catalog.mts [--state ${STATES.join("|")}] <folder>`);
    process.exit(2);
  }
  writeTestCatalog(path.resolve(args[0]), state);
  console.log(`wrote a test catalog (${state}) to ${args[0]}`);
}
