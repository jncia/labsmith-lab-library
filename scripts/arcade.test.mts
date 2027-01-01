import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { phonePuzzles } from "../src/lib/arcade.ts";
import { loadCatalog } from "../src/lib/catalog.ts";
import { phoneIntroProblems } from "./check-pages.mts";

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

test("phone visitors get distinct browser and Windows actions even when the same links exist elsewhere", () => {
  const daily = '<a href="/arcade/daily">Daily challenge</a>';
  const app = '<a href="/client">Windows app</a>';
  const arcade = `<section aria-labelledby="arcade-name"><p id="arcade-name">Full Mesh Arcade · Browser simulator</p>
    <a href="/arcade/">Browse</a><a href="/arcade/p/02">Play</a>${daily}</section>`;
  const windows = `<section aria-labelledby="windows-name"><p id="windows-name">Full Mesh Labs · Windows 11 app</p>
    ${app}<a href="#labs">Browse PC labs</a></section>`;
  assert.deepEqual(phoneIntroProblems(arcade + windows), []);
  assert.match(phoneIntroProblems(arcade.replace(daily, app) + windows.replace(app, daily)).join("\n"), /missing \/arcade\/daily/);
  assert.match(phoneIntroProblems(arcade.replace(daily, daily + app) + windows).join("\n"), /Keep PC links/);
  assert.match(phoneIntroProblems(arcade + windows.replace(app, app + daily)).join("\n"), /Keep puzzles/);
  assert.match(phoneIntroProblems(arcade + windows.replace("Windows 11 app", "App")).join("\n"), /Label the Labs/);
});
