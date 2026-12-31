/*
 * The catalog: what the site lists, read from files at build time.
 *
 * A catalog directory holds `catalog.yaml` (the release manifest: the client,
 * levels, collections and the labs to list) and `labs/<id>.json` (each listed
 * lab's public-safe metadata, written by scripts/extract-lab-metadata.mts from
 * a qualified packet). Every rule a catalog must keep lives here. The site and
 * the validator both call loadCatalog(), so a malformed catalog fails the
 * build: the build is the publish gate.
 *
 * This file is imported by Next and run directly by Node (type stripping), so
 * it imports only Node built-ins, `yaml` and our own small modules.
 */
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { isFreer, isKnownTier, isPaid, needsAccount } from "./access.ts";
import { PROTOCOL_IDS, protocolsFor, SKILL_IDS, sizeBand, sizeFor, skillsFor, type LabSize } from "./tags.ts";

export const CATALOG_SCHEMA = "labpack-site.catalog.v1";
export const LAB_SCHEMA = "labpack-site.lab.v1";

export type ReleaseStatus = "in-review" | "released";
export type LevelStatus = "available" | "in-review" | "planned" | "later";

export type Download = {
  url: string;
  fileName: string;
  bytes: number;
  sha256: string;
};

export type ClientRelease = {
  name: string;
  channel: "beta";
  /** The version the app says for itself (Settings, Updates), such as 0.1.0b2. */
  version: string;
  build: string;
  fileName: string;
  bytes: number;
  sha256: string;
  url: string | null;
  publisher: string;
  platform: string;
  requirements: string[];
};

export const STAGES = ["associate", "specialist", "professional", "expert"] as const;
export type Stage = (typeof STAGES)[number];
export const COLLECTION_KINDS = ["course", "library"] as const;
export type CollectionKind = (typeof COLLECTION_KINDS)[number];

export type Level = {
  id: string;
  name: string;
  track: string;
  stage: Stage;
  status: LevelStatus;
  note: string;
};

/** What a learner needs to download a lab: no account, a free account, the course (or the subscription, which opens every lab), or the subscription. */
export type AccessTier = {
  id: string;
  name: string;
  short: string;
  note: string;
  /** True only when the site can hand out a download in this tier today. */
  delivered: boolean;
  /** Whether a visitor can get it today. A free tier always can be had; a paid one says so in the catalog. */
  onSale: boolean;
  /** Where a paid tier is got, once it is on sale. */
  saleUrl: string | null;
};

/** One lab's own tier in place of the rule's, always a freer one, with the reason and the day it began. */
export type AccessException = { access: string; why: string; since: string };

export type Collection = {
  id: string;
  title: string;
  short: string;
  summary: string;
  level: string;
  kind: CollectionKind;
  /**
   * Follows from the access rule: the collection's kind and its level's stage, or `open` while in beta. A lab can
   * have a freer one by exception, so pages ask the lab (CatalogLab.access), never its collection.
   */
  access: AccessTier;
  /**
   * In beta: its labs need no account until the beta ends, whatever the rule says (owner, 2026-12-04). Never
   * shown as a category; the labs stay in their own collection and topic. Ending a beta means dropping the flag
   * and sealing the labs again in the tier the rule gives.
   */
  beta: boolean;
  unlistedInReview: number;
};

/** A protocol or a skill, as its filter and the labs name it. */
export type Tag = { id: string; name: string };

export type TopologyEnd = { node: string; interface: string; address: string };
export type TopologyNode = {
  id: string;
  label: string;
  shape: "router" | "host";
  tier: number;
  order: number;
  locals: { interface: string; address: string }[];
};
export type TopologyLink = { a: TopologyEnd; b: TopologyEnd; subnet: string };

export type LabStage = { id: string; title: string; goal: string };

