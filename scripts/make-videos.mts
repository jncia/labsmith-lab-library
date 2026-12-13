/**
 * Make the site's videos from finished Camtasia projects.
 *
 *   node scripts/make-videos.mts <name> <Camtasia project folder>
 *
 * <name> is one of VIDEOS below. The script reads the project's export and, for a
 * narrated video, its narration timing (Build/segments.json and
 * Assets/audio/narration/manifest.json), and writes into public/video/:
 *
 *   <name>.mp4            H.264/AAC for most browsers, metadata first so it starts at once
 *   <name>/index.m3u8     the same video as HLS. Safari plays MP4 only from a server that
 *                         answers byte ranges, and the site's static hosting answers every
 *                         request with the whole file, so Safari gets HLS instead
 *   <name>-poster.webp    the frame shown before playing
 *   <name>.en.vtt         captions, from the narration's word timings (not for a silent loop)
 *
 * Needs ffmpeg. The project folder is read, never written, and no path from it
 * is written into the outputs. Before adding a video, watch it through: no
 * email address, Windows user name, private path, host address or unreleased
 * lab title. Rerun only when a video changes; the outputs are committed.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

type VideoSpec = {
  export: string;
  /** Seconds into the output. */
  poster: number;
  /**
   * A silent loop cut from the export instead of the whole video: seconds `from` to `to`, cropped to `crop`
   * (ffmpeg w:h:x:y), its last frame held `hold` seconds, then faded over `blend` seconds into its first
   * frame so the loop has no seam.
   */
  loop?: { from: number; to: number; crop: string; hold: number; blend: number };
};

export const VIDEOS: Record<string, VideoSpec> = {
  // 2:56 practice-lab walkthrough for the app page. Poster: the whole app window, a lab running and stage 1 complete.
  intro: { export: "Export/Practice Lab Intro.mp4", poster: 128 },
  // 14 s silent loop for the home page, from the trailer's "Work it in Junos" and "Press Check" shots with
  // their titles cropped off: the app window, show route, Check, the goals marked, held on the result. It
  // ends before the trailer opens a What was seen. Poster: the MET goal picked out.
  "home-loop": {
    export: "Export/Full Mesh Labs Trailer.mp4",
    poster: 11,
    loop: { from: 35.3, to: 48.45, crop: "1600:678:160:302", hold: 1.6, blend: 0.6 },
  },
};

export const VIDEO_DIR = "public/video";

type Word = { word: string; start: number; end: number };
export type Cue = { start: number; end: number; text: string };

// Spoken forms that read better written.
const WRITTEN: [RegExp, string][] = [
  [/\bfullmeshlabs dot com\b/gi, "fullmeshlabs.com"],
  [/\bten to twenty five\b/gi, "10 to 25"],
];

/** Group the narration's words into caption cues of one or two short lines. */
export function captionCues(segments: { start: number; words: Word[] }[]): Cue[] {
  const cues: Cue[] = [];
  for (const seg of segments) {
    let words: Word[] = [];
    const flush = () => {
      if (!words.length) return;
      let text = words.map((w) => w.word).join(" ").replace(/\s+([:;,.?!])/g, "$1");
      for (const [re, to] of WRITTEN) text = text.replace(re, to);
      cues.push({ start: seg.start + words[0].start, end: seg.start + words[words.length - 1].end, text });
      words = [];
    };
    for (const w of seg.words) {
      // A lone punctuation mark belongs to the word before it.
      if (/^[:;,.?!]$/.test(w.word.trim()) && words.length) {
        words[words.length - 1] = { ...words[words.length - 1], word: words[words.length - 1].word + w.word.trim() };
        continue;
      }
      words.push(w);
      const length = words.map((x) => x.word).join(" ").length;
      const sentenceEnd = /[.?!:]$/.test(w.word);
      const pause = /[,;]$/.test(w.word);
      if ((sentenceEnd && length >= 20) || (pause && length >= 40)) flush();
      else if (length >= 84) {
        // Too long for two lines: end the cue at its last comma, if it has one, and carry the rest.
        const comma = words.slice(0, -1).map((x) => /[,;]$/.test(x.word)).lastIndexOf(true);
        const rest = comma >= 1 ? words.splice(comma + 1) : [];
        flush();
        words = rest;
      }
    }
    flush();
  }
  // Hold each cue a little after its last word, never over the next one.
  return cues.map((c, i) => ({ ...c, end: Math.min(c.end + 0.5, i + 1 < cues.length ? cues[i + 1].start - 0.05 : c.end + 0.5) }));
}

