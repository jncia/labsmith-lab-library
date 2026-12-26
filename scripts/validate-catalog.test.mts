/*
 * Self-test of the publish gate: every rule is shown to fire on a planted
 * violation, and a clean catalog passes. Run with `npm test`.
 *
 * This file spells leak patterns out on purpose, so the leak scan skips it
 * (see SCAN_EXEMPT). Everything here is invented: no real lab, host or person.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import YAML from "yaml";
import { CatalogError, loadCatalog } from "../src/lib/catalog.ts";
import { LEAK_MARKERS, scanText } from "../src/lib/leak-markers.ts";
import { extract, splitSummary } from "./extract-lab-metadata.mts";
import { scanFiles, validate } from "./validate-catalog.mts";
import { PROTOCOL_IDS, SKILL_IDS } from "../src/lib/tags.ts";

const LAB = {
  schema: "labpack-site.lab.v1",
  id: "fixture-lab",
  title: "A fixture lab",
  summary: "Add a static route so the LAN host reaches the Remote network.",
  prerequisites: null,
  labType: "build",
  level: "associate",
  certifications: ["JNCIA-Junos"],
  topics: ["Static routes"],
  protocols: ["static"],
  skills: [],
  estimatedMinutes: 30,
  stages: [{ id: "stage-1", title: "One route", goal: "Add 198.51.100.0/24 via 192.0.2.254 and show route lists it." }],
  devices: [
    { id: "lab-router-main", label: "Lab router", context: "main" },
    { id: "provider", label: "Provider", context: "logical-system" },
  ],
  topology: {
    nodes: [
      { id: "lab-router-main", label: "Lab router", shape: "router", tier: 0, order: 0, locals: [{ interface: "lo0", address: "203.0.113.1/32" }] },
      { id: "provider", label: "Provider", shape: "router", tier: 1, order: 0, locals: [] },
    ],
    links: [
      {
        a: { node: "lab-router-main", interface: "ge-0/0/1", address: "192.0.2.253/30" },
        b: { node: "provider", interface: "ge-0/0/3", address: "192.0.2.254/30" },
        subnet: "192.0.2.252/30",
      },
    ],
  },
  size: { devices: 2, band: "S" },
  requirements: { routers: 1, image: { vendor: "Juniper", product: "vJunos-router", version: "26.2R1.7" }, minimumFreeMemoryGb: 6, minimumCores: 4 },
  qualification: { status: "passed", date: "2026-11-18" },
};

// Every tag the rules know, as catalog.yaml must list them.
const named = (ids: string[]) => ids.map((id) => ({ id, name: `Tag ${id}` }));
const PROTOCOLS = named(PROTOCOL_IDS);
const SKILLS = named(SKILL_IDS);

function catalog(overrides: Record<string, unknown> = {}) {
  return {
    schema: "labpack-site.catalog.v1",
    kind: "release",
    client: {
      name: "LabPack",
      channel: "beta",
      version: "0.1.0b2",
      build: "abc1234",
      fileName: "LabPack.zip",
      bytes: 1000,
      sha256: "a".repeat(64),
      url: null,
      publisher: "Example Publisher",
      platform: "Windows 11",
      requirements: ["Windows 11"],
    },
    levels: [
      { id: "jncia-junos", name: "JNCIA-Junos", track: "Junos", stage: "associate", status: "in-review", note: "In review." },
      { id: "jncis-sp", name: "JNCIS-SP", track: "SP", stage: "specialist", status: "planned", note: "Planned." },
    ],
    access: [
      { id: "open", name: "Free, no account", short: "No account", note: "No sign-up.", delivered: true },
      { id: "free-account", name: "Free account", short: "Free account", note: "Free with an account.", delivered: false },
      { id: "course", name: "With the course", short: "With the course", note: "With the course.", delivered: false, onSale: false },
      { id: "subscription", name: "LabPack subscription", short: "Subscription", note: "Subscription.", delivered: false, onSale: false },
    ],
    accessRule: {
      course: { associate: "open", specialist: "open", professional: "course", expert: "course" },
      library: { associate: "free-account", specialist: "subscription", professional: "subscription", expert: "subscription" },
    },
    collections: [{ id: "lib", title: "Course", short: "Course", summary: "Course labs.", level: "jncia-junos", kind: "course", unlistedInReview: 0 }],
    protocols: PROTOCOLS,
    skills: SKILLS,
    labs: [{ id: "fixture-lab", collection: "lib", status: "in-review" }],
    ...overrides,
  };
}

function makeDir(cat: unknown, labs: Record<string, unknown> = { "fixture-lab": LAB }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "catalog-test-"));
  fs.mkdirSync(path.join(dir, "labs"));
  fs.writeFileSync(path.join(dir, "catalog.yaml"), YAML.stringify(cat));
  for (const [id, meta] of Object.entries(labs)) fs.writeFileSync(path.join(dir, "labs", `${id}.json`), JSON.stringify(meta));
  return dir;
}

function problems(cat: unknown, labs?: Record<string, unknown>, env: { production?: boolean } = { production: false }) {
  try {
    loadCatalog(makeDir(cat, labs), env);
    return [];
  } catch (e) {
    if (e instanceof CatalogError) return e.problems;
    throw e;
  }
}

function expectProblem(found: string[], fragment: string) {
  assert.ok(found.some((p) => p.includes(fragment)), `expected a problem containing "${fragment}", got:\n${found.join("\n")}`);
}

const RELEASED = {
  id: "fixture-lab",
  collection: "lib",
  status: "released",
  learnerReadOn: "2026-11-21",
  download: { url: "https://example.com/fixture-lab.labpack", fileName: "fixture-lab.labpack", bytes: 20000, sha256: "b".repeat(64) },
};

test("a clean catalog passes", () => {
  assert.deepEqual(problems(catalog()), []);
  assert.deepEqual(problems(catalog({ labs: [RELEASED], levels: [{ id: "jncia-junos", name: "JNCIA-Junos", track: "Junos", stage: "associate", status: "available", note: "Ready." }] })), []);
});

test("the app's entry says its version, in the app's own form", () => {
  const base = catalog();
  const client = base.client as Record<string, unknown>;
  expectProblem(problems({ ...base, client: { ...client, version: undefined } }), "version is required");
  expectProblem(problems({ ...base, client: { ...client, version: "beta 2" } }), "version must be the app's own version");
  assert.deepEqual(problems({ ...base, client: { ...client, version: "1.0rc1" } }), []);
});

test("schema: a missing field fails", () => {
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, title: undefined } }), "title is required");
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, schema: "labpack-site.lab.v0" } }), "schema must be labpack-site.lab.v1");
  expectProblem(problems({ ...catalog(), schema: "other" }), "schema must be labpack-site.catalog.v1");
});

test("honesty: a released lab needs its learner read and a real download", () => {
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, learnerReadOn: null }] })), "learnerReadOn must be the YYYY-MM-DD date of its learner read");
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, download: null }] })), "needs a download");
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, download: { ...RELEASED.download, url: "http://example.com/x.labpack" } }] })), "url must start with https://");
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, download: { ...RELEASED.download, sha256: "xyz" } }] })), "sha256 must be 64");
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, download: { ...RELEASED.download, fileName: "x.zip" } }] })), "fileName must end with .labpack");
});

test("honesty: a released lab cannot need a newer app than the site offers", () => {
  // The fixture's app is 0.1.0b2.
  assert.deepEqual(problems(catalog({ labs: [{ ...RELEASED, needsApp: "0.1.0b2" }] })), []);
  assert.deepEqual(problems(catalog({ labs: [{ ...RELEASED, needsApp: "0.1.0a9" }] })), []);
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, needsApp: "0.1.0b3" }] })), "needs version 0.1.0b3 of the app, and the site offers 0.1.0b2");
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, needsApp: "0.1.0b10" }] })), "needs version 0.1.0b10");
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, needsApp: "0.1.0" }] })), "needs version 0.1.0 of the app");
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, needsApp: "the next one" }] })), "needsApp must be a version of the app");
});

test("honesty: an in-review lab has no download", () => {
  expectProblem(problems(catalog({ labs: [{ ...RELEASED, status: "in-review" }] })), "must not have a download yet");
});

test("honesty: only qualified labs are listed", () => {
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, qualification: { status: "failed", date: "2026-11-18" } } }), "only qualified labs");
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, qualification: { status: "passed", date: "2026-13-40" } } }), "real YYYY-MM-DD date");
});

test("honesty: levels claim no more than the catalog holds", () => {
  const available = [{ id: "jncia-junos", name: "JNCIA-Junos", track: "Junos", stage: "associate", status: "available", note: "x" }];
  expectProblem(problems(catalog({ levels: available })), "marked available but has no released lab");
  const planned = [{ id: "jncia-junos", name: "JNCIA-Junos", track: "Junos", stage: "associate", status: "planned", note: "x" }];
  expectProblem(problems(catalog({ levels: planned })), "marked planned but lists labs");
});

test("access follows the rule: kind and stage decide the tier", () => {
  const cat = catalog({
    levels: [
      { id: "jncia-junos", name: "JNCIA-Junos", track: "Junos", stage: "associate", status: "in-review", note: "x" },
      { id: "jncip-sp", name: "JNCIP-SP", track: "SP", stage: "professional", status: "later", note: "x" },
    ],
    collections: [
      { id: "lib", title: "Course", short: "Course", summary: "x", level: "jncia-junos", kind: "course", unlistedInReview: 0 },
      { id: "a-lib", title: "Library", short: "Library", summary: "x", level: "jncia-junos", kind: "library", unlistedInReview: 1 },
      { id: "p-course", title: "Course", short: "Course", summary: "x", level: "jncip-sp", kind: "course", unlistedInReview: 0 },
      { id: "p-lib", title: "Library", short: "Library", summary: "x", level: "jncip-sp", kind: "library", unlistedInReview: 0 },
    ],
  });
  const loaded = loadCatalog(makeDir(cat), { production: false });
  const tierOf = Object.fromEntries(loaded.collections.map((k) => [k.id, k.access.id]));
  assert.deepEqual(tierOf, { lib: "open", "a-lib": "free-account", "p-course": "course", "p-lib": "subscription" });
});

test("a collection in beta needs no account while it lasts, whatever the rule says, and beta is a true or false", () => {
  // Owner, 2026-12-04: "I don't want troubleshooting labs to be no account forever ... make beta labs no account".
  const levels = [
    { id: "jncia-junos", name: "JNCIA-Junos", track: "Junos", stage: "associate", status: "in-review", note: "x" },
    { id: "jncip-sp", name: "JNCIP-SP", track: "SP", stage: "professional", status: "later", note: "x" },
  ];
  const collections = [
    { id: "a-beta", title: "T", short: "T", summary: "x", level: "jncia-junos", kind: "library", beta: true, unlistedInReview: 0 },
    { id: "lib", title: "Course", short: "Course", summary: "x", level: "jncia-junos", kind: "course", unlistedInReview: 0 },
    { id: "p-beta", title: "T", short: "T", summary: "x", level: "jncip-sp", kind: "library", beta: true, unlistedInReview: 0 },
    { id: "a-lib", title: "L", short: "L", summary: "x", level: "jncia-junos", kind: "library", beta: false, unlistedInReview: 0 },
  ];
  const loaded = loadCatalog(makeDir(catalog({ levels, collections })), { production: false });
  const tierOf = Object.fromEntries(loaded.collections.map((k) => [k.id, [k.access.id, k.beta]]));
  assert.deepEqual(tierOf, { "a-beta": ["open", true], lib: ["open", false], "p-beta": ["open", true], "a-lib": ["free-account", false] });
  const vague = [{ ...collections[0], beta: "yes" }];
  expectProblem(problems(catalog({ levels, collections: vague })), "beta must be true or false");
});

test("a lab in a tier the site cannot deliver yet cannot be released", () => {
  const library = [{ id: "lib", title: "Library", short: "Library", summary: "x", level: "jncia-junos", kind: "library", unlistedInReview: 0 }];
  const available = [{ id: "jncia-junos", name: "JNCIA-Junos", track: "Junos", stage: "associate", status: "available", note: "x" }];
  expectProblem(problems(catalog({ collections: library, levels: available, labs: [RELEASED] })), 'needs "Free account", which the site cannot deliver yet');
  assert.deepEqual(problems(catalog({ collections: library })), []);
});

test("a free-account lab is downloaded only from the account service, and an open lab never from it", () => {
  const library = [{ id: "lib", title: "Library", short: "Library", summary: "x", level: "jncia-junos", kind: "library", unlistedInReview: 0 }];
  const available = [{ id: "jncia-junos", name: "JNCIA-Junos", track: "Junos", stage: "associate", status: "available", note: "x" }];
  const base = catalog({ collections: library, levels: available });
  const delivered = (base.access as { id: string }[]).map((a) => (a.id === "free-account" ? { ...a, delivered: true } : a));
  const gated = { ...RELEASED, download: { ...RELEASED.download, url: "https://accounts.fullmeshlabs.com/download/fixture-lab" } };
  assert.deepEqual(problems({ ...base, access: delivered, labs: [gated] }), []);
  expectProblem(problems({ ...base, access: delivered, labs: [RELEASED] }), "needs a free account, so its url must be https://accounts.fullmeshlabs.com/download/fixture-lab");
  const otherLab = { ...gated, download: { ...gated.download, url: "https://accounts.fullmeshlabs.com/download/another-lab" } };
  expectProblem(problems({ ...base, access: delivered, labs: [otherLab] }), "its url must be https://accounts.fullmeshlabs.com/download/fixture-lab");
  const openLevels = [{ id: "jncia-junos", name: "JNCIA-Junos", track: "Junos", stage: "associate", status: "available", note: "x" }];
  expectProblem(problems(catalog({ levels: openLevels, labs: [gated] })), "needs no account, so it must not be served by the account service");
});

test("access is never set by hand, and the rule names only known tiers", () => {
  const handSet = [{ id: "lib", title: "C", short: "C", summary: "x", level: "jncia-junos", kind: "course", access: "open", unlistedInReview: 0 }];
  expectProblem(problems(catalog({ collections: handSet })), "access is not set by hand");
  const badRule = {
    course: { associate: "open", specialist: "open", professional: "course", expert: "vip" },
    library: { associate: "free-account", specialist: "subscription", professional: "subscription", expert: "subscription" },
  };
  expectProblem(problems(catalog({ accessRule: badRule })), "vip is not in access");
});

test("a development catalog never builds for production", () => {
  expectProblem(problems(catalog({ kind: "development" }), undefined, { production: true }), "development catalog can never be built for production");
  assert.deepEqual(problems(catalog({ kind: "development" }), undefined, { production: false }), []);
});

test("protocols and skills are what the rules give, never set by hand", () => {
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, protocols: ["static", "bgp"] } }), "protocols must be what the rules give for its title and topics: [static], not [static, bgp]");
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, protocols: [] } }), "protocols must be what the rules give");
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, skills: ["policy"] } }), "skills must be what the rules give for its title and topics: [], not [policy]");
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, skills: undefined } }), "skills must be a list");
  // A topic edited without re-extracting leaves stale tags behind.
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, topics: ["Static routes", "BGP path selection", "Import policy"] } }), "[bgp, static], not [static]");
  // The one list there was before is not a field any more.
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, topicGroups: ["static"] } }), "topicGroups is not a field of a lab's public metadata");
});

test("a lab that no protocol or skill finds is refused", () => {
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, topics: ["Ping"], protocols: [] } }), "has neither a protocol nor a skill");
  assert.deepEqual(problems(catalog(), { "fixture-lab": { ...LAB, topics: ["Rollback"], protocols: [], skills: ["commit"] } }), []);
});

test("catalog.yaml names every rule's protocol and skill, and none without a rule", () => {
  expectProblem(problems(catalog({ protocols: PROTOCOLS.filter((t) => t.id !== "isis") })), "protocols: isis has a rule (src/lib/tags.ts) but no entry");
  expectProblem(problems(catalog({ protocols: [...PROTOCOLS, { id: "rip", name: "RIP" }] })), "protocols: rip has no rule in src/lib/tags.ts");
  expectProblem(problems(catalog({ skills: SKILLS.filter((t) => t.id !== "ha") })), "skills: ha has a rule (src/lib/tags.ts) but no entry");
  // In the wrong list, it is missing from one and has no rule in the other.
  expectProblem(problems(catalog({ skills: [...SKILLS, { id: "bgp", name: "BGP" }] })), "skills: bgp has no rule in src/lib/tags.ts");
});

test("size is the drawing's routers, never set by hand", () => {
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, size: { devices: 2, band: "L" } } }), "must be what its drawing gives: 2 routers, band S");
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, size: { devices: 5, band: "M" } } }), "must be what its drawing gives: 2 routers, band S");
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, size: { devices: 2, band: "XL" } } }), "band must be one of S, M, L");
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, size: undefined } }), "size: must be a mapping");
  // A host in the drawing is not counted.
  const withHost = {
    ...LAB,
    topology: { ...LAB.topology, nodes: [...LAB.topology.nodes, { id: "lan-host", label: "LAN host", shape: "host", tier: 2, order: 0, locals: [] }] },
  };
  assert.deepEqual(problems(catalog(), { "fixture-lab": withHost }), []);
});

test("a lab file nobody lists is refused", () => {
  expectProblem(problems(catalog(), { "fixture-lab": LAB, stray: { ...LAB, id: "stray" } }), "labs/stray.json: is not listed");
});

test("every leak marker fires on a planted sample", () => {
  const planted: Record<string, string> = {
    "home-path": "see /Users/someone/notes",
    "workspace-path": "copied from control-corpus/run",
    "ssh-key": "key at ~/.ssh/id_ed25519",
    token: "token ghp_abcdefghijklmnopqrstuvwxyz0123",
    credential: "password: hunter2",
    "image-digest": "image sha256:0123456789abcdef0123",
    "host-address": "lab host at 192.168.1.20",
    "host-name": "ssh to labhost.ts.net",
    "personal-email": "mail someone@gmail.com",
    "authoring-internal": "receiptId: abc",
    "device-output": "inet.0: 12 destinations, 12 routes",
  };
  for (const marker of LEAK_MARKERS) {
    const sample = planted[marker.id];
    assert.ok(sample, `no planted sample for ${marker.id}`);
    assert.ok(scanText(sample).some((f) => f.marker === marker.id), `${marker.id} did not fire on: ${sample}`);
  }
});

test("lab text with documentation addresses and commands is not a leak", () => {
  assert.deepEqual(scanText(JSON.stringify(LAB, null, 2)), []);
  assert.deepEqual(scanText("Run show route 10.10.1.0/24 and ping 198.51.100.1 from the LAN host. sha256 of the file: " + "c".repeat(64)), []);
});

test("the scan reads every built-from file and skips only the exempt ones", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "scan-test-"));
  fs.mkdirSync(path.join(root, "src/lib"), { recursive: true });
  fs.mkdirSync(path.join(root, "public"), { recursive: true });
  fs.writeFileSync(path.join(root, "public/note.txt"), "host 172.20.20.5\n");
  fs.writeFileSync(path.join(root, "src/lib/leak-markers.ts"), "pattern /Users/x\n");
  const hits = scanFiles(root, ["src", "public"]);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].file, "public/note.txt");
  assert.equal(hits[0].finding.marker, "host-address");
});

test("validate() fails a catalog that leaks, even when its schema is fine", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "validate-test-"));
  const dir = path.join(root, "content/catalog");
  fs.mkdirSync(path.join(dir, "labs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "catalog.yaml"), YAML.stringify(catalog()));
  fs.writeFileSync(path.join(dir, "labs/fixture-lab.json"), JSON.stringify({ ...LAB, summary: "Copied from /home/someone/lab." }));
  const { problems: found } = validate(root, dir, { production: false });
  expectProblem(found, "home-folder path");
});

/* --- the extractor ------------------------------------------------------ */

