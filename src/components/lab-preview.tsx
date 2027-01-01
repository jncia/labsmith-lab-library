"use client";

import { useState } from "react";
import Link from "next/link";
import { Screenshot } from "@/components/screenshot";
import { LoopVideo } from "@/components/loop-video";

const views = [
  { name: "diagram", label: "The network", detail: "See the router, the LAN host and the provider." },
  { name: "side-by-side", label: "Side by side", detail: "Compare routes on both routers." },
  { name: "home-loop", label: "Check your work", detail: "See which goals your change met." },
] as const;

// The same guide stays in the page on desktop. Only phones need a disclosure.
export function WindowsGuideToggle() {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      className="app-guide-toggle"
      aria-expanded={open}
      aria-controls="windows-guide"
      onClick={() => setOpen(!open)}
    >
      How the Windows app works
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="m4 7 6 6 6-6" />
      </svg>
    </button>
  );
}

export function LabPreview() {
  const [view, setView] = useState<(typeof views)[number]>(views[1]);
  return (
    <div className="lab-preview">
      <div className="preview-title">
        <Link href="/labs/jncia-practice-4-routes-by-hand">Inside a lab · Routes by hand</Link>
        <span>JNCIA-Junos · Course lab 4</span>
      </div>
      <div className="preview-window" id="lab-view">
        {view.name === "home-loop" ? <LoopVideo name={view.name} /> : (
          <Screenshot key={view.name} name={view.name} sizes="(min-width: 1152px) 814px, 70vw" />
        )}
      </div>
      <div role="group" aria-label="Views of the lab" className="preview-choices">
        {views.map((option) => (
          <button key={option.name} type="button" aria-controls="lab-view"
            aria-pressed={option === view} onClick={() => setView(option)}>
            <strong>{option.label}</strong>
            <span>{option.detail}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
