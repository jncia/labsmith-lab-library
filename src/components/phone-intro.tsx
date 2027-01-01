import Link from "next/link";
import { Screenshot } from "@/components/screenshot";

const puzzle = "/arcade/p/02";
const play = <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M4 2v16l13-8z" /></svg>;

export function PhoneIntro() {
  return (
    <section className="phone-intro" aria-labelledby="arcade-name">
      <div className="hero-copy">
        <p className="product-name" id="arcade-name">
          <span className="terminal-symbol">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m4 6 6 6-6 6M12 18h8" />
            </svg>
          </span>
          <strong>Full Mesh Arcade</strong>
          <span>Browser simulator</span>
        </p>
        <h1>Practice Junos on your phone.</h1>
        <p>Fix a simulated network in your browser. Tap words to build commands or type them yourself.</p>
        <div className="hero-actions">
          <a href={puzzle} className="primary">{play} Play a free puzzle</a>
        </div>
        <p className="hero-note">No download or sign-in needed to practice.</p>
      </div>
      <a className="puzzle-preview" href={puzzle} aria-label="Play The unlabeled rack in Arcade">
        <span className="preview-title">
          <span><strong>The unlabeled rack</strong><span>Free JNCIA-Junos puzzle</span></span>
          <span>Arcade</span>
        </span>
        <span className="sample-console" aria-hidden="true">
          <span><span className="prompt">user@lab&gt;</span> show interfaces terse</span>
          <span>{`Interface        Admin Link
ge-0/0/0         up    up
ge-0/0/0.0       up    up
ge-0/0/1         up    up
ge-0/0/1.0       up    up`}</span>
          <span className="prompt">user@lab&gt; <i /></span>
          <span className="word-row"><span>show</span><span>ping</span><span>configure</span></span>
          <span className="play-square">{play}</span>
        </span>
      </a>
      <nav className="phone-shortcuts" aria-label="More from Full Mesh Arcade">
        <a href="/arcade/">Browse all puzzles →</a>
        <a href="/arcade/daily">Daily challenge →</a>
      </nav>
    </section>
  );
}

export function PhoneAppIntro() {
  return (
    <section className="phone-app" aria-labelledby="windows-name">
      <div className="hero-copy">
        <p className="product-name" id="windows-name">
          <span className="screen-symbol">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
              <rect x="3" y="4" width="18" height="13" rx="1" /><path d="M12 17v3M8 20h8" />
            </svg>
          </span>
          <strong>Full Mesh Labs</strong>
          <span>Windows 11 app</span>
        </p>
        <h2>Run real Junos on your PC.</h2>
        <p>Follow the workbook, configure Juniper’s vJunos routers and press Check to see which goals you’ve met.</p>
        <Screenshot name="diagram" sizes="(max-width: 560px) calc(100vw - 40px), 520px" />
        <div className="hero-actions">
          <Link href="/client" className="app-link">Explore the Windows app</Link>
          <Link href="#labs">Browse PC labs</Link>
        </div>
      </div>
    </section>
  );
}
