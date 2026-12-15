// Real captures of the app and its installer, made by scripts/make-screenshots.mts.
// A static export cannot resize images at request time, so each shot is
// committed at the widths the script lists and the browser picks one.

const SHOTS = {
  "check-all-met": { widths: [960, 1600], ratio: 1008 / 1920, alt: "The Full Mesh Labs app running course Lab 4: the worked answer committed in the Lab router's terminal, show route with the static route active and OSPF kept as backup, and all three of the stage's checks met." },
  diagram: { widths: [960, 1600], ratio: 1008 / 1920, alt: "Course Lab 4 running: show route in the Lab router's terminal, and the lab's network drawing on the Diagram tab." },
  "side-by-side": { widths: [960, 1600], ratio: 902 / 1920, alt: "Two terminals side by side: the Lab router's show route and show ospf neighbor, and the Provider's show ospf neighbor and show route protocol ospf." },
  "guide-check": { widths: [800, 1320], ratio: 756 / 1320, alt: "The app's guide checking the computer: Windows 11 64-bit, virtualization on, Windows Hypervisor Platform turned on, enough memory. This computer is ready for this lesson." },
  "guide-image": { widths: [800, 1320], ratio: 756 / 1320, alt: "The app's guide for Juniper's router image: open Juniper's download page, download vJunos-router, and the app finds the file in Downloads by itself." },
  "lab-check": { widths: [960, 1600], ratio: 840 / 1600, alt: "The Full Mesh Labs app running course Lab 1: the Lab router's terminal after a commit, beside the workbook with a stage's Check showing two goals met and one not yet." },
  checks: { widths: [702], ratio: 206 / 702, alt: "A Check's result: two goals marked MET, one marked NOT YET with a What was seen button." },
  "workbook-hint": { widths: [740], ratio: 396 / 740, alt: "A workbook stage: its goal, what done looks like, and a hint." },
  "first-run": { widths: [960, 1600], ratio: 840 / 1600, alt: "The app's first-run guide on its Lesson step, with course Lab 4 open: free, no account needed." },
  "installer-welcome": { widths: [665], ratio: 511 / 665, alt: "Full Mesh Labs Setup offers Install and share or Install without sharing on the same page." },
  "installer-finished": { widths: [640, 994], ratio: 765 / 994, alt: "The installer's last page: Full Mesh Labs is installed, with Open Full Mesh Labs ticked." },
} as const;

export type ShotName = keyof typeof SHOTS;

export function Screenshot({
  name,
  sizes,
  className = "",
  priority = false,
}: {
  name: ShotName;
  /** How wide the image shows, as an `img` sizes attribute. */
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const shot = SHOTS[name];
  const largest = shot.widths[shot.widths.length - 1];
  const extension = name === "installer-welcome" ? "jpg" : "webp";
  const full = `/screenshots/${name}-${largest}.${extension}`;
  return (
    <a href={full} target="_blank" rel="noopener" className="block" aria-label={`${shot.alt} Open full size.`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export serves these files as they are */}
      <img
        src={full}
        srcSet={shot.widths.map((w) => `/screenshots/${name}-${w}.${extension} ${w}w`).join(", ")}
        sizes={sizes}
        width={largest}
        height={Math.round(largest * shot.ratio)}
        alt={shot.alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className={`block h-auto w-full rounded-lg border border-line bg-surface shadow-sm ${className}`}
      />
    </a>
  );
}
