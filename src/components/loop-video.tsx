"use client";

// A short silent loop, made by scripts/make-videos.mts. It plays only while it is on screen, and not at all
// for a visitor who asked for less motion: they see the poster and can press play. It has a pause button,
// because anything that moves by itself for more than 5 seconds needs one. As in video.tsx, Safari plays the
// HLS copy and other browsers the MP4.

import { useEffect, useRef, useState } from "react";

const LOOPS = {
  "home-loop": {
    width: 1600,
    height: 678,
    label: "The app at work: a lab's routers in terminals beside its workbook, show route on the Lab router, then Check marks one goal met and two not yet.",
  },
} as const;

export type LoopName = keyof typeof LOOPS;

export function LoopVideo({ name, className = "" }: { name: LoopName; className?: string }) {
  const loop = LOOPS[name];
  const video = useRef<HTMLVideoElement>(null);
  // True when the visitor paused it, or asked for less motion and has not pressed play.
  const held = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    // Browsers let a video play by itself only when it is muted.
    v.muted = true;
    v.defaultMuted = true;
    held.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !held.current) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.25 },
    );
    seen.observe(v);
    return () => seen.disconnect();
  }, []);

  function toggle() {
    const v = video.current;
    if (!v) return;
    held.current = !v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  return (
    <div className={`relative ${className}`}>
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="none"
        poster={`/video/${name}-poster.webp`}
        width={loop.width}
        height={loop.height}
        aria-label={loop.label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="block h-auto w-full rounded-lg border border-line bg-black shadow-sm"
      >
        <source src={`/video/${name}/index.m3u8`} type="application/vnd.apple.mpegurl" />
        <source src={`/video/${name}.mp4`} type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause the animation" : "Play the animation"}
        className="absolute right-3 bottom-3 inline-flex size-9 items-center justify-center rounded-full border border-white/40 bg-black/60 text-white hover:bg-black/80"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="currentColor">
          {playing ? <path d="M4 2h3v12H4zM9 2h3v12H9z" /> : <path d="M4 2l10 6-10 6z" />}
        </svg>
      </button>
    </div>
  );
}
