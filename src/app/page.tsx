import Link from "next/link";
import { LabCatalog, type CatalogCard } from "@/components/lab-catalog";
import { labTags, TROUBLESHOOTING } from "@/components/lab-tags";
import { Faq } from "@/components/faq";
import { Screenshot, type ShotName } from "@/components/screenshot";
import { LabPreview, WindowsGuideToggle } from "@/components/lab-preview";
import { PhoneAppIntro, PhoneIntro } from "@/components/phone-intro";
import { levelsInTier, paidInList, tiersWithLabs } from "@/lib/access";
import { formatBytes } from "@/lib/catalog";
import { labSets } from "@/lib/lab-sets";
import { downloadPath, getCatalog } from "@/lib/site";
import { tagHref } from "@/lib/tags";
import { STARTUP_GUIDANCE } from "@/lib/words";

// The order follows what learners most want (market research, 2026-12-01):
// Windows 11 with nothing else to set up, then the Check, then several routers
// on one computer, then labs already built, then the workbook.
const FEATURES: { title: string; body: string[]; link?: { href: string; label: string }; shot?: ShotName }[] = [
  {
    title: "Runs on Windows 11",
    body: [
      "Juniper documents vJunos-router for Linux servers running KVM. Full Mesh Labs runs it on your Windows 11 computer, with no Linux VM, server or emulator to set up first.",
      "The installer takes about a minute and needs no administrator password. The app checks your computer, offers to turn on Windows' own hypervisor if it is off, and helps you fetch Juniper's free router image once.",
    ],
    shot: "guide-check",
  },
  {
    title: "Know when you've got it right",
    body: [
      "Every stage has a Check. It reads the routers' live state, such as routes, OSPF neighbours, interfaces and pings, and marks each goal met or not yet.",
      "It looks at what the network does, not at how you typed it, so your own names and choices are fine. If a goal is not met, What was seen shows what the router reported.",
    ],
    shot: "checks",
  },
  {
    title: "Several routers on the computer you have",
    body: [
      "Juniper lists at least 4 processor cores and 5 GB of memory for each vJunos-router. Full Mesh Labs runs all of a lab's routers inside one, and each opens in its own terminal.",
      "So a three- or four-router lab needs 4 cores and about 6 GB of free memory, not a server.",
    ],
    shot: "side-by-side",
  },
  {
    title: "A network you didn't build",
    body: [
      "Every lab opens on a network that is already wired and running, with its scenario set up. You didn't build it, so you haven't seen the answer.",
      "Fault-finding labs start broken on purpose: find the fault from its symptoms, fix it, and let the Check confirm it.",
    ],
    link: { href: tagHref("skill", TROUBLESHOOTING), label: "See the troubleshooting labs" },
    shot: "diagram",
  },
  {
    title: "A workbook beside the terminals",
    body: [
      "Each lab has a scenario, a drawing of the network, a goal and a hint for every stage, and the worked answers when you ask for them.",
      "Restart from any stage, or reset the lab and start fresh.",
    ],
    shot: "workbook-hint",
  },
];

const STEPS: { title: string; body: string; shot: ShotName }[] = [
  {
    title: "Install the app",
    body: "Download the free installer for Windows 11 and run it. It takes about a minute.",
    shot: "installer-finished",
  },
  {
    title: "Open a lab",
    body: "Download a lab and double-click it. The app's guide checks your computer and helps you get Juniper's free router image, once.",
    shot: "first-run",
  },
  {
    title: "Work, then Check",
    body: `${STARTUP_GUIDANCE} Read the workbook while you wait. Then work stage by stage and press Check.`,
    shot: "lab-check",
  },
];