const PACKET = {
  schemaVersion: 0,
  id: "fixture-packet",
  title: "Fixture packet",
  summary: "Before you start, you should already know: static routes and ping. Task: add one route.",
  labType: "build",
  level: "associate",
  certifications: ["JNCIA-Junos"],
  topics: ["Static routes"],
  estimatedMinutes: 30,
  nodes: [{ id: "lab-router", kind: "juniper_vjunosrouter", role: "One router" }],
  requirements: { images: [{ kind: "juniper_vjunosrouter", version: "26.2R1.7", obtainFrom: "lab host words" }], minimumFreeMemoryGb: 6, minimumCores: 4 },
  stages: [{ id: "stage-1", title: "One route", goal: "Add the route.", doneWhen: ["show route lists it"] }],
  qualification: [
    {
      contractVersion: "labsmith.learner-labpack-qualification.v0",
      labId: "fixture-packet",
      status: "passed",
      date: "2026-11-18",
      toolVersions: { "imageDigest:lab-router": "sha256:0123456789abcdef0123456789abcdef" },
      cleanup: { topologyName: "internal-run-name" },
    },
  ],
  terminalTargets: {
    contractVersion: "labpack.terminal-targets.v1",
    targets: [
      { id: "lab-router-main", label: "Lab router", node: "lab-router", context: { kind: "main" } },
      { id: "provider", label: "Provider (logical system, do not change)", node: "lab-router", context: { kind: "logical-system", name: "provider" } },
    ],
  },
  displayTopology: {
    contractVersion: "labpack.display-topology.v1",
    nodes: [
      { id: "lab-router-main", role: "Lab router", locals: [], tier: 1 },
      { id: "provider", role: "Provider (logical system inside the Lab router)", locals: [], tier: 2 },
    ],
    links: [{ a: { node: "lab-router-main", interface: "ge-0/0/1", address: "192.0.2.253/30" }, b: { node: "provider", interface: "ge-0/0/3", address: "192.0.2.254/30" }, subnet: "192.0.2.252/30" }],
  },
};

