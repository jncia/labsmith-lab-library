/**
 * Weekly check of the router image the labs are made on. Run by
 * .github/workflows/vendor-image.yml every Monday, or by hand:
 *
 *   node scripts/check-vendor-image.mts
 *
 * It reads Juniper's public download data, the JSON behind
 * https://support.juniper.net/support/downloads/?p=vjunos-router (that page
 * itself needs JavaScript), and checks three things for each image the
 * catalog's labs use:
 *
 *  1. The app's "Download vJunos-router from Juniper" link still opens
 *     Juniper's licence page for the file. A dead link fails the run.
 *  2. That file is still listed under the release the labs were made on, at
 *     the size the app expects. A missing or changed file fails the run.
 *  3. Whether Juniper offers a newer release than the labs were made on. That
 *     is reported, not a failure; the workflow opens one issue per release.
 *
 * No model and no secrets. When Juniper changes the shape of its data the run
 * fails and says so, and GitHub emails the failure.
 */
import fs from "node:fs";
import { loadCatalog } from "../src/lib/catalog.ts";

const FEED = "https://webdownload.juniper.net/swdl/web/site/1";

export type ImageWatch = {
  /** As a lab's requirements.image.product says it. */
  product: string;
  /** The product's name in Juniper's download data. */
  platform: string;
  /** The operating system's internal name in that data. */
  os: string;
  /** The app's download link (jncia/labpack, src/labpack/kinds.py and ui/static/app.js) and the file record it opens. */
  link: string;
  record: number;
  /** The size of the file the app accepts (jncia/labpack, src/labpack/images_amd.py). */
  bytes: number;
};

// Keep in step with the app when it changes its link or the file it expects.
export const WATCHED: ImageWatch[] = [
  {
    product: "vJunos-router",
    platform: "vjunos-router",
    os: "vjunosrouter",
    link: "https://webdownload.juniper.net/swdl/dl/anon/site/1/record/195526.html?pf=vJunos-Router",
    record: 195526,
    bytes: 4_050_714_624,
  },
];

// Juniper's licence page for a real record carries this button; the page for
// a record that does not exist still answers 200, without it.
export const LICENCE_MARK = "I Agree";

/** "26.2R1.7" -> train "26.2", release "26.2R1". The trailing build number is not in Juniper's listing. */
export function releaseOf(version: string): { train: string; release: string } {
  const m = /^(\d+\.\d+)(R\d+(?:-S\d+)?)(?:\.\d+)?$/.exec(version);
  if (!m) throw new Error(`"${version}" is not a Junos release such as 26.2R1.7`);
  return { train: m[1], release: m[1] + m[2] };
}