export type LabMeta = {
  schema: typeof LAB_SCHEMA;
  id: string;
  title: string;
  summary: string;
  prerequisites: string | null;
  labType: string;
  level: string;
  certifications: string[];
  topics: string[];
  /** What runs on the routers, and what the learner practices: tag ids, written by the extractor, checked here. */
  protocols: string[];
  skills: string[];
  estimatedMinutes: number;
  stages: LabStage[];
  devices: { id: string; label: string; context: "main" | "logical-system" }[];
  topology: { nodes: TopologyNode[]; links: TopologyLink[] };
  /** Routers and switches in the drawing, and their band: written by the extractor, checked here. */
  size: LabSize;
  requirements: {
    routers: number;
    image: { vendor: string; product: string; version: string };
    minimumFreeMemoryGb: number;
    minimumCores: number;
  };
  qualification: { status: "passed"; date: string };
};

export type CatalogLab = LabMeta & {
  collection: Collection;
  /** What this lab needs: its collection's tier, or the freer one its exception names. */
  access: AccessTier;
  exception: AccessException | null;
  release: {
    status: ReleaseStatus;
    learnerReadOn: string | null;
    download: Download | null;
    /** The earliest version of the app that can start this lab, when not every version can. */
    needsApp: string | null;
  };
};

export type Catalog = {
  kind: "release" | "development";
  dir: string;
  client: ClientRelease;
  levels: Level[];
  collections: Collection[];
  access: AccessTier[];
  accessRule: Record<CollectionKind, Record<Stage, string>>;
  protocols: Tag[];
  skills: Tag[];
  labs: CatalogLab[];
};

