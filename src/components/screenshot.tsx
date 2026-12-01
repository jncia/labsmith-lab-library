// Real captures of the app and its installer, made by scripts/make-screenshots.mts.
// A static export cannot resize images at request time, so each shot is
// committed at the widths the script lists and the browser picks one.

const SHOTS = {
  "lab-check": { widths: [960, 1600], ratio: 840 / 1600, alt: "The Full Mesh Labs app running course Lab 1: the Lab router's terminal after a commit, beside the workbook with a stage's Check showing two goals met and one not yet." },
  checks: { widths: [702], ratio: 206 / 702, alt: "A Check's result: two goals marked MET, one marked NOT YET with a What was seen button." },
  terminal: { widths: [640, 1140], ratio: 836 / 1140, alt: "Terminal tabs for the Lab router, the LAN host and the Provider, with the Lab router's terminal showing show | compare, commit check and commit." },
  "workbook-hint": { widths: [740], ratio: 396 / 740, alt: "A workbook stage: its goal, what done looks like, and a hint." },
  "first-run": { widths: [960, 1600], ratio: 840 / 1600, alt: "The app's first-run guide on its Lesson step, with course Lab 4 open: free, no account needed." },
  "installer-welcome": { widths: [640, 994], ratio: 765 / 994, alt: "The Full Mesh Labs installer's first page: it installs for you in about a minute and needs no administrator password." },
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
  const full = `/screenshots/${name}-${largest}.webp`;
  return (
    <a href={full} target="_blank" rel="noopener" className="block" aria-label={`${shot.alt} Open full size.`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export serves these files as they are */}
      <img
        src={full}
        srcSet={shot.widths.map((w) => `/screenshots/${name}-${w}.webp ${w}w`).join(", ")}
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
