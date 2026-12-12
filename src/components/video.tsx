// The site's videos, made by scripts/make-videos.mts. Nothing loads until the
// visitor presses play. Safari plays the HLS copy (it plays MP4 only from a
// server that answers byte ranges, which the site's static hosting does not);
// other browsers skip the HLS source they cannot play and take the MP4.

const VIDEOS = {
  teaser: { label: "Full Mesh Labs in 18 seconds" },
  intro: { label: "A practice lab from start to finish, in 3 minutes" },
} as const;

export type VideoName = keyof typeof VIDEOS;

export function Video({ name, className = "" }: { name: VideoName; className?: string }) {
  return (
    <video
      controls
      playsInline
      preload="none"
      poster={`/video/${name}-poster.webp`}
      width={1920}
      height={1080}
      aria-label={VIDEOS[name].label}
      className={`block aspect-video h-auto w-full rounded-lg border border-line bg-black shadow-sm ${className}`}
    >
      <source src={`/video/${name}/index.m3u8`} type="application/vnd.apple.mpegurl" />
      <source src={`/video/${name}.mp4`} type="video/mp4" />
      <track kind="captions" src={`/video/${name}.en.vtt`} srcLang="en" label="English" />
    </video>
  );
}
