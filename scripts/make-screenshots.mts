/**
 * Make the site's screenshots of the Full Mesh Labs app and its installer.
 *
 *   node scripts/make-screenshots.mts <folder of source captures>
 *
 * The sources are real captures from a Windows 11 test machine (released labs
 * only). This script crops each one to what the page shows and writes WebP
 * files at two widths into public/screenshots/. The source folder is given on
 * the command line and never written anywhere. Rerun it only when a capture
 * changes; the outputs are committed.
 *
 * Before adding a capture, look at every pixel of it: no email address,
 * Windows user name, private path, host address or unreleased lab title.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

type Crop = { left: number; top: number; width: number; height: number };
type Shot = { name: string; source: string; crop: Crop; widths: number[] };

// The app's window inside a 1942 x 1030 capture, without the capture's black frame.
const APP_WINDOW: Crop = { left: 11, top: 11, width: 1920, height: 1008 };
// A 1920 x 1008 capture of the maximized app window, with nothing to cut.
const APP_MAXIMIZED: Crop = { left: 0, top: 0, width: 1920, height: 1008 };
// The installer's window inside a 1016 x 776 capture.
const INSTALLER_WINDOW: Crop = { left: 11, top: 0, width: 994, height: 765 };

export const SHOTS: Shot[] = [
  // Course Lab 4, stage 1 done for real: the worked answer committed, show route, and all three checks met.
  { name: "check-all-met", source: "2-check-all-met.png", crop: APP_MAXIMIZED, widths: [1600, 960] },
  // Course Lab 4 running with the Diagram tab open and show route in the Lab router's terminal.
  { name: "diagram", source: "1-diagram.png", crop: APP_MAXIMIZED, widths: [1600, 960] },
  // Course Lab 4 side by side: the Lab router and the Provider, each in its own terminal (window title cut off).
  { name: "side-by-side", source: "3-side-by-side.png", crop: { left: 0, top: 106, width: 1920, height: 902 }, widths: [1600, 960] },
  // The first-run guide's Check step for course Lab 5: Windows 11, virtualization, Windows Hypervisor Platform, memory.
  { name: "guide-check", source: "4-guide-check.png", crop: { left: 290, top: 142, width: 1320, height: 756 }, widths: [1320, 800] },
  // The first-run guide's Image step, before any image is chosen.
  { name: "guide-image", source: "5-guide-image.png", crop: { left: 300, top: 142, width: 1320, height: 756 }, widths: [1320, 800] },
  // Course Lab 1, stage 2: real commands in the Lab router's terminal, the workbook and a Check.
  { name: "lab-check", source: "e1f-check-stage2.png", crop: APP_WINDOW, widths: [1600, 960] },
  // The Check's result box from the same capture: two lines met, one not yet.
  { name: "checks", source: "e1f-check-stage2.png", crop: { left: 1186, top: 744, width: 702, height: 206 }, widths: [702] },
  // Course Lab 6, stage 1: the stage's goal, what done looks like, and its hint.
  { name: "workbook-hint", source: "e6-after-check.png", crop: { left: 1166, top: 424, width: 740, height: 396 }, widths: [740] },
  // The app's first-run guide on its Lesson step, with course Lab 4 open.
  { name: "first-run", source: "k2-first-window1.png", crop: APP_WINDOW, widths: [1600, 960] },
  // The installer's two pages.
  { name: "installer-welcome", source: "k1-page1-welcome.png", crop: INSTALLER_WINDOW, widths: [994, 640] },
  { name: "installer-finished", source: "k1-page3-finished.png", crop: INSTALLER_WINDOW, widths: [994, 640] },
];

export const SCREENSHOT_DIR = "public/screenshots";

async function main(source: string) {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  for (const shot of SHOTS) {
    for (const width of shot.widths) {
      const out = join(SCREENSHOT_DIR, `${shot.name}-${width}.webp`);
      const info = await sharp(join(source, shot.source))
        .extract(shot.crop)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 82, effort: 6 })
        .toFile(out);
      console.log(`${out}  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const source = process.argv[2];
  if (!source) {
    console.error("usage: node scripts/make-screenshots.mts <folder of source captures>");
    process.exit(2);
  }
  await main(source);
}