export default function Home() {
  const catalog = getCatalog();
  const { client } = catalog;
  const levelName = new Map(catalog.levels.map((l) => [l.id, l.name]));
  const cards: CatalogCard[] = catalog.labs.map((l) => ({
    id: l.id,
    title: l.title,
    summary: l.summary,
    level: l.collection.level,
    levelName: levelName.get(l.collection.level) ?? l.collection.level,
    set: l.collection.short,
    tags: labTags(l, catalog),
    stages: l.stages.length,
    minutes: l.estimatedMinutes,
    size: l.size,
    access: l.access.short,
    accessId: l.access.id,
    status: l.release.status,
    searchText: [l.title, l.summary, ...l.topics, ...l.stages.map((s) => s.title), l.collection.title, ...labTags(l, catalog).map((t) => t.name)]
      .join(" ")
      .toLowerCase(),
  }));
  const appHref = client.url ? downloadPath("client") : "/client";

  return (
    <>
      <div className="labs-hero">
        <PhoneIntro />
        <section className="pc-intro">
          <div className="hero-copy">
            <p className="eyebrow">Junos practice labs for Windows 11 · Beta</p>
            <h1>Junos labs that run on your PC and check your work.</h1>
            <p>
              Open a lab and the network is already built, with a workbook beside the routers&apos; terminals.
              Do each stage, press Check, and see which goals you met. No Linux server or emulator VM to set up.
            </p>
            <div className="hero-actions">
              <a className="primary" href={appHref}>Download the free app</a>
              <Link href="#labs">Browse the labs</Link>
              <Link href="/client#watch" className="tour">
                <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
                  <path d="M4 2l10 6-10 6z" />
                </svg>
                Watch the 3-minute tour
              </Link>
            </div>
            <p className="hero-note">
              For Windows 11 with 12 GB of memory or more.{" "}
              {client.url ? `Version ${client.version} (${client.channel}), ${formatBytes(client.bytes)}. ` : ""}
              <Link href="/client">How to install</Link>
            </p>
            <p className="hero-aside">Just have a few minutes? <a href="/arcade/">Try a browser puzzle in Arcade →</a></p>
          </div>
          <LabPreview />
        </section>
      </div>

      <PhoneAppIntro />
      <WindowsGuideToggle />
      <div id="windows-guide">
        <section aria-labelledby="why" className="mx-auto grid max-w-6xl gap-10 px-4 pt-14 sm:px-6">
          <h2 id="why" className="sr-only">
            What you get
          </h2>
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className={`grid items-center gap-5 ${f.shot ? "md:grid-cols-2 md:gap-10" : "md:max-w-3xl"}`}
            >
              <div className={`grid gap-3 ${f.shot && i % 2 === 1 ? "md:order-2" : ""}`}>
                <h3 className="m-0 text-2xl font-bold">{f.title}</h3>
                {f.body.map((p) => (
                  <p key={p} className="m-0 text-quiet">
                    {p}
                  </p>
                ))}
                {f.link ? (
                  <p className="m-0">
                    <a href={f.link.href} className="font-semibold text-ink underline underline-offset-2">
                      {f.link.label}
                    </a>
                  </p>
                ) : null}
              </div>
              {f.shot ? <Screenshot name={f.shot} sizes="(min-width: 768px) 520px, calc(100vw - 32px)" /> : null}
            </div>
          ))}
          <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-3">
            <li className="grid gap-1 border-t border-line pt-3">
              <strong>Real Junos</strong>
              <span className="text-sm text-quiet">
                Juniper&apos;s own vJunos-router runs every lab, so the commands and the output are real.
              </span>
            </li>
            <li className="grid gap-1 border-t border-line pt-3">
              <strong>Free to start</strong>
              <span className="text-sm text-quiet">
                The app is free. {levelsInTier(catalog, "course", "open")} course labs need no account;{" "}
                {levelsInTier(catalog, "library", "free-account")} library labs need only a free account.
              </span>
            </li>
            <li className="grid gap-1 border-t border-line pt-3">
              <strong>A fresh start every time</strong>
              <span className="text-sm text-quiet">
                Stop a lab and nothing you changed is kept, so you can practise the same lab again from the start.
              </span>
            </li>
          </ul>
        </section>

        <section id="how" aria-labelledby="how-title" className="mx-auto grid max-w-6xl scroll-mt-4 gap-6 px-4 pt-16 sm:px-6">
          <h2 id="how-title" className="m-0 text-2xl font-bold">
            <span className="pc-only">How it works</span>
            <span className="phone-only">Setting up the Windows app</span>
          </h2>
          <ol className="m-0 grid list-none gap-6 p-0 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="grid content-start gap-3">
                <div className="flex items-center gap-3">
                  <span className={`step-n ${i === 0 ? "current" : ""}`} aria-hidden>
                    {i + 1}
                  </span>
                  <h3 className="m-0 text-lg font-bold">{s.title}</h3>
                </div>
                <p className="m-0 text-quiet">{s.body}</p>
                <Screenshot name={s.shot} sizes="(min-width: 768px) 352px, calc(100vw - 32px)" />
              </li>
            ))}
          </ol>
          <p className="m-0">
            <Link href="/start" className="font-semibold text-ink underline underline-offset-2">
              Getting started, step by step
            </Link>
          </p>
        </section>
      </div>

      <section id="labs" className="mx-auto grid max-w-6xl scroll-mt-4 gap-5 px-4 pt-16 sm:px-6">
        <div className="grid gap-2">
          <h2 className="m-0 text-2xl font-bold">
            Labs<span className="phone-only"> for Windows 11</span>
          </h2>
          <p className="m-0 max-w-3xl text-quiet">
            Each lab says what it needs. {levelsInTier(catalog, "course", "open")} course labs need no account. Labs
            marked Free account need only that: we email you a link that signs you in, with no password.{" "}
            {paidInList(catalog)}{" "}
            <Link href="/subscription" className="text-ink underline underline-offset-2">
              About the subscription
            </Link>
          </p>
        </div>
        {catalog.labs.length ? (
          <LabCatalog
            labs={cards}
            levels={catalog.levels.map((l) => ({
              id: l.id,
              name: l.name,
              disabled: !catalog.labs.some((x) => x.collection.level === l.id),
              note: l.note,
            }))}
            sets={labSets(catalog.collections, new Set(catalog.labs.map((l) => l.collection.id)))}
            protocols={catalog.protocols}
            skills={catalog.skills}
            tiers={tiersWithLabs(catalog.access, catalog.labs).map((t) => ({ id: t.id, name: t.short, note: t.note }))}
          />
        ) : (
          <p className="m-0 rounded-lg border border-line bg-card p-6 text-quiet">The first labs appear here soon.</p>
        )}
      </section>

      <section id="faq" aria-labelledby="faq-title" className="mx-auto grid max-w-3xl scroll-mt-4 gap-4 px-4 pt-16 sm:px-6">
        <h2 id="faq-title" className="m-0 text-2xl font-bold">
          Questions<span className="phone-only"> about the Windows app</span>
        </h2>
        <Faq />
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="grid gap-4 rounded-lg border border-line bg-card p-6 sm:flex sm:items-center sm:justify-between sm:p-8">
          <div className="grid gap-1">
            <h2 className="m-0 text-xl font-bold">
              Start with a free lab<span className="pc-only"> today</span><span className="phone-only"> on your PC</span>
            </h2>
            <p className="m-0 text-quiet">
              Install the app, then open any {levelsInTier(catalog, "course", "open", "or")} course lab. No account needed.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={appHref}
              className="pc-only inline-flex min-h-11 items-center rounded border border-accent bg-accent px-5 font-semibold text-on-accent no-underline"
            >
              Download the free app
            </a>
            <Link
              href="/client"
              className="phone-only min-h-11 items-center rounded border border-accent bg-accent px-5 font-semibold text-on-accent no-underline"
            >
              Explore the Windows app
            </Link>
            <Link
              href="#labs"
              className="inline-flex min-h-11 items-center rounded border border-line bg-card px-5 font-semibold text-ink no-underline hover:bg-selected"
            >
              Browse the labs
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
