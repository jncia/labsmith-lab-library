import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { phonePuzzles } from "../src/lib/arcade.ts";
import { loadCatalog } from "../src/lib/catalog.ts";

test("every named phone puzzle belongs to a published lab and uses a numbered practice link", () => {
  const { labs } = loadCatalog(path.join(import.meta.dirname, "..", "content", "catalog"), { production: false });
  const published = new Set(labs.filter((lab) => lab.release.status === "released").map((lab) => lab.id));
  for (const [id, [number, title]] of phonePuzzles) {
    assert.ok(published.has(id), id);
    assert.match(number, /^\d{2}$/);
    assert.ok(Number(number) > 0 && title.trim(), id);
  }
  assert.deepEqual(phonePuzzles.get("jncia-practice-1-change-the-router-safely"), ["02", "The unlabeled rack"]);
});
