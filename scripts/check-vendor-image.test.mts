/*
 * Offline test of the weekly router image check. The feed shapes follow
 * Juniper's public download data, cut down to the fields the check reads.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { assess, LICENCE_MARK, readPlatform, releaseOf, trainAfter, WATCHED } from "./check-vendor-image.mts";

const watch = WATCHED[0];
const live = { status: 200, body: `<button>${LICENCE_MARK}</button>` };
const file = { id: watch.record, release: "26.2R1", fileExt: "qcow2", fileSizeBytes: watch.bytes };
const trains = [{ train: "26.2" }, { train: "25.4" }, { train: "23.2" }];

test("a release name splits into train and release", () => {
  assert.deepEqual(releaseOf("26.2R1.7"), { train: "26.2", release: "26.2R1" });
  assert.deepEqual(releaseOf("24.2R1-S2.5"), { train: "24.2", release: "24.2R1-S2" });
  assert.throws(() => releaseOf("latest"));
});

test("trains compare by number", () => {
  assert.ok(trainAfter("26.4", "26.2"));
  assert.ok(trainAfter("27.1", "26.4"));
  assert.ok(!trainAfter("25.4", "26.2"));
  assert.ok(!trainAfter("26.2", "26.2"));
});

test("everything as expected passes with no newer release", () => {
  const r = assess(watch, "26.2R1.7", trains, [file], live);
  assert.deepEqual(r.problems, []);
  assert.equal(r.newer, null);
});

test("a newer release is reported, not a failure", () => {
  const r = assess(watch, "26.2R1.7", [{ train: "26.4" }, ...trains], [file], live);
  assert.deepEqual(r.problems, []);
  assert.equal(r.newer, "26.4");
});

test("a dead link fails, even when the page still answers 200", () => {
  assert.equal(assess(watch, "26.2R1.7", trains, [file], { status: 200, body: "Document" }).problems.length, 1);
  assert.equal(assess(watch, "26.2R1.7", trains, [file], { status: 404, body: "" }).problems.length, 1);
});

test("a withdrawn train, a missing record or a reissued file fails", () => {
  assert.match(assess(watch, "26.2R1.7", trains, null, live).problems[0], /no longer offers/);
  assert.match(assess(watch, "26.2R1.7", trains, [{ ...file, id: 1 }], live).problems[0], /no longer lists record/);
  assert.match(assess(watch, "26.2R1.7", trains, [{ ...file, fileSizeBytes: 1 }], live).problems[0], /reissued/);
});

test("the product data is read, and a change of shape is refused", () => {
  const feed = {
    os: [{ osId: 321, internalName: "vjunosrouter" }, { osId: 334, internalName: "vjunosroutersr" }],
    osVersion: [{ id: 3292, release: "26.2" }, { id: 3255, release: "25.4" }],
    selectedModelid: "1192",
  };
  assert.deepEqual(readPlatform(feed, "vjunosrouter"), { osId: 321, modelId: "1192", trains: [{ id: 3292, train: "26.2" }, { id: 3255, train: "25.4" }] });
  assert.throws(() => readPlatform({ ...feed, osVersion: undefined }, "vjunosrouter"), /changed shape/);
  assert.throws(() => readPlatform(feed, "vjunosswitch"), /no longer lists/);
});