export class CatalogError extends Error {
  problems: string[];
  constructor(problems: string[]) {
    super(`The catalog has ${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
    this.problems = problems;
  }
}

/* --- small checkers that record a problem instead of throwing ----------- */

type Obj = Record<string, unknown>;

class Checker {
  problems: string[] = [];
  add(where: string, what: string) {
    this.problems.push(`${where}: ${what}`);
  }
  obj(v: unknown, where: string): Obj {
    if (v && typeof v === "object" && !Array.isArray(v)) return v as Obj;
    this.add(where, "must be a mapping");
    return {};
  }
  str(o: Obj, key: string, where: string, opts: { optional?: boolean; max?: number } = {}): string {
    const v = o[key];
    if (v === undefined || v === null) {
      if (!opts.optional) this.add(where, `${key} is required`);
      return "";
    }
    if (typeof v !== "string" || v.trim() === "") {
      this.add(where, `${key} must be a non-empty string`);
      return "";
    }
    if (opts.max && v.length > opts.max) this.add(where, `${key} is longer than ${opts.max} characters`);
    return v;
  }
  num(o: Obj, key: string, where: string, opts: { min?: number; int?: boolean } = {}): number {
    const v = o[key];
    if (typeof v !== "number" || Number.isNaN(v)) {
      this.add(where, `${key} must be a number`);
      return 0;
    }
    if (opts.int && !Number.isInteger(v)) this.add(where, `${key} must be a whole number`);
    if (opts.min !== undefined && v < opts.min) this.add(where, `${key} must be at least ${opts.min}`);
    return v;
  }
  arr(o: Obj, key: string, where: string, opts: { min?: number } = {}): unknown[] {
    const v = o[key];
    if (!Array.isArray(v)) {
      this.add(where, `${key} must be a list`);
      return [];
    }
    if (opts.min !== undefined && v.length < opts.min) this.add(where, `${key} needs at least ${opts.min} item(s)`);
    return v;
  }
  strs(o: Obj, key: string, where: string, opts: { min?: number } = {}): string[] {
    return this.arr(o, key, where, opts).map((v, i) => {
      if (typeof v !== "string" || v.trim() === "") {
        this.add(where, `${key}[${i}] must be a non-empty string`);
        return "";
      }
      return v;
    });
  }
  oneOf<T extends string>(o: Obj, key: string, allowed: readonly T[], where: string): T {
    const v = o[key];
    if (typeof v !== "string" || !allowed.includes(v as T)) {
      this.add(where, `${key} must be one of ${allowed.join(", ")}`);
      return allowed[0];
    }
    return v as T;
  }
}

const ID = /^[a-z0-9][a-z0-9-]{1,80}$/;
const SHA256 = /^[0-9a-f]{64}$/;
// The app's own version grammar: 0.1, 0.1.0, 0.1.0b2, 1.0rc1.
const APP_VERSION = /^\d+\.\d+(\.\d+)?((a|b|rc)\d+)?$/;

/** Whether app version `a` comes before `b`, in the app's own order: 0.1.0b2 < 0.1.0b10 < 0.1.0rc1 < 0.1.0 < 0.1.1. */
export function appVersionBefore(a: string, b: string): boolean {
  const parts = (v: string) => {
    const m = /^(\d+)\.(\d+)(?:\.(\d+))?(?:(a|b|rc)(\d+))?$/.exec(v);
    if (!m) return null;
    const stage = m[4] === undefined ? 3 : ["a", "b", "rc"].indexOf(m[4]);
    return [Number(m[1]), Number(m[2]), Number(m[3] ?? 0), stage, Number(m[5] ?? 0)];
  };
  const x = parts(a);
  const y = parts(b);
  if (!x || !y) return false;
  for (let i = 0; i < x.length; i += 1) if (x[i] !== y[i]) return x[i] < y[i];
  return false;
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

/**
 * Where every lab that is not open is downloaded: the account service, which asks a visitor to sign in
 * first and hands the file to an account that may have it (the app repository's docs/ACCESS.md). An open
 * lab is never served from there, and any other lab is never served from anywhere else.
 */
export const ACCOUNTS = "https://accounts.fullmeshlabs.com";
export const ACCOUNT_DOWNLOADS = `${ACCOUNTS}/download`;

function checkDownload(c: Checker, v: unknown, where: string, extension: string): Download {
  const o = c.obj(v, where);
  const url = c.str(o, "url", where);
  if (url && !url.startsWith("https://")) c.add(where, "url must start with https://");
  const fileName = c.str(o, "fileName", where);
  if (fileName && !fileName.endsWith(extension)) c.add(where, `fileName must end with ${extension}`);
  const bytes = c.num(o, "bytes", where, { min: 1, int: true });
  const sha256 = c.str(o, "sha256", where);
  if (sha256 && !SHA256.test(sha256)) c.add(where, "sha256 must be 64 lower-case hex digits");
  return { url, fileName, bytes, sha256 };
}

/* --- lab metadata ------------------------------------------------------- */

/** The fields of `raw` that the checker did not take over into `kept`, by their place. */
function extraKeys(raw: unknown, kept: unknown, at = ""): string[] {
  if (Array.isArray(raw)) return raw.flatMap((v, i) => extraKeys(v, Array.isArray(kept) ? kept[i] : undefined, `${at}[${i}]`));
  if (!raw || typeof raw !== "object") return [];
  const known = (kept && typeof kept === "object" ? kept : {}) as Obj;
  return Object.entries(raw).flatMap(([key, v]) => {
    const place = at ? `${at}.${key}` : key;
    return Object.hasOwn(known, key) ? extraKeys(v, known[key], place) : [place];
  });
}

export function checkLabMeta(c: Checker, raw: unknown, where: string): LabMeta {
  const o = c.obj(raw, where);
  if (o.schema !== LAB_SCHEMA) c.add(where, `schema must be ${LAB_SCHEMA} (found ${String(o.schema)})`);
  const id = c.str(o, "id", where);
  if (id && !ID.test(id)) c.add(where, "id must be lower-case letters, digits and hyphens");
  const stages = c.arr(o, "stages", where, { min: 1 }).map((s, i) => {
    const so = c.obj(s, `${where} stages[${i}]`);
    return {
      id: c.str(so, "id", `${where} stages[${i}]`),
      title: c.str(so, "title", `${where} stages[${i}]`, { max: 120 }),
      goal: c.str(so, "goal", `${where} stages[${i}]`, { max: 600 }),
    };
  });
  const devices = c.arr(o, "devices", where, { min: 1 }).map((d, i) => {
    const w = `${where} devices[${i}]`;
    const dobj = c.obj(d, w);
    return {
      id: c.str(dobj, "id", w),
      label: c.str(dobj, "label", w),
      context: c.oneOf(dobj, "context", ["main", "logical-system"] as const, w),
    };
  });
  const topo = c.obj(o.topology, `${where} topology`);
  const nodes = c.arr(topo, "nodes", `${where} topology`, { min: 1 }).map((n, i) => {
    const w = `${where} topology.nodes[${i}]`;
    const no = c.obj(n, w);
    return {
      id: c.str(no, "id", w),
      label: c.str(no, "label", w),
      shape: c.oneOf(no, "shape", ["router", "host"] as const, w),
      tier: c.num(no, "tier", w, { int: true }),
      order: c.num(no, "order", w, { int: true }),
      locals: c.arr(no, "locals", w).map((l, j) => {
        const lo = c.obj(l, `${w} locals[${j}]`);
        return { interface: c.str(lo, "interface", `${w} locals[${j}]`), address: c.str(lo, "address", `${w} locals[${j}]`) };
      }),
    };
  });
  const nodeIds = new Set(nodes.map((n) => n.id));
  const end = (v: unknown, w: string): TopologyEnd => {
    const eo = c.obj(v, w);
    // Some drawings leave an end's address out (an unnumbered or not-yet-addressed port).
    const e = { node: c.str(eo, "node", w), interface: c.str(eo, "interface", w), address: typeof eo.address === "string" ? eo.address : "" };
    if (e.node && !nodeIds.has(e.node)) c.add(w, `node ${e.node} is not in topology.nodes`);
    return e;
  };
  const links = c.arr(topo, "links", `${where} topology`).map((l, i) => {
    const w = `${where} topology.links[${i}]`;
    const lo = c.obj(l, w);
    return { a: end(lo.a, `${w}.a`), b: end(lo.b, `${w}.b`), subnet: typeof lo.subnet === "string" ? lo.subnet : "" };
  });
  // Tags are computed, never set by hand: a file that disagrees with the rules is stale or hand-edited.
  const title = c.str(o, "title", where, { max: 90 });
  const topics = c.strs(o, "topics", where, { min: 1 });
  const computed = (key: "protocols" | "skills", want: string[]) => {
    const have = c.strs(o, key, where);
    if (have.join(",") !== want.join(",")) {
      c.add(where, `${key} must be what the rules give for its title and topics: [${want.join(", ")}], not [${have.join(", ")}] (re-run the extractor)`);
    }
    return have;
  };
  const protocols = computed("protocols", protocolsFor(title, topics));
  const skills = computed("skills", skillsFor(title, topics));
  // No filter would find it: the rules miss a word, or lack a tag.
  if (!protocols.length && !skills.length) c.add(where, "has neither a protocol nor a skill: its topics need a rule in src/lib/tags.ts");
  const sizeRaw = c.obj(o.size, `${where} size`);
  const size: LabSize = {
    devices: c.num(sizeRaw, "devices", `${where} size`, { min: 1, int: true }),
    band: c.oneOf(sizeRaw, "band", ["S", "M", "L"] as const, `${where} size`),
  };
  const wantSize = sizeFor(nodes);
  if (size.devices !== wantSize.devices || size.band !== sizeBand(size.devices)) {
    c.add(`${where} size`, `must be what its drawing gives: ${wantSize.devices} routers, band ${wantSize.band} (re-run the extractor)`);
  }
  const req = c.obj(o.requirements, `${where} requirements`);
  const image = c.obj(req.image, `${where} requirements.image`);
  const qual = c.obj(o.qualification, `${where} qualification`);
  if (qual.status !== "passed") c.add(`${where} qualification`, "status must be passed: only qualified labs can be listed");
  if (!isIsoDate(qual.date)) c.add(`${where} qualification`, "date must be a real YYYY-MM-DD date");
  return {
    schema: LAB_SCHEMA,
    id,
    title,
    summary: c.str(o, "summary", where, { max: 600 }),
    prerequisites: o.prerequisites === null || o.prerequisites === undefined ? null : c.str(o, "prerequisites", where, { max: 400 }),
    labType: c.str(o, "labType", where),
    level: c.str(o, "level", where),
    certifications: c.strs(o, "certifications", where, { min: 1 }),
    topics,
    protocols,
    skills,
    estimatedMinutes: c.num(o, "estimatedMinutes", where, { min: 5, int: true }),
    stages,
    devices,
    topology: { nodes, links },
    size,
    requirements: {
      routers: c.num(req, "routers", `${where} requirements`, { min: 1, int: true }),
      image: {
        vendor: c.str(image, "vendor", `${where} requirements.image`),
        product: c.str(image, "product", `${where} requirements.image`),
        version: c.str(image, "version", `${where} requirements.image`),
      },
      minimumFreeMemoryGb: c.num(req, "minimumFreeMemoryGb", `${where} requirements`, { min: 1 }),
      minimumCores: c.num(req, "minimumCores", `${where} requirements`, { min: 1, int: true }),
    },
    qualification: { status: "passed", date: typeof qual.date === "string" ? qual.date : "" },
  };
}

/* --- the whole catalog -------------------------------------------------- */

export function resolveCatalogDir(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.CATALOG_DIR || "content/catalog");
}

export function loadCatalog(dir: string = resolveCatalogDir(), env: { production?: boolean } = {}): Catalog {
  const c = new Checker();
  const manifestPath = path.join(dir, "catalog.yaml");
  if (!fs.existsSync(manifestPath)) throw new CatalogError([`${manifestPath}: not found`]);
  let raw: unknown;
  try {
    raw = YAML.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (e) {
    throw new CatalogError([`catalog.yaml: not valid YAML (${(e as Error).message})`]);
  }
  const m = c.obj(raw, "catalog.yaml");
  if (m.schema !== CATALOG_SCHEMA) c.add("catalog.yaml", `schema must be ${CATALOG_SCHEMA} (found ${String(m.schema)})`);
  const kind = c.oneOf(m, "kind", ["release", "development"] as const, "catalog.yaml");
  const production = env.production ?? process.env.SITE_ENV === "production";
  if (production && kind === "development") {
    c.add("catalog.yaml", "a development catalog can never be built for production");
  }

  const co = c.obj(m.client, "client");
  const clientUrl = co.url;
  if (clientUrl !== null && clientUrl !== undefined && (typeof clientUrl !== "string" || !clientUrl.startsWith("https://"))) {
    c.add("client", "url must be null (not hosted yet) or an https:// address");
  }
  const clientSha = c.str(co, "sha256", "client");
  if (clientSha && !SHA256.test(clientSha)) c.add("client", "sha256 must be 64 lower-case hex digits");
  const clientVersion = c.str(co, "version", "client");
  if (clientVersion && !APP_VERSION.test(clientVersion)) c.add("client", "version must be the app's own version, such as 0.1.0b2");
  const client: ClientRelease = {
    name: c.str(co, "name", "client"),
    channel: c.oneOf(co, "channel", ["beta"] as const, "client"),
    version: clientVersion,
    build: c.str(co, "build", "client"),
    fileName: c.str(co, "fileName", "client"),
    bytes: c.num(co, "bytes", "client", { min: 1, int: true }),
    sha256: clientSha,
    url: typeof clientUrl === "string" ? clientUrl : null,
    publisher: c.str(co, "publisher", "client"),
    platform: c.str(co, "platform", "client"),
    requirements: c.strs(co, "requirements", "client", { min: 1 }),
  };

  const levels: Level[] = c.arr(m, "levels", "catalog.yaml", { min: 1 }).map((l, i) => {
    const w = `levels[${i}]`;
    const lo = c.obj(l, w);
    return {
      id: c.str(lo, "id", w),
      name: c.str(lo, "name", w),
      track: c.str(lo, "track", w),
      stage: c.oneOf(lo, "stage", STAGES, w),
      status: c.oneOf(lo, "status", ["available", "in-review", "planned", "later"] as const, w),
      note: c.str(lo, "note", w),
    };
  });
  const levelIds = new Set(levels.map((l) => l.id));
  const levelById = new Map(levels.map((l) => [l.id, l]));

  // Access: the tiers, and the one rule that says which tier each kind of collection at each stage gets.
  const access: AccessTier[] = c.arr(m, "access", "catalog.yaml", { min: 1 }).map((a, i) => {
    const w = `access[${i}]`;
    const ao = c.obj(a, w);
    const id = c.str(ao, "id", w);
    if (id && !isKnownTier(id)) c.add(w, `${id} is not a tier this site knows`);
    if (typeof ao.delivered !== "boolean") c.add(w, "delivered must be true or false");
    // A paid tier says whether it can be got today, and once it can, where. A free tier has nothing to sell.
    const paid = isPaid(id);
    const saleUrl = typeof ao.saleUrl === "string" ? ao.saleUrl : null;
    if (paid) {
      if (typeof ao.onSale !== "boolean") c.add(w, `${id} is a paid tier, so onSale must be true or false`);
      if (ao.saleUrl !== undefined && ao.saleUrl !== null && !saleUrl?.startsWith("https://")) c.add(w, "saleUrl must be an https:// address");
      if (ao.onSale === true && !saleUrl) c.add(w, `${id} is on sale, so it needs a saleUrl where it can be got`);
      if (ao.onSale === true && ao.delivered !== true) c.add(w, `${id} is on sale, but the site cannot deliver its labs yet`);
    } else if (ao.onSale !== undefined || ao.saleUrl !== undefined) {
      c.add(w, `${id} is a free tier, so it has no onSale or saleUrl`);
    }
    return {
      id,
      name: c.str(ao, "name", w),
      short: c.str(ao, "short", w),
      note: c.str(ao, "note", w),
      delivered: ao.delivered === true,
      onSale: paid ? ao.onSale === true : true,
      saleUrl,
    };
  });
  const tierById = new Map(access.map((a) => [a.id, a]));
  const ruleRaw = c.obj(m.accessRule, "accessRule");
  const accessRule = {} as Record<CollectionKind, Record<Stage, string>>;
  for (const kind of COLLECTION_KINDS) {
    const row = c.obj(ruleRaw[kind], `accessRule.${kind}`);
    accessRule[kind] = {} as Record<Stage, string>;
    for (const stage of STAGES) {
      const tier = c.str(row, stage, `accessRule.${kind}`);
      if (tier && !tierById.has(tier)) c.add(`accessRule.${kind}.${stage}`, `${tier} is not in access`);
      accessRule[kind][stage] = tier;
    }
  }

  // The chips and the rules must agree: every rule's tag is named here, and nothing else.
  const tagNames = (key: "protocols" | "skills", ruled: string[]): Tag[] => {
    const tags = c.arr(m, key, "catalog.yaml", { min: 1 }).map((t, i) => {
      const to = c.obj(t, `${key}[${i}]`);
      return { id: c.str(to, "id", `${key}[${i}]`), name: c.str(to, "name", `${key}[${i}]`) };
    });
    const ids = tags.map((t) => t.id);
    for (const id of ruled) if (!ids.includes(id)) c.add(key, `${id} has a rule (src/lib/tags.ts) but no entry`);
    for (const id of ids) if (!ruled.includes(id)) c.add(key, `${id} has no rule in src/lib/tags.ts`);
    return tags;
  };
  const protocols = tagNames("protocols", PROTOCOL_IDS);
  const skills = tagNames("skills", SKILL_IDS);

  const collections: Collection[] = c.arr(m, "collections", "catalog.yaml", { min: 1 }).map((k, i) => {
    const w = `collections[${i}]`;
    const ko = c.obj(k, w);
    if (ko.access !== undefined) c.add(w, "access is not set by hand: it follows from accessRule, the kind and the level");
    const level = c.str(ko, "level", w);
    const kind = c.oneOf(ko, "kind", COLLECTION_KINDS, w);
    if (level && !levelIds.has(level)) c.add(w, `level ${level} is not in levels`);
    const stage = levelById.get(level)?.stage;
    if (ko.beta !== undefined && typeof ko.beta !== "boolean") c.add(w, "beta must be true or false");
    const beta = ko.beta === true;
    const tier = beta ? tierById.get("open") : stage ? tierById.get(accessRule[kind]?.[stage]) : undefined;
    return {
      id: c.str(ko, "id", w),
      title: c.str(ko, "title", w),
      short: c.str(ko, "short", w),
      summary: c.str(ko, "summary", w),
      level,
      kind,
      access: tier ?? { id: "", name: "", short: "", note: "", delivered: false, onSale: false, saleUrl: null },
      beta,
      unlistedInReview: c.num(ko, "unlistedInReview", w, { min: 0, int: true }),
    };
  });
  const byCollection = new Map(collections.map((k) => [k.id, k]));

  const seen = new Set<string>();
  const labs: CatalogLab[] = [];
  c.arr(m, "labs", "catalog.yaml").forEach((entry, i) => {
    const w = `labs[${i}]`;
    const eo = c.obj(entry, w);
    const id = c.str(eo, "id", w);
    if (!id) return;
    if (seen.has(id)) c.add(w, `${id} is listed twice`);
    seen.add(id);
    const collection = byCollection.get(c.str(eo, "collection", w));
    if (!collection) c.add(w, `collection must name one of ${[...byCollection.keys()].join(", ")}`);
    // A written exception gives one lab a freer tier than the rule does, and never a dearer one.
    let access = collection?.access;
    let exception: AccessException | null = null;
    if (eo.access !== undefined) c.add(w, "access is not set by hand: it follows from accessRule, or from an exception with its reason");
    if (eo.exception !== undefined && eo.exception !== null) {
      const xw = `${w} exception`;
      const xo = c.obj(eo.exception, xw);
      exception = { access: c.str(xo, "access", xw), why: c.str(xo, "why", xw, { max: 300 }), since: c.str(xo, "since", xw) };
      if (exception.since && !isIsoDate(exception.since)) c.add(xw, "since must be a YYYY-MM-DD date");
      const tier = tierById.get(exception.access);
      if (exception.access && !tier) c.add(xw, `${exception.access} is not in access`);
      else if (tier && access && !isFreer(tier.id, access.id)) {
        c.add(xw, `${id} may only be freer than the rule makes it, and "${tier.name}" is not freer than "${access.name}"`);
      } else if (tier) access = tier;
    }
    const status = c.oneOf(eo, "status", ["in-review", "released"] as const, w);
    const learnerReadOn = eo.learnerReadOn === undefined || eo.learnerReadOn === null ? null : eo.learnerReadOn;
    let download: Download | null = null;
    if (status === "released") {
      // Honesty: a lab is downloadable only after its learner read and with a real file behind it.
      if (!isIsoDate(learnerReadOn)) c.add(w, `${id} is released, so learnerReadOn must be the YYYY-MM-DD date of its learner read`);
      if (eo.download === undefined || eo.download === null) c.add(w, `${id} is released, so it needs a download`);
      else download = checkDownload(c, eo.download, `${w} download`, ".labpack");
      // A public file would hand out a gated lab: release only what the site can deliver in its tier.
      if (access && !access.delivered) {
        c.add(w, `${id} needs "${access.name || "an unknown tier"}", which the site cannot deliver yet, so it cannot be released`);
      }
      // Only the account service hands out a lab that is not open, and it never hands out an open one.
      const gated = `${ACCOUNT_DOWNLOADS}/${id}`;
      if (download && access && needsAccount(access.id) && download.url !== gated) {
        c.add(`${w} download`, `${id} needs ${isPaid(access.id) ? "an account that has paid access" : "a free account"}, so its url must be ${gated}`);
      }
      if (download && access?.id === "open" && download.url.startsWith(ACCOUNT_DOWNLOADS)) {
        c.add(`${w} download`, `${id} needs no account, so it must not be served by the account service`);
      }
    } else if (eo.download !== undefined && eo.download !== null) {
      c.add(w, `${id} is in review, so it must not have a download yet`);
    }
    if (learnerReadOn !== null && !isIsoDate(learnerReadOn)) c.add(w, "learnerReadOn must be a YYYY-MM-DD date");
    // A lab some versions of the app cannot start says the earliest one that can.
    let needsApp: string | null = null;
    if (eo.needsApp !== undefined && eo.needsApp !== null) {
      if (typeof eo.needsApp !== "string" || !APP_VERSION.test(eo.needsApp)) {
        c.add(w, "needsApp must be a version of the app, such as 0.1.0b3");
      } else {
        needsApp = eo.needsApp;
        // Honesty: the site must offer an app that can start what it hands out.
        if (status === "released" && appVersionBefore(clientVersion, needsApp)) {
          c.add(w, `${id} needs version ${needsApp} of the app, and the site offers ${clientVersion}`);
        }
      }
    }

    const metaPath = path.join(dir, "labs", `${id}.json`);
    if (!fs.existsSync(metaPath)) {
      c.add(w, `labs/${id}.json is missing (write it with scripts/extract-lab-metadata.mts)`);
      return;
    }
    let metaRaw: unknown;
    try {
      metaRaw = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    } catch (e) {
      c.add(`labs/${id}.json`, `not valid JSON (${(e as Error).message})`);
      return;
    }
    const meta = checkLabMeta(c, metaRaw, `labs/${id}.json`);
    // This folder is public: a field the site does not read could be a packet's workbook or answers.
    for (const extra of extraKeys(metaRaw, meta)) c.add(`labs/${id}.json`, `${extra} is not a field of a lab's public metadata`);
    if (meta.id && meta.id !== id) c.add(`labs/${id}.json`, `id is ${meta.id}, not ${id}`);
    if (collection && meta.level && !levelIds.has(meta.level) && !levelIds.has(collection.level)) {
      c.add(`labs/${id}.json`, `level ${meta.level} is unknown`);
    }
    if (collection && access) {
      labs.push({ ...meta, collection, access, exception, release: { status, learnerReadOn: typeof learnerReadOn === "string" ? learnerReadOn : null, download, needsApp } });
    }
  });