function packetDir(lab: unknown) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "packet-test-"));
  fs.writeFileSync(path.join(dir, "lab.yaml"), YAML.stringify(lab));
  return dir;
}

test("the extractor copies only the allow-list", () => {
  const meta = extract(packetDir(PACKET));
  const text = JSON.stringify(meta);
  for (const absent of ["sha256:", "internal-run-name", "doneWhen", "obtainFrom", "lab host words", "do not change"]) {
    assert.ok(!text.includes(absent), `extracted metadata carries ${absent}`);
  }
  assert.equal(meta.devices[1].label, "Provider");
  assert.equal(meta.prerequisites, "Static routes and ping.");
  assert.equal(meta.summary, "Add one route.");
  assert.deepEqual(meta.qualification, { status: "passed", date: "2026-11-18" });
  assert.deepEqual(meta.protocols, ["static"]);
  assert.deepEqual(meta.skills, []);
  assert.deepEqual(meta.size, { devices: 2, band: "S" });
});

test("the extractor counts routers, not hosts, for the size", () => {
  const routers = ["r1", "r2", "r3", "r4", "r5"];
  const lab = {
    ...PACKET,
    terminalTargets: {
      ...PACKET.terminalTargets,
      targets: [
        ...routers.map((id, i) => ({ id, label: id.toUpperCase(), node: "lab-router", context: i ? { kind: "logical-system", name: id } : { kind: "main" } })),
        { id: "lan-host", label: "LAN host", node: "lab-router", context: { kind: "logical-system", name: "lan-host" } },
      ],
    },
    displayTopology: {
      ...PACKET.displayTopology,
      nodes: [...routers.map((id) => ({ id, role: "router", locals: [] })), { id: "lan-host", role: "host", locals: [] }],
      links: [],
    },
  };
  assert.deepEqual(extract(packetDir(lab)).size, { devices: 5, band: "M" });
});

