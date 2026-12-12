/*
 * Re-work out the computed tags (protocol groups and size) of every lab file in a catalog.
 *
 *   node scripts/retag-catalog.mts <catalog dir>
 *
 * Tags come only from fields already in labs/<id>.json (title, topics, the drawing),
 * so a change to the rules in src/lib/tags.ts can be applied without the packets.
 * The validator refuses a file whose tags disagree with the rules.
 */
import fs from "node:fs";
import path from "node:path";
import { sizeFor, topicGroupsFor } from "../src/lib/tags.ts";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: node scripts/retag-catalog.mts <catalog dir>");
  process.exit(2);
}
const labsDir = path.join(dir, "labs");
for (const f of fs.readdirSync(labsDir).filter((n) => n.endsWith(".json")).sort()) {
  const file = path.join(labsDir, f);
  const lab = JSON.parse(fs.readFileSync(file, "utf8"));
  const before = JSON.stringify([lab.topicGroups, lab.size]);
  const out: Record<string, unknown> = {};
  // Keep the extractor's key order: size follows the drawing.
  for (const [k, v] of Object.entries(lab)) {
    if (k === "size") continue;
    out[k] = k === "topicGroups" ? topicGroupsFor(lab.title, lab.topics) : v;
    if (k === "topology") out.size = sizeFor(lab.topology.nodes);
  }
  fs.writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
  const after = JSON.stringify([out.topicGroups, out.size]);
  console.log(`${before === after ? "same   " : "changed"} ${f} ${after}`);
}