/** Whether train `a` (such as "26.4") is newer than `b` (such as "26.2"). */
export function trainAfter(a: string, b: string): boolean {
  const [am, an] = a.split(".").map(Number);
  const [bm, bn] = b.split(".").map(Number);
  return am !== bm ? am > bm : an > bn;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

/** Juniper's per-product data: the operating system's id, the model id and the releases offered, newest first or not. */
export function readPlatform(feed: unknown, os: string): { osId: number; modelId: string; trains: { id: number; train: string }[] } {
  if (!isObj(feed) || !Array.isArray(feed.os) || !Array.isArray(feed.osVersion) || typeof feed.selectedModelid !== "string") {
    throw new Error("Juniper's product data has changed shape (os, osVersion or selectedModelid missing)");
  }
  const entry = feed.os.find((o) => isObj(o) && o.internalName === os);
  if (!isObj(entry) || typeof entry.osId !== "number") throw new Error(`Juniper's product data no longer lists the operating system "${os}"`);
  const trains = feed.osVersion.flatMap((v) => (isObj(v) && typeof v.id === "number" && typeof v.release === "string" ? [{ id: v.id, train: v.release }] : []));
  if (trains.length === 0) throw new Error("Juniper's product data lists no releases");
  return { osId: entry.osId, modelId: feed.selectedModelid, trains };
}

export type Assessment = { problems: string[]; notes: string[]; newer: string | null };

/**
 * Compare Juniper's data with what the labs and the app expect. `files` is the
 * software list for the labs' train, or null when that train is gone.
 */
export function assess(
  watch: ImageWatch,
  labVersion: string,
  trains: { train: string }[],
  files: unknown[] | null,
  licencePage: { status: number; body: string },
): Assessment {
  const { train, release } = releaseOf(labVersion);
  const problems: string[] = [];
  const notes: string[] = [];

  if (licencePage.status !== 200 || !licencePage.body.includes(LICENCE_MARK)) {
    problems.push(`The app's download link no longer opens Juniper's licence page (HTTP ${licencePage.status}): ${watch.link}`);
  }

  if (!files) {
    problems.push(`Juniper no longer offers ${watch.product} ${train}, the release the labs were made on.`);
  } else {
    const file = files.find((f) => isObj(f) && f.id === watch.record);
    if (!isObj(file)) {
      problems.push(`${watch.product} ${train} no longer lists record ${watch.record}, the file the app's link opens.`);
    } else {
      if (file.release !== release) problems.push(`Record ${watch.record} is now release ${String(file.release)}, not ${release}.`);
      if (file.fileSizeBytes !== watch.bytes) {
        problems.push(`Record ${watch.record} is now ${String(file.fileSizeBytes)} bytes, not the ${watch.bytes} the app expects: Juniper may have reissued the file.`);
      }
      if (problems.length === 0) notes.push(`${watch.product} ${release}: the app's link and file are as expected.`);
    }
  }

  const newest = trains.map((t) => t.train).reduce((a, b) => (trainAfter(b, a) ? b : a));
  const newer = trainAfter(newest, train) ? newest : null;
  notes.push(newer ? `Juniper now offers ${watch.product} ${newer}; the labs were made on ${release}.` : `${train} is still Juniper's newest ${watch.product} release.`);
  return { problems, notes, newer };
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${url} answered HTTP ${res.status}`);
  return res.json();
}

async function main(): Promise<number> {
  const catalog = loadCatalog();
  const used = new Map<string, Set<string>>();
  for (const lab of catalog.labs) {
    const { product, version } = lab.requirements.image;
    if (!used.has(product)) used.set(product, new Set());
    used.get(product)!.add(version);
  }

  const problems: string[] = [];
  const notes: string[] = [];
  const newer = new Set<string>();
  for (const [product, versions] of used) {
    const watch = WATCHED.find((w) => w.product === product);
    if (!watch) {
      problems.push(`Labs use ${product}, and this check has no entry for it in WATCHED.`);
      continue;
    }
    const platform = readPlatform(await getJson(`${FEED}/platform/${watch.platform}/content.json`), watch.os);
    const page = await fetch(watch.link, { signal: AbortSignal.timeout(30_000), headers: { "user-agent": "Mozilla/5.0 (compatible; fullmeshlabs-image-check)" } });
    const licencePage = { status: page.status, body: await page.text() };
    for (const version of versions) {
      const { train } = releaseOf(version);
      const listed = platform.trains.find((t) => t.train === train);
      let files: unknown[] | null = null;
      if (listed) {
        const data = await getJson(`${FEED}/model/${platform.modelId}/os/${platform.osId}/version/${listed.id}/content.json`);
        if (!isObj(data) || !Array.isArray(data.software)) throw new Error("Juniper's release data has changed shape (software missing)");
        files = data.software;
      }
      const result = assess(watch, version, platform.trains, files, licencePage);
      problems.push(...result.problems);
      notes.push(...result.notes);
      if (result.newer) newer.add(`${product} ${result.newer}`);
    }
  }

  for (const n of notes) console.log(n);
  for (const p of problems) console.log(`::error::${p}`);
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) fs.appendFileSync(summary, ["## Router image check", "", ...problems.map((p) => `- ❌ ${p}`), ...notes.map((n) => `- ${n}`), ""].join("\n"));
  const output = process.env.GITHUB_OUTPUT;
  if (output && newer.size) fs.appendFileSync(output, `newer=${[...newer].join(", ")}\n`);
  return problems.length ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().then(
    (code) => process.exit(code),
    (error: unknown) => {
      console.log(`::error::${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    },
  );
}
