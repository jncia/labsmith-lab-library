/*
 * Offline test of the caption maker in make-videos.mts. The words are invented.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { captionCues, lines, vtt } from "./make-videos.mts";

const words = (text: string, from = 0) =>
  text.split(" ").map((word, i) => ({ word, start: from + i * 0.3, end: from + i * 0.3 + 0.25 }));

test("a cue ends at a sentence, and the segment's place on the timeline is added", () => {
  const cues = captionCues([{ start: 10, words: words("Open the lab file you downloaded. Then press Start lab.") }]);
  assert.deepEqual(cues.map((c) => c.text), ["Open the lab file you downloaded.", "Then press Start lab."]);
  assert.equal(cues[0].start, 10);
  assert.ok(cues[0].end < cues[1].start);
});

test("a lone colon joins the word before it, and spoken forms are written", () => {
  const cues = captionCues([{ start: 0, words: words("That's the loop : download the free app at fullmeshlabs dot com.") }]);
  assert.deepEqual(cues.map((c) => c.text), ["That's the loop: download the free app at fullmeshlabs.com."]);
});

test("a sentence too long for two lines ends its cue at the last comma", () => {
  const long = "In find-the-fault labs, the later stages stay locked until you finish the one in front of you.";
  const cues = captionCues([{ start: 0, words: words(long) }]);
  assert.equal(cues[0].text, "In find-the-fault labs,");
  assert.equal(cues[1].text, "the later stages stay locked until you finish the one in front of you.");
});

test("long text splits into two lines, preferring a break after punctuation", () => {
  assert.equal(lines("Short enough."), "Short enough.");
  assert.equal(lines("Press Open Juniper's page, accept the licence,"), "Press Open Juniper's page,\naccept the licence,");
});

test("the file is WebVTT with hour-minute-second stamps", () => {
  const out = vtt([{ start: 61.5, end: 63.25, text: "Now you're ready to start." }]);
  assert.equal(out, "WEBVTT\n\n00:01:01.500 --> 00:01:03.250\nNow you're ready to start.\n");
});
