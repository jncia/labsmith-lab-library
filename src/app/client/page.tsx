import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { GUIDE_STEPS, GuideStrip } from "@/components/guide-steps";
import { Screenshot } from "@/components/screenshot";
import { Video } from "@/components/video";
import { formatBytes } from "@/lib/catalog";
import { downloadPath, getCatalog } from "@/lib/site";
import { STARTUP_GUIDANCE } from "@/lib/words";

export const metadata: Metadata = {
  title: "Get the app",
  description: "Download the free Full Mesh Labs app for Windows 11. It runs Juniper vJunos-router labs on your PC with no Linux VM to set up, and checks your work stage by stage.",
};

export default function ClientPage() {
  const { client } = getCatalog();
  const hosted = Boolean(client.url);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: client.name,
    applicationCategory: "EducationalApplication",
    operatingSystem: client.platform,
    softwareVersion: client.version,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="grid gap-3">
        <p className="m-0 text-sm font-semibold text-quiet">
          {client.name} {client.channel} for {client.platform}
        </p>
        <h1 className="m-0 text-[1.9rem] leading-tight font-bold sm:text-[2.3rem]">Get the Full Mesh Labs app</h1>
        <p className="m-0 max-w-2xl text-lg text-quiet">
          The app runs Juniper&apos;s vJunos-router on Windows 11, with no Linux VM or server to set up. It walks you
          through setting up, opens the lab&apos;s workbook beside the routers&apos; terminals, and checks each stage
          when you ask.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid content-start gap-10">
          <section aria-labelledby="watch" className="grid gap-3">
            <h2 id="watch" className="m-0 text-xl font-bold">
              A practice lab, start to finish
            </h2>
            <p className="m-0 text-quiet">
              Three minutes: find a lab, install the app, set up once, then work the lab and check it.
            </p>
            <Video name="intro" />
            <p className="m-0 text-sm text-quiet">
              The video shows an earlier version of the app. {STARTUP_GUIDANCE}
            </p>
          </section>

          <section aria-labelledby="setup" className="grid gap-4">
            <h2 id="setup" className="m-0 text-xl font-bold">
              Set up, in about five minutes plus one download
            </h2>
            <ol className="m-0 grid list-none gap-4 p-0">
              <li className="flex gap-3">
                <span className="step-n current" aria-hidden>
                  1
                </span>
                <div className="grid gap-1">
                  <h3 className="m-0 text-base font-bold">Run the installer</h3>
                  <p className="m-0 text-quiet">
                    Open the file you downloaded. If Windows asks, the publisher is{" "}
                    <strong className="text-ink">{client.publisher}</strong>. Choose{" "}
                    <strong className="text-ink">Install and share</strong> or{" "}
                    <strong className="text-ink">Install without sharing</strong>, then{" "}
                    <strong className="text-ink">Finish</strong>. If you already chose, select{" "}
                    <strong className="text-ink">Install</strong>. Both options install the same app without an administrator password.{" "}
                    <a href="#privacy">What gets shared?</a>
                  </p>
                  <p className="m-0 text-sm text-quiet">
                    The app opens when the installer finishes. Afterwards it is in the Start menu and on the desktop.
                  </p>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    <Screenshot name="installer-welcome" sizes="(min-width: 640px) 300px, calc(100vw - 80px)" />
                    <Screenshot name="installer-finished" sizes="(min-width: 640px) 300px, calc(100vw - 80px)" />
                  </div>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="step-n" aria-hidden>
                  2
                </span>
                <div className="grid w-full min-w-0 gap-3">
                  <h3 className="m-0 text-base font-bold">Follow the app&apos;s guide</h3>
                  <GuideStrip />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Screenshot name="guide-check" sizes="(min-width: 640px) 300px, calc(100vw - 80px)" />
                    <Screenshot name="guide-image" sizes="(min-width: 640px) 300px, calc(100vw - 80px)" />
                  </div>
                  <ol className="m-0 grid list-none gap-2 p-0 text-quiet">
                    {GUIDE_STEPS.map((s) => (
                      <li key={s.name}>
                        <strong className="text-ink">{s.name}.</strong> {s.text}
                      </li>
                    ))}
                  </ol>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="step-n" aria-hidden>
                  3
                </span>
                <div className="grid gap-1">
                  <h3 className="m-0 text-base font-bold">Let the router start</h3>
                  <p className="m-0 text-quiet">
                    {STARTUP_GUIDANCE} Read the workbook while you wait.
                    The app shows how far the router has progressed and gives it extra time to finish
                    the final checks. If files are still loading after 45 minutes, the app can wait
                    up to 90 minutes in total for that attempt.
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <section aria-labelledby="expect" className="grid gap-3">
            <h2 id="expect" className="m-0 text-xl font-bold">
              What to expect
            </h2>
            <ul className="m-0 grid list-disc gap-2 pl-5 text-quiet">
              <li>Keep a laptop plugged in. If your computer is busy, closing games or screen recorders can help.</li>
              <li>
                The app uses a new virtual timer to help the router start faster. If startup stalls or
                the router stops unexpectedly, the app retries once with the previous timer.
                You don’t need to change any Windows settings.
              </li>
              <li>
                The app looks for a newer version when it opens. When there is one, it asks when to install it: now,
                when you close, or the next time you open. You can turn the check off in Settings.
              </li>
              <li>
                In the lab, the workbook sits beside the router&apos;s terminals. Each stage has a{" "}
                <strong className="text-ink">Check</strong> button that ticks what you got right.
              </li>
              <li>
                <strong className="text-ink">Stop lab</strong>, or closing the window, stops the router. Changes you
                made on the router are not kept.
              </li>
            </ul>
          </section>

          <section aria-labelledby="privacy" className="grid max-w-2xl gap-3 text-quiet">
            <h2 id="privacy" className="m-0 scroll-mt-24 text-xl font-bold text-ink">
              Optional usage statistics
            </h2>
            <p className="m-0">
              Starting with Windows beta 0.1.0b10, you can help Benjamin Jacobson, the publisher of Full Mesh Labs,
              find slow starts and confusing steps. Sharing is voluntary. Both install buttons give you the same app
              and labs. If you upgrade from an older version, you may see the choice on Home.
            </p>
            <p className="m-0">
              <strong className="text-ink">You control sharing.</strong> We rely on your consent. Until you choose
              to share, the app sends no usage statistics. Withdraw at any time in Settings by turning
              Optional usage statistics Off. This clears local milestone history and stops future reports.
              A request already in progress may finish. Your choice is separate from updates, accounts and Feedback.
            </p>
            <p className="m-0">
              <strong className="text-ink">What leaves your PC?</strong> Each message contains one event code.
              We count first opens and returns, setup results, lab starts and outcomes, broad startup time ranges,
              checks, progress, completion and trying a second lab. We include no account or device ID, lab name,
              commands, files or answers. Your choice and a record of milestones, including a scrambled value
              used to recognize a different lab, stay on this PC.
            </p>
            <p className="m-0">
              <strong className="text-ink">How counts are stored.</strong> Cloudflare handles the connection,
              including your IP address, and hosts the counters. Processing may take place outside the European
              Economic Area, including in the US. See{" "}
              <a href="https://www.cloudflare.com/cloudflare-customer-dpa/">Cloudflare’s transfer safeguards</a>.
              Our counter does not read or save the IP address. The active database stores only the day, event
              and total for up to 90 calendar days. Backup copies may remain longer. We cannot separate your
              contribution from past totals.
            </p>
            <p className="m-0">
              For privacy questions, safeguards or requests for access, correction, deletion, restriction,
              portability or objection where applicable, email{" "}
              <a href="mailto:feedback@fullmeshlabs.com">feedback@fullmeshlabs.com</a>.
              Withdrawal does not affect prior lawful processing. You can complain to your local data protection authority.
            </p>
          </section>

          <section aria-labelledby="help" className="grid gap-3">
            <h2 id="help" className="m-0 text-xl font-bold">
              If something goes wrong
            </h2>
            <p className="m-0 max-w-2xl text-quiet">
              Use the <strong className="text-ink">Feedback</strong>{" "}button at the top of the app&apos;s window, write
              what happened and choose <strong className="text-ink">Send report</strong>. It comes straight to us, and
              your report is sent only when you choose to send it.
            </p>
            <p className="m-0 max-w-2xl text-quiet">
              To remove the app, open Windows Settings, then Apps, Installed apps, and choose Uninstall beside Full
              Mesh Labs. It asks whether to remove your settings too. The router image you downloaded stays where you
              saved it.
            </p>
          </section>
        </div>

        <aside className="grid content-start gap-4 lg:sticky lg:top-4">
          <div className="grid gap-3 rounded-lg border border-line bg-card p-4">
            <h2 className="m-0 text-lg font-bold">Download</h2>
            {hosted ? (
              <>
                <a
                  href={downloadPath("client")}
                  className="inline-flex min-h-11 items-center justify-center rounded border border-accent bg-accent px-4 font-semibold text-on-accent no-underline"
                >
                  Download the app
                </a>
                <p className="m-0 text-sm text-quiet">
                  <strong className="text-ink">Free, and a beta.</strong> When a newer version is out, the app asks to
                  install it.
                </p>
              </>
            ) : (
              <>
                <p className="m-0 text-[0.95rem]">
                  <strong>Not open to everyone yet.</strong> The beta is with a small group of testers first. The
                  download opens here with the first labs.
                </p>
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-11 cursor-not-allowed items-center justify-center rounded border border-line bg-surface px-4 font-semibold text-quiet"
                >
                  Download opens soon
                </span>
              </>
            )}
            <p className="m-0 text-sm text-quiet">
              Version {client.version} ({client.channel}). <code className="break-all">{client.fileName}</code>,{" "}
              {formatBytes(client.bytes)}. Signed by {client.publisher}. Includes{" "}
              <Link href="/open-source" className="text-quiet underline decoration-line underline-offset-2 hover:text-ink">
                open-source software
              </Link>
              .
            </p>
            <details className="text-sm">
              <summary className="cursor-pointer text-quiet">SHA-256</summary>
              <div className="relative mt-2 rounded border border-line bg-surface p-2 pr-20 font-mono text-xs break-all">
                {client.sha256}
                <CopyButton text={client.sha256} />
              </div>
            </details>
          </div>

          <div className="grid gap-3 rounded-lg border border-line bg-card p-4">
            <h2 className="m-0 text-lg font-bold">You need</h2>
            <ul className="m-0 grid list-disc gap-1.5 pl-5 text-sm text-quiet">
              {client.requirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="m-0 text-sm text-quiet">The app is for Windows 11 for now.</p>
          </div>

          <p className="m-0 text-sm">
            Next: <Link href="/#labs" className="font-semibold text-ink underline underline-offset-2">choose a lab</Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