  // A lab file nobody lists would be dead weight in a public repo: refuse it.
  const labsDir = path.join(dir, "labs");
  if (fs.existsSync(labsDir)) {
    for (const f of fs.readdirSync(labsDir)) {
      if (f.endsWith(".json") && !seen.has(f.replace(/\.json$/, ""))) c.add(`labs/${f}`, "is not listed in catalog.yaml");
    }
  }

  // Levels must say no more than the catalog holds.
  for (const level of levels) {
    const ofLevel = labs.filter((l) => l.collection.level === level.id);
    const reviewing = collections.filter((k) => k.level === level.id).reduce((n, k) => n + k.unlistedInReview, 0);
    if (level.status === "available" && !ofLevel.some((l) => l.release.status === "released")) {
      c.add(`levels ${level.id}`, "is marked available but has no released lab");
    }
    if (level.status === "in-review" && ofLevel.length === 0 && reviewing === 0) {
      c.add(`levels ${level.id}`, "is marked in-review but no lab of it is listed or counted");
    }
    if ((level.status === "planned" || level.status === "later") && ofLevel.length > 0) {
      c.add(`levels ${level.id}`, `is marked ${level.status} but lists labs`);
    }
  }

  if (c.problems.length) throw new CatalogError(c.problems);
  labs.sort((a, b) => a.collection.id.localeCompare(b.collection.id) || a.id.localeCompare(b.id, "en", { numeric: true }));
  return { kind, dir, client, levels, collections, access, accessRule, protocols, skills, labs };
}

/* --- helpers for pages -------------------------------------------------- */

export function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} bytes`;
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
