import Link from "next/link";

const puzzle = "/arcade/p/02";
const play = <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M4 2v16l13-8z" /></svg>;

export function PhoneIntro() {
  return (
    <div className="phone-intro">
      <div className="hero-copy">
        <h1>Practice Junos in a terminal on your phone.</h1>
        <p>Fix a simulated network in Full Mesh Arcade. Tap words to build commands or type them yourself, then commit and check your work.</p>
        <div className="hero-actions">
          <a href={puzzle} className="primary">{play} Play a free puzzle</a>
          <a href="/arcade/">Browse all puzzles</a>
        </div>
        <p className="hero-note">No download or account needed to play.</p>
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
      <Link className="pc-invite" href="/client">
        <span className="screen-symbol">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
            <rect x="3" y="4" width="18" height="13" rx="1" /><path d="M12 17v3M8 20h8" />
          </svg>
        </span>
        <span><strong>Rather use your PC?</strong>See the full labs for Windows 11.</span>
      </Link>
      <nav className="phone-shortcuts" aria-label="Explore Full Mesh">
        <a href="/arcade/daily">Daily challenge →</a>
        <Link href="#labs">Browse PC labs →</Link>
      </nav>
    </div>
  );
}
