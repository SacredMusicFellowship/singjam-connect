import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-6 text-sm text-zinc-700">
      <h1 className="text-2xl font-semibold text-zinc-900">Privacy Policy</h1>
      <p className="text-zinc-500">Last updated: December 19, 2026</p>
      <p>SingJam is run by <a href="https://sacredmusicfellowship.org" className="text-amber-600 underline" target="_blank" rel="noopener noreferrer">Sacred Music Fellowship</a>. This policy covers the SingJam website (singjam.org), the SingJam app for iPhone and Android, and AI assistants you connect to SingJam.</p>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">1. What we collect</h2>
        <p><strong>Your account.</strong> Your name and email address. If you sign in with Google or Apple, we receive your name, email address and, from Google, your profile photo. If you sign in with a password, we store it only in scrambled (hashed) form.</p>
        <p><strong>Your profile.</strong> What you choose to add: username, photo, neighborhood, singing voice, instruments and how well you play them, and favorite genres.</p>
        <p><strong>Your music.</strong> The songs in your repertoire, with your confidence and key, your notes on songs, and the sets you make or help with.</p>
        <p><strong>Jams and events.</strong> Jams you host, RSVP to or are invited to, the venue address you enter for a jam you host, and whether you attended an event.</p>
        <p><strong>Tickets.</strong> For tickets you buy: your name, email address, the names on the tickets and what you paid. Card payments are handled by Stripe. We never see or store your full card number.</p>
        <p><strong>Notifications and messages to us.</strong> Your notification settings, a push token if you allow notifications in the app, and anything you send us through Report a bug, a problem you report on a song or chord chart, or by email.</p>
        <p>We don&apos;t use analytics or advertising trackers.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">2. How we use it</h2>
        <p>To run SingJam: show your profile to other musicians, match you with people who know the same songs, run jams, sets and tickets, and send you the emails and notifications you&apos;ve chosen.</p>
        <p>When you create an account, we add your name, email address, neighborhood, singing voice, instruments and favorite genres to the Sacred Music Fellowship mailing list, so we can send you news about SingJam and our events. Every email has an unsubscribe link. If you buy a ticket without an account, you&apos;re only added if you tick the box to hear from us.</p>
        <p>We don&apos;t sell your data or use it for advertising.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">3. Who can see your information</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Anyone, including people who aren&apos;t signed in:</strong> public jams, and your name, username and photo where you appear on one as its host or as someone going. The list of who&apos;s going also shows your singing voice and instruments.</li>
          <li><strong>Signed-in members:</strong> your profile (name, username, photo, neighborhood, singing voice, instruments and favorite genres) and your repertoire.</li>
          <li><strong>Only people going to or invited to a jam:</strong> its exact address, unless the host of a public jam chooses to show the address to everyone (for a park or a bar, say). A private jam is shown only to the people invited.</li>
          <li><strong>The people you share a set with:</strong> that set.</li>
          <li><strong>Song editors and admins:</strong> problems you report on a song or chord chart, with your name.</li>
          <li><strong>Only you:</strong> your email address, your notes on songs, your payments and your notifications. The hosts of an event see the names on its tickets.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">4. Services we use</h2>
        <p>We share only what each service needs to do its job:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Supabase</strong> stores SingJam&apos;s data and handles sign-in. <strong>Netlify</strong> hosts the website.</li>
          <li><strong>Stripe</strong> takes ticket payments.</li>
          <li><strong>Resend</strong> sends our emails.</li>
          <li><strong>ActiveCampaign</strong> runs our mailing list (see section 2) and records which events you&apos;ve attended.</li>
          <li><strong>Google</strong> and <strong>Apple</strong> handle signing in with them. Google Maps suggests places when you type a neighborhood or a venue.</li>
          <li><strong>Apple</strong>, <strong>Google</strong> and <strong>Expo</strong> deliver push notifications to the app.</li>
          <li><strong>Anthropic</strong> and <strong>OpenAI</strong> help fill in details about songs, such as writers and first lines. Only song information goes to them, never your personal information.</li>
          <li><strong>Spotify</strong> and <strong>YouTube</strong> players on song pages load from those services, which may set their own cookies.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">5. Keeping and deleting your data</h2>
        <p>We keep your data while your account is open. You can delete your account at any time in <Link href="/account" className="text-amber-600 underline">Account settings</Link>. That deletes your profile, repertoire, notes, the sets you own, the jams you host, your RSVPs and your ticket orders, removes you from our mailing list, and ends any connected assistants&apos; access. Tickets already issued stay on that event&apos;s guest list under the name on the ticket, no longer linked to an account. Stripe keeps its own records of payments, as the law requires. Copies in our database backups are overwritten within 7 days.</p>
      </section>

      <section id="connected-apps" className="scroll-mt-20 space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">6. AI assistants you connect (ChatGPT, Claude)</h2>
        <p>You can connect your SingJam account to an AI assistant such as ChatGPT or Claude. Nothing is shared with one unless you connect it yourself and choose Allow.</p>
        <p><strong>What it can reach.</strong> A connected assistant acts as you and sees only what you can see on SingJam: your repertoire, notes and sets, the song library, the jams you&apos;re hosting or going to and the public ones, and other members as SingJam already shows them to you, including the musicians on Find jammers with their neighborhood, singing, instruments and the songs you share. It can add songs that are already on SingJam to your repertoire and sets, rename your sets, change your keys, notes, set order and which set songs were played, RSVP to free jams and answer your jam invites. SingJam never gives it email addresses, tickets, payments or your notifications, and it can&apos;t add songs to SingJam, buy tickets, contact other people or change your account. <Link href="/assistants" className="text-amber-600 underline">See the full list</Link>.</p>
        <p><strong>Why.</strong> Only to answer what you ask the assistant, such as planning a set list or updating your repertoire.</p>
        <p><strong>Who receives it.</strong> What the assistant reads from SingJam goes to the company that runs it, and that company handles it under its own privacy policy: OpenAI for ChatGPT (<a href="https://openai.com/policies/privacy-policy" className="text-amber-600 underline" target="_blank" rel="noopener noreferrer">OpenAI&apos;s Privacy Policy</a>), Anthropic for Claude (<a href="https://www.anthropic.com/legal/privacy" className="text-amber-600 underline" target="_blank" rel="noopener noreferrer">Anthropic&apos;s Privacy Policy</a>). We don&apos;t sell it or share it with anyone else.</p>
        <p><strong>What we keep.</strong> We keep a record that you connected the app, with its name and the date, and its sign-in, until you disconnect it. We don&apos;t see or keep your conversations with the assistant, and we don&apos;t keep a copy of what it reads. Changes it makes on your behalf are saved to your account like changes you make yourself.</p>
        <p><strong>Your controls.</strong> Disconnect an assistant any time in <Link href="/account#connected-apps" className="text-amber-600 underline">Account › Connected apps</Link>, and it loses access straight away. Deleting your account removes these records along with your other data.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">7. Your choices</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Edit your profile, or leave fields empty, in <Link href="/account" className="text-amber-600 underline">Account settings</Link>.</li>
          <li>Choose which emails and push notifications you get in <Link href="/account#notifications" className="text-amber-600 underline">Account settings</Link>, and unsubscribe from our mailing list with the link in any email.</li>
          <li>Disconnect AI assistants in <Link href="/account#connected-apps" className="text-amber-600 underline">Account › Connected apps</Link>.</li>
          <li>Delete your account at any time.</li>
          <li>Ask us for a copy of your data, or to correct it, by emailing <a href="mailto:music@singjam.org" className="text-amber-600 underline">music@singjam.org</a>.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">8. Cookies</h2>
        <p>We use a cookie to keep you signed in. Stripe uses cookies on the payment form to prevent fraud, and the Spotify and YouTube players may set their own. We don&apos;t use tracking or advertising cookies.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">9. Children</h2>
        <p>You must be at least 13 to use SingJam. If you think a child under 13 has an account, email us and we&apos;ll delete it.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">10. Changes to this policy</h2>
        <p>If we change this policy, we&apos;ll update the date at the top. If the change is significant, we&apos;ll tell you by email or in the app.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">11. Contact</h2>
        <p>Questions about this policy or your data? Email us at <a href="mailto:music@singjam.org" className="text-amber-600 underline">music@singjam.org</a>.</p>
      </section>

    </div>
  );
}
