import type { Metadata } from "next";
import Link from "next/link";
import { Questions, type Question } from "@/components/faq";
import { Screenshot } from "@/components/screenshot";
import { isPaid, levelsInTier, paidInList, subscriptionOffer } from "@/lib/access";
import { ACCOUNT_PAGE, getCatalog } from "@/lib/site";
import { listNames } from "@/lib/words";

// One switch turns this page on: the catalog's subscription tier. Until it is on sale the main button leads to a free
// account and the page says that the subscription is not open yet; from then on the button leads to its saleUrl.
// Who needs what comes from the access rule. No price and no date is written here.

export function generateMetadata(): Metadata {
  const { notOpen } = subscriptionOffer(getCatalog());
  return {
    title: "Subscription",
    description: `One subscription for every Full Mesh Labs practice lab, course labs included: hands-on Junos labs for Windows 11 that check your work.${notOpen ? ` ${notOpen}` : ""}`,
  };
}

// The words beside the account service's box for news (quoted on /privacy too).
const NEWS_BOX = "Email me news and offers about Full Mesh products and services";

const BUTTON =
  "inline-flex min-h-12 items-center rounded border border-accent bg-accent px-6 text-[1.05rem] font-semibold text-on-accent no-underline";
const BUTTON_QUIET =
  "inline-flex min-h-12 items-center rounded border border-line bg-card px-5 font-semibold text-ink no-underline hover:bg-selected";
const LINK = "font-semibold text-ink underline underline-offset-2";

const STEPS = [
  {
    title: "Open it",
    body: "The network is already built and running on your PC. You get a scenario, a drawing of the network, and a terminal on every router.",
  },
  {
    title: "Work on real Junos",
    body: "Juniper's own vJunos-router runs every lab, so the commands and the output are real. Hints and worked answers are there when you ask for them.",
  },
  {
    title: "Press Check",
    body: "It reads the routers' live state and marks each goal met or not yet, whatever names you chose.",
  },
];

function Buttons({ buy }: { buy?: { label: string; href: string } }) {
  const main = buy ?? { label: "Hear when it opens", href: ACCOUNT_PAGE };
  return (
    <div className="flex flex-wrap gap-3">
      <a href={main.href} className={BUTTON}>
        {main.label}
      </a>
      <Link href="/?access=open#labs" className={BUTTON_QUIET}>
        Try a free lab
      </Link>
    </div>
  );
}

function Part({ id, title, items, children }: { id: string; title: string; items: { name: string; about: React.ReactNode }[]; children?: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid content-start gap-4 rounded-lg border border-line bg-card p-5 sm:p-6">
      <h2 id={id} className="m-0 text-xl font-bold">
        {title}
      </h2>
      <ul className="m-0 grid list-none gap-3 p-0">
        {items.map((i) => (
          <li key={i.name} className="grid gap-1 border-t border-line pt-3">
            <strong>{i.name}</strong>
            <span className="text-quiet">{i.about}</span>
          </li>
        ))}
      </ul>
      {children}
    </section>
  );
}