test("the extractor refuses unknown contracts and unqualified packets", () => {
  assert.throws(() => extract(packetDir({ ...PACKET, schemaVersion: 1 })), /schemaVersion 1/);
  assert.throws(() => extract(packetDir({ ...PACKET, displayTopology: { ...PACKET.displayTopology, contractVersion: "labpack.display-topology.v2" } })), /displayTopology contract/);
  assert.throws(() => extract(packetDir({ ...PACKET, qualification: [{ ...PACKET.qualification[0], status: "parked" }] })), /is not qualified/);
  assert.throws(() => extract(packetDir({ ...PACKET, summary: "Copied from /Users/someone/x." })), /would leak/);
  const copy = { ...PACKET, id: "course-copy-of-it" };
  assert.throws(() => extract(packetDir(copy)), /qualification is for another lab/);
  assert.equal(extract(packetDir(copy), PACKET.qualification[0].labId).id, "course-copy-of-it");
  assert.throws(() => extract(packetDir(copy), "some-other-lab"), /qualification is for another lab/);
});

test("the extractor refuses a line of the worked answers, and a reveal it does not know", () => {
  const dir = packetDir({ ...PACKET, stages: [{ ...PACKET.stages[0], goal: "Type set routing-options static route 0.0.0.0/0  next-hop 192.0.2.1 and look." }] });
  assert.ok(extract(dir));
  fs.mkdirSync(path.join(dir, "solutions/stage-1"), { recursive: true });
  fs.writeFileSync(path.join(dir, "solutions/stage-1/r1.set"), "# answer\nset routing-options static route 0.0.0.0/0 next-hop 192.0.2.1\n");
  assert.throws(() => extract(dir), /would show a line of the worked answer/);
  assert.throws(() => extract(packetDir({ ...PACKET, stageReveal: "by-date" })), /stageReveal by-date is unknown/);
});

