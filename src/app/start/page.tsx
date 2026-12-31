import type { Metadata } from "next";
import Link from "next/link";
import { isPaid, levelNames, levelsInTier, whatPaidOpens } from "@/lib/access";
import { STAGES } from "@/lib/catalog";
import { Screenshot, type ShotName } from "@/components/screenshot";
import { getCatalog } from "@/lib/site";
import { STARTUP_GUIDANCE } from "@/lib/words";

export const metadata: Metadata = {
  title: "Getting started",
  description: "Four steps from nothing to your first Junos lab on Windows 11 with the free Full Mesh Labs app.",
};

const STEPS: { title: string; body: string; link?: { href: string; label: string }; shot?: ShotName }[] = [
  {
    title: "Get the app",
    body: "The Full Mesh Labs app is free, for Windows 11. The installer takes about a minute and needs no administrator password. You need 12 GB of memory or more and about 12 GB of free disk space.",
    link: { href: "/client", label: "Get the app" },
    shot: "installer-welcome",
  },
  {
    title: "Choose a lab",
    body: "Pick a lab and download its .labpack file: one small file with the network, the workbook and the checks inside. Leave it as it is.",
    link: { href: "/#labs", label: "Browse the labs" },
  },
  {
    title: "Open it in the app",
    body: "Double-click the lab file, or open it from the app. The app's guide checks your computer for that lab and helps you get Juniper's free router image, about 4 GB. You fetch the image once; every lab uses it.",
    shot: "guide-image",
  },
  {
    title: "Start the lab and work through it",
    body: `${STARTUP_GUIDANCE} Read the workbook while you wait. Then work stage by stage and press Check to see which goals you met. Choose Stop lab when you finish. Your changes are discarded so every start is fresh.`,
    shot: "check-all-met",
  },
];

export default function StartPage() {
  const catalog = getCatalog();
  const tier = new Map(catalog.access.map((a) => [a.id, a]));
  // One column per run of stages that the access rule treats alike, named by the levels in it.
  const groups: { label: string; stage: (typeof STAGES)[number] }[] = [];
  let run: (typeof STAGES)[number][] = [];
  const same = (a: (typeof STAGES)[number], b: (typeof STAGES)[number]) =>
    catalog.accessRule.course[a] === catalog.accessRule.course[b] && catalog.accessRule.library[a] === catalog.accessRule.library[b];
  const close = () => {
    if (!run.length) return;
    groups.push({ label: levelNames(catalog.levels, run) || run.join(" and "), stage: run[0] });
    run = [];
  };
  for (const stage of STAGES) {
    if (run.length && !same(run[0], stage)) close();
    run.push(stage);
  }
  close();
  const freer = catalog.labs.filter((l) => l.exception);
  const needs = (id: string) => (isPaid(id) ? tier.get(id)?.short : tier.get(id)?.name);
  const closed = catalog.access
    .filter((a) => isPaid(a.id) && !a.onSale)
    .map((a) => (a.id === "course" ? `the ${levelsInTier(catalog, "course", "course")} courses` : "the subscription"))
    .reverse();
  return (
    <div className="mx-auto grid max-w-3xl gap-10 px-4 pt-8 sm:px-6">
      <header className="grid gap-3">
        <h1 className="m-0 text-[1.9rem] leading-tight font-bold sm:text-[2.3rem]">Getting started</h1>
        <p className="m-0 text-lg text-quiet">Four steps from nothing to your first lab.</p>
      </header>

      <ol className="m-0 grid list-none gap-4 p-0">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-4 rounded-lg border border-line bg-card p-4 sm:p-5">
            <span className={`step-n ${i === 0 ? "current" : ""}`} aria-hidden>
              {i + 1}
            </span>
            <div className="grid min-w-0 gap-1.5">
              <h2 className="m-0 text-lg font-bold">{s.title}</h2>
              <p className="m-0 text-quiet">{s.body}</p>
              {s.shot ? <Screenshot name={s.shot} sizes="(min-width: 768px) 640px, calc(100vw - 96px)" className="mt-2" /> : null}
              {s.link ? (
                <p className="m-0">
                  <Link href={s.link.href} className="font-semibold text-ink underline underline-offset-2">
                    {s.link.label}
                  </Link>
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      <section aria-labelledby="access" className="grid gap-3">
        <h2 id="access" className="m-0 text-xl font-bold">
          What each lab needs
        </h2>
        <div className="overflow-x-auto rounded-lg border border-line bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="text-quiet">
                <th className="px-2.5 py-2.5 sm:px-4 font-semibold" />
                {groups.map((g) => (
                  <th key={g.label} className="px-2.5 py-2.5 sm:px-4 font-semibold">
                    {g.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(["course", "library"] as const).map((kind) => (
                <tr key={kind} className="border-t border-line">
                  <th className="px-2.5 py-2.5 sm:px-4 font-semibold">{kind === "course" ? "Labs that come with a course" : "Library labs"}</th>
                  {groups.map((g) => (
                    <td key={g.label} className="px-2.5 py-2.5 sm:px-4 text-quiet">
                      {needs(catalog.accessRule[kind][g.stage])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 text-sm text-quiet">
          The app itself is free and needs no account. {whatPaidOpens(catalog)}{" "}
          {closed.length ? `Not open yet: ${closed.join(", and ")}.` : ""}{" "}
          <Link href="/subscription" className="font-semibold text-ink underline underline-offset-2">
            About the subscription
          </Link>
        </p>
        {freer.length ? (
          <div className="grid gap-1 text-sm text-quiet">
            <p className="m-0">These labs need less than the table says:</p>
            <ul className="m-0 grid list-disc gap-1 pl-5">
              {freer.map((l) => (
                <li key={l.id}>
                  <Link href={`/labs/${l.id}`} className="font-semibold text-ink underline underline-offset-2">
                    {l.title}
                  </Link>
                  : {l.access.name}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="good-to-know" className="grid gap-3">
        <h2 id="good-to-know" className="m-0 text-xl font-bold">
          Good to know
        </h2>
        <ul className="m-0 grid list-disc gap-2 pl-5 text-quiet">
          <li>
            It is a real router. What you type is real Junos and what comes back is real output, so the labs prepare
            you for real equipment as well as for the exam.
          </li>
          <li>
            A lab&apos;s routers all run inside one vJunos-router virtual machine, and each has its own terminal in the
            app. That is how a whole network fits on a laptop.
          </li>
          <li>Keep a laptop plugged in, and close games and screen recorders while the routers start.</li>
          <li>Each stage&apos;s Check reads the routers&apos; live state, so names you choose yourself are fine.</li>
        </ul>
      </section>
    </div>
  );
}