export default function SubscriptionPage() {
  const catalog = getCatalog();
  const { client } = catalog;
  const { notOpen, get } = subscriptionOffer(catalog);
  const [buy] = get;
  const paidListed = paidInList(catalog) !== null;
  const finished = catalog.labs.filter((l) => isPaid(l.access.id) && l.release.status === "released");
  const coursesOpen = catalog.access.some((a) => a.id === "course" && a.onSale);
  const courseLevels = (join: string) => levelsInTier(catalog, "course", "course", join);
  // Library labs that are free by a written exception to the rule.
  const freer = catalog.labs.filter((l) => l.exception);
  const freerSets = listNames([...new Set(freer.map((l) => l.collection.title.toLowerCase()))]);
  const needIt = catalog.levels.filter((l) => catalog.accessRule.library[l.stage] === "subscription").map((l) => l.name);

  const questions: Question[] = [
    ...(buy
      ? []
      : [
          {
            q: "When does it open, and what will it cost?",
            a: (
              <p className="m-0">
                Neither is decided, so there is no date or price here. When it opens, this page will say so, and we will
                email everyone who asked for our news.
              </p>
            ),
          },
          {
            q: "How do I hear when it opens?",
            a: (
              <>
                <p className="m-0">
                  Go to{" "}
                  <a href={ACCOUNT_PAGE} className={LINK}>
                    the account page
                  </a>{" "}
                  and enter your email. Then open the link we send you: it makes your free account, with no password.
                  Along the way you will see an empty box: &ldquo;{NEWS_BOX}.&rdquo; Tick it.
                </p>
                <p className="m-0">
                  If you leave it empty, you still get an account, but no news. If you have an account already, sign in
                  and turn our news on there.{" "}
                  <Link href="/privacy#news" className={LINK}>
                    How we use your email
                  </Link>
                </p>
              </>
            ),
          },
        ]),
    {
      q: "Does it include the video courses?",
      a: (
        <p className="m-0">
          No, it is for labs only. It opens the labs that go with a course, but not the course itself. A{" "}
          {courseLevels("or")} course opens its own labs without the subscription.
          {coursesOpen ? "" : " Those courses are still to come."}
        </p>
      ),
    },
    {
      q: "Which certifications is it for?",
      a: (
        <p className="m-0">
          The labs that need it are for {listNames(needIt)}. Not all of these levels have labs yet.{" "}
          <Link href="/#labs" className={LINK}>
            The lab list
          </Link>{" "}
          shows what is out today.
        </p>
      ),
    },
    {
      q: "Will the labs run on my computer?",
      a: (
        <>
          <p className="m-0">You need:</p>
          <ul className="m-0 grid list-disc gap-1 pl-5">
            {client.requirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="m-0">
            The app is free and checks your computer before the first start. The surest test is to run a free lab first.{" "}
            <Link href="/start" className={LINK}>
              Getting started
            </Link>
          </p>
        </>
      ),
    },
  ];

  return (
    <>
      <section className="border-b border-line bg-card">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pt-8 pb-10 sm:px-6 sm:pt-12 lg:grid-cols-2 lg:gap-12">
          <div className="grid gap-5">
            <p className="m-0 text-sm font-semibold text-quiet">Full Mesh Labs subscription</p>
            <h1 className="m-0 text-[2rem] leading-tight font-bold sm:text-[2.5rem]">One subscription for every practice lab</h1>
            <p className="m-0 text-lg text-quiet">
              For engineers working toward {levelsInTier(catalog, "library", "subscription", "or")} who want to practice
              on real Junos: hands-on labs that run on your own {client.platform} PC and check your work.
            </p>
            {notOpen ? (
              <p className="m-0">
                <strong>{notOpen}</strong> {paidListed ? "" : "Every lab on this site today is free."}
              </p>
            ) : null}
            <Buttons buy={buy} />
            {buy ? null : (
              <p className="m-0 text-sm text-quiet">
                To hear, make a free account and <strong className="text-ink">tick the box</strong> &ldquo;{NEWS_BOX}
                .&rdquo; It starts empty, and if you leave it empty, a new account gets no news.
              </p>
            )}
          </div>
          <Screenshot name="check-all-met" sizes="(min-width: 1024px) 528px, calc(100vw - 32px)" priority />
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-5 px-4 pt-12 sm:px-6 md:grid-cols-2">
        <Part
          id="opens"
          title={buy ? "What it opens" : "What it will open"}
          items={[
            {
              name: `${levelsInTier(catalog, "library", "subscription")} library labs`,
              about: "Standalone labs, each built around one task. Troubleshooting labs belong here too: they start broken, and you find the faults.",
            },
            {
              name: `${courseLevels("and")} course labs`,
              about: "Labs that go with a video course, each practicing one part of it.",
            },
          ]}
        >
          {finished.length ? (
            <div className="grid gap-1">
              <p className="m-0">{buy ? "Out now:" : "Finished, and ready for when it opens:"}</p>
              <ul className="m-0 grid list-disc gap-1 pl-5">
                {finished.slice(0, 4).map((l) => (
                  <li key={l.id}>
                    <Link href={`/labs/${l.id}`} className="text-ink underline underline-offset-2">
                      {l.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="m-0 text-sm text-quiet">
            {paidListed ? (
              <Link href="/?access=subscription#labs" className={LINK}>
                See them in the lab list
              </Link>
            ) : (
              "No lab needs it yet. The ones that do will join the lab list as they come out, and anyone can read a lab's page first."
            )}
          </p>
        </Part>
        <Part
          id="free"
          title="What stays free"
          items={[
            { name: "With no account", about: `The app, and the ${levelsInTier(catalog, "course", "open")} course labs.` },
            {
              name: "With a free account",
              about: (
                <>
                  The {levelsInTier(catalog, "library", "free-account")} library labs
                  {freer.length ? `, and the ${freerSets} that are already out: ` : null}
                  {freer.map((l, i) => (
                    <span key={l.id}>
                      {i ? "; " : ""}
                      <Link href={`/labs/${l.id}`} className="text-ink underline underline-offset-2">
                        {l.title}
                      </Link>
                    </span>
                  ))}
                  .
                </>
              ),
            },
          ]}
        />
      </div>

      <section aria-labelledby="how" className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-14 sm:px-6 md:grid-cols-2 md:gap-10">
        <div className="grid gap-5">
          <h2 id="how" className="m-0 text-2xl font-bold">
            How a lab works
          </h2>
          <ol className="m-0 grid list-none gap-4 p-0">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span className={`step-n ${i === 0 ? "current" : ""}`} aria-hidden>
                  {i + 1}
                </span>
                <div className="grid gap-1">
                  <h3 className="m-0 text-base font-bold">{s.title}</h3>
                  <p className="m-0 text-quiet">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="m-0">
            <Link href="/client#watch" className={LINK}>
              Watch the 3-minute tour
            </Link>
          </p>
        </div>
        <Screenshot name="side-by-side" sizes="(min-width: 768px) 520px, calc(100vw - 32px)" />
      </section>

      <section aria-labelledby="questions" className="mx-auto grid max-w-3xl gap-4 px-4 pt-14 sm:px-6">
        <h2 id="questions" className="m-0 text-2xl font-bold">
          Questions
        </h2>
        <div className="grid gap-2">
          <Questions items={questions} />
        </div>
        <div className="pt-4">
          <Buttons buy={buy} />
        </div>
      </section>
    </>
  );
}