test("the extractor reads no workbook, no answers' text and no hints into the public file", () => {
  const secret = "The words only a learner with the lab may read";
  const dir = packetDir({ ...PACKET, workbook: secret, stages: [{ ...PACKET.stages[0], hints: [{ level: "where", text: secret }], solution: secret, doneWhen: [secret] }] });
  for (const f of ["workbook.md", "solutions.md"]) fs.writeFileSync(path.join(dir, f), secret);
  assert.ok(!JSON.stringify(extract(dir)).includes(secret));
});

test("a field the site does not know is refused in a lab's public file", () => {
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, workbook: "Step 1" } }), "workbook is not a field of a lab's public metadata");
  const stages = [{ ...LAB.stages[0], hints: ["Look at R1"] }];
  expectProblem(problems(catalog(), { "fixture-lab": { ...LAB, stages } }), "stages[0].hints is not a field");
});

test("no part of a packet may lie in a folder the site is built from", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "packet-scan-"));
  for (const f of ["public/a.labpack", "public/x/workbook.md", "public/x/solutions/stage-1/r1.set", "public/x/solutions.md", "public/about-workbooks.md"]) {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), "plain\n");
  }
  assert.deepEqual(
    scanFiles(root, ["public"]).map((h) => h.file).sort(),
    ["public/a.labpack", "public/x/solutions.md", "public/x/solutions/stage-1/r1.set", "public/x/workbook.md"],
  );
});

test("splitSummary moves a prerequisite sentence wherever it sits", () => {
  assert.deepEqual(splitSummary("Do the thing. You should already know: routes and ping."), { summary: "Do the thing.", prerequisites: "Routes and ping." });
  assert.deepEqual(splitSummary("Plain summary."), { summary: "Plain summary.", prerequisites: null });
});
