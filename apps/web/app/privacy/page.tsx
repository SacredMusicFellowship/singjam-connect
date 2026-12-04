import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-6 text-sm text-zinc-700">
      <h1 className="text-2xl font-semibold text-zinc-900">Privacy Policy</h1>
      <p className="text-zinc-500">Last updated: December 3, 2026</p>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">1. What we collect</h2>
        <p>When you sign in with Google, we receive your name, email address, and profile photo. We also store the songs you add to your repertoire, your profile information (instrument, voice type, location), and any jams you post or join.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">2. How we use it</h2>
        <p>Your information is used solely to operate SingJam — to show your profile to other musicians, match you with jam partners based on shared repertoire, and let you manage your own account. We do not sell your data or use it for advertising.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">3. Who can see your information</h2>
        <p>Your name, profile photo, and repertoire are visible to other signed-in users of SingJam. Your email address is never shown publicly. Public jam listings you post are visible to all logged-in users. Private jam listings are only visible to users you invite.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">4. Data storage</h2>
        <p>Your data is stored securely using Supabase (PostgreSQL), hosted on infrastructure provided by Supabase, Inc. We retain your data for as long as your account is active. You can delete your account at any time from your profile settings, which will permanently remove your personal data.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">5. Cookies</h2>
        <p>We use a session cookie to keep you signed in. No third-party tracking or advertising cookies are used.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">6. Third-party services</h2>
        <p>We use Google OAuth for authentication. Please refer to <a href="https://policies.google.com/privacy" className="text-amber-600 underline" target="_blank" rel="noopener noreferrer">Google's Privacy Policy</a> for details on how Google handles your data during sign-in.</p>
      </section>

      <section id="connected-apps" className="scroll-mt-20 space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">7. AI assistants you connect (ChatGPT, Claude)</h2>
        <p>You can connect your SingJam account to an AI assistant such as ChatGPT or Claude. Nothing is shared with one unless you connect it yourself and choose Allow.</p>
        <p><strong>What it can reach.</strong> A connected assistant acts as you and sees only what you can see on SingJam: your repertoire, notes and sets, the song library, the jams you&apos;re hosting or going to and the public ones, and the names of other members as SingJam already shows them to you. It can add songs that are already on SingJam to your repertoire and sets, change your keys, notes and set order, RSVP to free jams and answer your jam invites. SingJam never gives it email addresses, tickets, payments or your notifications, and it can&apos;t add songs to SingJam, buy tickets, contact other people or change your account. <Link href="/assistants" className="text-amber-600 underline">See the full list</Link>.</p>
        <p><strong>Why.</strong> Only to answer what you ask the assistant, such as planning a set list or updating your repertoire.</p>
        <p><strong>Who receives it.</strong> What the assistant reads from SingJam goes to the company that runs it, and that company handles it under its own privacy policy: OpenAI for ChatGPT (<a href="https://openai.com/policies/privacy-policy" className="text-amber-600 underline" target="_blank" rel="noopener noreferrer">OpenAI&apos;s Privacy Policy</a>), Anthropic for Claude (<a href="https://www.anthropic.com/legal/privacy" className="text-amber-600 underline" target="_blank" rel="noopener noreferrer">Anthropic&apos;s Privacy Policy</a>). We don&apos;t sell it or share it with anyone else.</p>
        <p><strong>What we keep.</strong> We keep a record that you connected the app, with its name and the date, and its sign-in, until you disconnect it. We don&apos;t see or keep your conversations with the assistant, and we don&apos;t keep a copy of what it reads. Changes it makes on your behalf are saved to your account like changes you make yourself.</p>
        <p><strong>Your controls.</strong> Disconnect an assistant any time in <Link href="/account#connected-apps" className="text-amber-600 underline">Account › Connected apps</Link>, and it loses access straight away. Deleting your account removes these records along with your other data.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-zinc-900">8. Contact</h2>
        <p>Questions about this policy? Email us at <a href="mailto:music@singjam.org" className="text-amber-600 underline">music@singjam.org</a>.</p>
      </section>
    </div>
  );
}
