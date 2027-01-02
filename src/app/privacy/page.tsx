import type { Metadata } from "next";
import Link from "next/link";
import { ACCOUNT_PAGE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Full Mesh Labs keeps about you, why, for how long, and how to delete it.",
};

// The Arcade service holds its own progress and ranked runs. The shared
// account service asks it to erase these records when an account is deleted.
// What an account keeps is the list in the app repository's docs/ACCESS.md
// ("What is kept"): change the two together.

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-3 text-quiet">
      <h2 id={id} className="m-0 scroll-mt-24 text-xl font-bold text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

const LINK = "font-semibold text-ink underline underline-offset-2";

export default function PrivacyPage() {
  return (
    <div className="mx-auto grid max-w-3xl gap-8 px-4 pt-8 sm:px-6">
      <header className="grid gap-3">
        <h1 className="m-0 text-[1.9rem] leading-tight font-bold sm:text-[2.3rem]">Privacy</h1>
        <p className="m-0 text-lg text-quiet">
          What Full Mesh Labs keeps about you, why, and how to delete it. Benjamin Jacobson publishes Full Mesh Labs and
          is responsible for this information.
        </p>
      </header>

      <Part id="no-account" title="Without an account">
        <p className="m-0">
          You can read this site, install the app and do every lab that comes with a JNCIA or JNCIS course without
          telling us who you are. Those labs never ask for an account.
        </p>
      </Part>

      <Part id="account" title="If you make an account">
        <p className="m-0">Some labs need an account. If you make one, we keep:</p>
        <ul className="m-0 grid list-disc gap-1 pl-5">
          <li>your email address, and the date you made the account</li>
          <li>which labs you downloaded with your account, when, and how many times</li>
          <li>for each computer where you sign in to the app, the date you signed in and the date it last checked your access</li>
          <li>whether you want our news by email, and when you last told us</li>
          <li>which of our sites you came to first, and whether you have signed in here</li>
          <li>what you have bought or been given, so that its labs open for you</li>
        </ul>
        <p className="m-0">
          We use this to sign you in, give you the labs your account includes and show you your own history. We do not
          sell it, and we send you news only if you say yes to it.
        </p>
        <p className="m-0">
          <a href={ACCOUNT_PAGE} className={LINK}>
            Your account page
          </a>{" "}
          shows your access, the labs you downloaded and the computers you signed in. You can turn our news on or off there, sign out a computer, or delete the account. Deleting it
          removes the account records straight away. Backup copies last up to 30 days more. See below for Arcade.
        </p>
      </Part>

      <Part id="arcade" title="Full Mesh Arcade">
        <p className="m-0">
          Practice works without an account. What you do is kept in your browser tab for that visit and is gone when you
          close the tab. If you sign in from Arcade, your visit joins your Full Mesh Labs account. The account keeps the
          puzzles you complete and when, your unfinished puzzles with the simulated configurations in them, your ratings
          of puzzles and your best warm-up times, so you can continue on any device.
        </p>
        <p className="m-0">
          Ranked play needs a Full Mesh Labs account. The server receives the commands you run and saves the simulated
          network, clock and submissions so it can resume your attempt and check your work. Use only lab values.
          The public leaderboard shows a generated name, the challenge, tries, time and place. It never shows your email
          address or commands. You can share a puzzle link on its own or include your tries and time.
        </p>
        <p className="m-0">
          Deleting your account also requests deletion of your saved Arcade progress, attempts and scores. We keep the
          account ID and request time until Arcade confirms deletion and retry if needed. Arcade&rsquo;s settings stay in
          this browser. To remove them, and anything that is not saved to an account, clear site data for
          fullmeshlabs.com.
        </p>
      </Part>

      <Part id="news" title="News by email">
        <p className="m-0">
          We ask a new account once, with an empty box: &ldquo;Email me news and offers about Full Mesh products and
          services. Unsubscribe any time.&rdquo; If you tick it, we send you such emails. If you leave it empty, you get
          none. Signing in never changes your answer. Emails that you need to sign in come either way.
        </p>
        <p className="m-0">
          If you had an account before this box was there and had the emails about new labs turned on, we count that as a
          yes.
        </p>
        <p className="m-0">
          To stop, use the link in any of these emails, or the box on{" "}
          <a href={ACCOUNT_PAGE} className={LINK}>
            your account page
          </a>
          . We then keep your address with your no, so that we do not write to you again by mistake. If you delete your
          account, your address leaves the mailing list too, within a day.
        </p>
      </Part>

      <Part id="signing-in" title="Signing in">
        <p className="m-0">
          There is no password. We email you a link and a code, which work once, for 15 minutes. To stop someone
          flooding the service with requests, we count tries from each internet address for up to a day, in a scrambled form.
          Cloudflare&apos;s Turnstile checks that a person is asking.
        </p>
        <p className="m-0">
          A signed-in browser keeps two cookies for 30 days: one signs you in, and the other lets this site show
          &ldquo;Account&rdquo; in place of &ldquo;Sign in&rdquo;. A third lasts 15 minutes while you wait for the email. We set no advertising
          or tracking cookies.
        </p>
      </Part>

      <Part id="app" title="The app">
        <ul className="m-0 grid list-disc gap-1 pl-5">
          <li>
            <strong className="text-ink">Updates.</strong> The app asks our server for the newest version when it opens. We keep no
            record of who asked.
          </li>
          <li>
            <strong className="text-ink">Feedback.</strong> A report is sent only when you choose Send report. It holds your note and
            technical details about the app and your computer. It is not linked to your account. We keep it on the
            server for up to 90 days, and a copy arrives in our email.
          </li>
          <li>
            <strong className="text-ink">Usage statistics.</strong> These are off unless you turn them on, and are not linked to your
            account.{" "}
            <Link href="/client#privacy" className={LINK}>
              What is counted
            </Link>
          </li>
        </ul>
      </Part>

      <Part id="visits" title="Counting visits">
        <p className="m-0">
          Cloudflare counts how often our pages are opened, and from which country and which other site people come. It
          sets no cookie for this. We see only the counts, and use them to learn which pages are useful.
        </p>
      </Part>

      <Part id="who" title="Who else handles it">
        <p className="m-0">
          Cloudflare hosts this site and the account service, so it handles your internet address when you connect.
          Resend delivers our emails, so it handles your email address. Once we have sent you news, it also keeps your address
          and whether you unsubscribed. GitHub hosts the app and the lab files that need no
          account. They may process information outside your country, including in the United States.
        </p>
      </Part>

      <Part id="ask" title="Questions and requests">
        <p className="m-0">
          Email{" "}
          <a href="mailto:feedback@fullmeshlabs.com" className={LINK}>
            feedback@fullmeshlabs.com
          </a>{" "}
          to ask for a copy of your information, to correct it, to have it deleted or to object to how it is used. You can also complain
          to your local data protection authority.
        </p>
        <p className="m-0 text-sm">Last changed 1 January 2027.</p>
      </Part>
    </div>
  );
}
