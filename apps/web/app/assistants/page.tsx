import type { Metadata } from "next";
import Link from "next/link";
import { CONNECTED_APP_CAN, CONNECTED_APP_CANNOT } from "@singjam/core";

export const metadata: Metadata = {
  title: "Use SingJam with ChatGPT or Claude",
  alternates: { canonical: "/assistants" },
  description: "Connect SingJam to ChatGPT or Claude to plan set lists, check who knows which songs, and keep your repertoire up to date.",
};

const SERVER_URL = "https://singjam.org/mcp";
const CLAUDE_LISTING_URL = "https://claude.ai/directory/connectors/singjam";

const EXAMPLES = [
  "Look through my SingJam repertoire and suggest a set list for my next jam.",
  "Which songs do the people going to Friday's jam all know?",
  "What jams are coming up near me this month?",
  "Add “Down to the River to Pray” to my repertoire. I can lead it in G.",
  "Make a set called “Sunday warm-up” with five songs I lead, slow ones first.",
  "RSVP me to the next free jam I've been invited to.",
];

const linkClass = "text-amber-600 underline";

export default function AssistantsPage() {
  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-6 text-sm text-zinc-700">
      <h1 className="text-2xl font-semibold text-zinc-900">Use SingJam with ChatGPT or Claude</h1>
      <p>
        Connect your SingJam account to an AI assistant and ask about your songs and jams in your own words. It can plan a set list from the songs the people going know, find jams near you, and keep your repertoire and sets up to date.
      </p>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">What you need</h2>
        <p>
          A SingJam account, and ChatGPT or Claude. Any assistant that can add a remote MCP server by its URL works the same way.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">Connect</h2>
        <h3 className="font-medium text-zinc-900">Claude</h3>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Open <a href={CLAUDE_LISTING_URL} className={linkClass}>SingJam in Claude's connector directory</a>, or search for SingJam under Settings › Connectors › Browse connectors.
          </li>
          <li>Choose Connect, sign in to SingJam, and choose Allow.</li>
        </ol>
        <p>
          Or add it by its address: in Settings › Connectors choose Add custom connector, name it SingJam and paste <code className="rounded bg-zinc-100 px-1">{SERVER_URL}</code>.
        </p>
        <h3 className="font-medium text-zinc-900">ChatGPT</h3>
        <p>SingJam is waiting to be listed in ChatGPT's app directory. Until then, add it by its address:</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Open Settings › Apps and add a custom app (MCP server).</li>
          <li>
            Name it SingJam, paste <code className="rounded bg-zinc-100 px-1">{SERVER_URL}</code> as the server URL, and choose OAuth sign-in.
          </li>
          <li>Sign in to SingJam and choose Allow.</li>
        </ol>
        <p>Before you allow it, SingJam shows what the assistant will be able to do. It acts as you, so it sees only what you can see on SingJam.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">Try asking</h2>
        <ul className="list-disc space-y-1 pl-5">
          {EXAMPLES.map((e) => <li key={e}>{e}</li>)}
        </ul>
        <p>ChatGPT and Claude ask before using a tool that changes something, unless you tell them not to. SingJam also asks the assistant to check with you before it removes a song or cancels an RSVP.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">What it can do</h2>
        <ul className="list-disc space-y-1 pl-5">
          {CONNECTED_APP_CAN.map((line) => <li key={line}>{line}</li>)}
        </ul>
        <h3 className="font-medium text-zinc-900">What it can't do</h3>
        <ul className="list-disc space-y-1 pl-5">
          {CONNECTED_APP_CANNOT.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">Disconnect</h2>
        <p>
          Go to <Link href="/account#connected-apps" className={linkClass}>Account › Connected apps</Link> and choose Disconnect. The assistant loses access straight away. You can also remove SingJam in the assistant's own settings.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">If something doesn't work</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>It can't find a song.</strong> Assistants can only use songs already on SingJam. <Link href="/search" className={linkClass}>Search SingJam</Link> and add the song there, then ask again.</li>
          <li><strong>It can't RSVP to a jam.</strong> Ticketed jams and official events need a ticket. The assistant gives you the link to the jam page.</li>
          <li><strong>It asks you to sign in again.</strong> The app was disconnected, or its sign-in ran out. Sign in and choose Allow.</li>
          <li><strong>It doesn't know about something new.</strong> In ChatGPT, open Settings › Apps, choose SingJam and Refresh, then start a new chat. In Claude, start a new chat.</li>
          <li><strong>It shows something you can't see on SingJam, or gets something wrong.</strong> Tell us and we'll look into it.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">Privacy and help</h2>
        <p>
          What the assistant reads goes to the company that runs it. Read more in our <Link href="/privacy#connected-apps" className={linkClass}>Privacy Policy</Link>. Questions or problems? Email <a href="mailto:music@singjam.org" className={linkClass}>music@singjam.org</a> or <Link href="/feedback" className={linkClass}>report a bug</Link>.
        </p>
      </section>
    </div>
  );
}
