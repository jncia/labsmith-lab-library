import Link from "next/link";
import { levelsInTier, paidInList } from "@/lib/access";
import { getCatalog } from "@/lib/site";
import { listNames, STARTUP_GUIDANCE } from "@/lib/words";

export type Question = { q: string; a: React.ReactNode };

/** Questions that open to their answers. */
export function Questions({ items }: { items: Question[] }) {
  return items.map((item) => (
    <details key={item.q} className="group rounded-lg border border-line bg-card px-4 py-3">
      <summary className="cursor-pointer font-semibold marker:text-quiet">{item.q}</summary>
      <div className="mt-2 grid gap-2 text-quiet">{item.a}</div>
    </details>
  ));
}

// Every answer here is checked against the app and the catalog. Figures come
// from the catalog, so they change in one place.
export function Faq() {
  const catalog = getCatalog();
  const { client } = catalog;
  const labMemory = Math.max(0, ...catalog.labs.map((l) => l.requirements.minimumFreeMemoryGb));
  const labCores = Math.max(0, ...catalog.labs.map((l) => l.requirements.minimumCores));

  const items: Question[] = [
    {
      q: "What do I need?",
      a: (
        <>
          <ul className="m-0 grid list-disc gap-1 pl-5">
            {client.requirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="m-0">
            While a lab runs it uses {labCores} processor cores and about {labMemory} GB of free memory. The app checks
            your computer before the first start and says plainly what to change, if anything.
          </p>
        </>
      ),
    },
    {
      q: "Do I need to set up a Linux VM, GNS3 or EVE-NG?",
      a: (
        <p className="m-0">
          No. The app runs the router on Windows 11 itself. It uses Windows Hypervisor Platform, a feature built into
          Windows; if it is off, the app offers to turn it on (Windows asks for administrator approval and may need a
          restart).
        </p>
      ),
    },
    {
      q: "Where does the router come from?",
      a: (
        <p className="m-0">
          Every lab runs Juniper&apos;s free vJunos-router image, about 4 GB. You download it from Juniper once; the
          app shows you where, finds the file and checks it. Full Mesh Labs never ships the image.
        </p>
      ),
    },
    {
      q: "How long does a lab take to start?",
      a: (
        <p className="m-0">
          {STARTUP_GUIDANCE} It may be ready sooner, and some computers take longer. You can read the workbook while you wait.
          Stopping the lab discards your changes, so each start is fresh.
        </p>
      ),
    },
    {
      q: "How does the Check decide?",
      a: (
        <p className="m-0">
          Each goal in a stage is a check that reads the routers&apos; live state: a route and where it came from, an
          OSPF neighbour, an interface, or a ping that must or must not answer. It does not compare your configuration
          with an answer, so names you choose yourself are fine. Every lab&apos;s checks were run on a real router:
          they fail on the starting network and pass with the worked answer.
        </p>
      ),
    },
    {
      q: "What does it cost?",
      a: (
        <p className="m-0">
          The app is free. {levelsInTier(catalog, "course", "open")} course labs are free and need no account.{" "}
          {levelsInTier(catalog, "library", "free-account")} library labs are free with a Full Mesh Labs account.{" "}
          {paidInList(catalog)}{" "}
          <Link href="/subscription" className="text-ink underline underline-offset-2">About the subscription</Link>
        </p>
      ),
    },
    {
      q: "How does the free account work?",
      a: (
        <p className="m-0">
          There is no password. You enter your email and we send you a link that signs you in; the first one makes your
          account. The app asks you to sign in the first time you open a lab that needs an account. Your account page shows the labs
          you have downloaded. <Link href="/privacy" className="text-ink underline underline-offset-2">What we keep</Link>
        </p>
      ),
    },
    {
      q: "Which certifications do the labs cover?",
      a: (
        <p className="m-0">
          Today&apos;s labs cover{" "}
          {listNames(catalog.levels.filter((l) => catalog.labs.some((x) => x.collection.level === l.id)).map((l) => l.name))}.
          Coming soon: {catalog.levels.filter((l) => !catalog.labs.some((x) => x.collection.level === l.id)).map((l) => l.name).join(", ")}.
          Each lab page lists what it practises.
        </p>
      ),
    },
    {
      q: "Does it run on a Mac or on Linux?",
      a: <p className="m-0">Not yet. The app is for {client.platform} for now.</p>,
    },
    {
      q: "Is Full Mesh Labs part of Juniper or HPE?",
      a: (
        <p className="m-0">
          No. Full Mesh Labs is an independent study site and app. It is not made, endorsed or supported by Juniper
          Networks or Hewlett Packard Enterprise.
        </p>
      ),
    },
  ];

  return (
    <div className="grid gap-2">
      <Questions items={items} />
      <p className="m-0 pt-2 text-sm text-quiet">
        Something else? The app&apos;s Feedback button sends us a note. Setup help is on{" "}
        <Link href="/client" className="text-ink underline underline-offset-2">
          the app page
        </Link>
        .
      </p>
    </div>
  );
}