/** Two balanced lines when a cue is long. */
export function lines(text: string, width = 42): string {
  if (text.length <= width) return text;
  const middle = text.length / 2;
  let best = -1;
  // Nearest the middle, with a break after punctuation counting as 8 characters nearer.
  const score = (i: number) => Math.abs(i - middle) - (/[,.:;?!]/.test(text[i - 1]) ? 8 : 0);
  for (let i = text.indexOf(" "); i !== -1; i = text.indexOf(" ", i + 1)) {
    if (best === -1 || score(i) < score(best)) best = i;
  }
  return best === -1 ? text : `${text.slice(0, best)}\n${text.slice(best + 1)}`;
}

function stamp(t: number): string {
  const ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor(ms / 60_000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
}

export function vtt(cues: Cue[]): string {
  return ["WEBVTT", "", ...cues.flatMap((c) => [`${stamp(c.start)} --> ${stamp(c.end)}`, lines(c.text), ""])].join("\n");
}

export function narration(project: string): { start: number; words: Word[] }[] {
  const placed = JSON.parse(fs.readFileSync(path.join(project, "Build/segments.json"), "utf8")) as { id: string; start: number }[];
  const manifest = JSON.parse(fs.readFileSync(path.join(project, "Assets/audio/narration/manifest.json"), "utf8")) as {
    segments: { id: string; words: Word[] }[];
  };
  return placed.map((p) => {
    const seg = manifest.segments.find((s) => s.id === p.id);
    if (!seg) throw new Error(`narration segment ${p.id} is not in the narration manifest`);
    return { start: p.start, words: seg.words };
  });
}

const ffmpeg = (args: string[]) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });

async function main(name: string, project: string) {
  const spec = VIDEOS[name];
  if (!spec) throw new Error(`unknown video "${name}"; known: ${Object.keys(VIDEOS).join(", ")}`);
  const source = path.join(project, spec.export);
  const mp4 = path.join(VIDEO_DIR, `${name}.mp4`);
  const hls = path.join(VIDEO_DIR, name);
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  fs.rmSync(hls, { recursive: true, force: true });
  fs.mkdirSync(hls);

  // CRF 26 is indistinguishable from the 2.5 Mbit/s export on terminal text, at a fifth of the size.
  // A keyframe every 4 s (the exports are 30 frames a second) gives the HLS copy 4-second segments.
  const video = ["-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-level", "4.1", "-g", "120", "-keyint_min", "120", "-sc_threshold", "0"];
  if (spec.loop) {
    const { from, to, crop, hold, blend } = spec.loop;
    const length = to - from + hold;
    // The output starts `blend` seconds in and ends on the frame it started with: the cut's tail fades into its head.
    const graph = `[0:v]crop=${crop},tpad=stop_mode=clone:stop_duration=${hold},split[a][b];[a]trim=start=${blend},setpts=PTS-STARTPTS[body];` +
      `[b]trim=end=${blend},setpts=PTS-STARTPTS[head];` +
      `[body][head]xfade=transition=fade:duration=${blend}:offset=${(length - 2 * blend).toFixed(3)}[v]`;
    ffmpeg(["-ss", String(from), "-to", String(to), "-i", source, "-filter_complex", graph, "-map", "[v]", "-an",
      "-map_metadata", "-1", ...video, "-movflags", "+faststart", mp4]);
  } else {
    ffmpeg(["-i", source, "-map_metadata", "-1", ...video, "-c:a", "aac", "-b:a", "96k", "-ac", "2",
      "-movflags", "+faststart", mp4]);
  }
  ffmpeg(["-i", mp4, "-c", "copy", "-f", "hls", "-hls_time", "4", "-hls_playlist_type", "vod", "-hls_segment_type", "fmp4",
    "-hls_fmp4_init_filename", "init.mp4", "-hls_segment_filename", path.join(hls, "seg-%03d.m4s"), path.join(hls, "index.m3u8")]);

  const frame = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "fml-poster-")), "poster.png");
  ffmpeg(["-ss", String(spec.poster), "-i", mp4, "-frames:v", "1", frame]);
  await sharp(frame).resize({ width: 1280 }).webp({ quality: 82, effort: 6 }).toFile(path.join(VIDEO_DIR, `${name}-poster.webp`));

  // A loop is silent, so it has no captions.
  const written = [mp4, path.join(VIDEO_DIR, `${name}-poster.webp`)];
  if (!spec.loop) {
    written.push(path.join(VIDEO_DIR, `${name}.en.vtt`));
    fs.writeFileSync(written[2], vtt(captionCues(narration(project))));
  }
  for (const f of written) {
    console.log(`${f}  ${Math.round(fs.statSync(f).size / 1024)} KB`);
  }
  console.log(`${hls}/  ${fs.readdirSync(hls).length} files`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [name, project] = process.argv.slice(2);
  if (!name || !project) {
    console.error("usage: node scripts/make-videos.mts <name> <Camtasia project folder>");
    process.exit(2);
  }
  await main(name, project);
}
