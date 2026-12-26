/* The Set filter on the lab list: one button for each name, and every lab behind exactly one. */
import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { loadCatalog } from "../src/lib/catalog.ts";
import { labSets } from "../src/lib/lab-sets.ts";

test("collections with the same short name share one filter", () => {
  const collections = [
    { id: "one-course", short: "Course labs", summary: "First." },
    { id: "library", short: "Practice library", summary: "Standalone." },
    { id: "two-course", short: "Course labs", summary: "Second." },
    { id: "empty", short: "Nothing yet", summary: "No labs." },
  ];
  assert.deepEqual(
    labSets(collections, new Set(["one-course", "library", "two-course"])).map((s) => s.name),
    ["Course labs", "Practice library"],
  );
});

test("the published labs each sit behind one filter, and Course labs holds every course lab", () => {
  const { labs, collections } = loadCatalog(path.join(import.meta.dirname, "..", "content", "catalog"), { production: false });
  const sets = labSets(collections, new Set(labs.map((l) => l.collection.id)));
  assert.equal(new Set(sets.map((s) => s.name)).size, sets.length);
  for (const l of labs) assert.equal(sets.filter((s) => s.id === l.collection.short).length, 1, l.id);
  const inCourseSet = labs.filter((l) => l.collection.short === "Course labs").map((l) => l.id);
  assert.deepEqual(inCourseSet, labs.filter((l) => l.collection.kind === "course").map((l) => l.id));
});
