import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy — THE VELVET SYNDICATE',
  description: 'How The Velvet Syndicate collects, uses, and protects your information.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col velvet-surface text-[#EAE0E0]">
      <header className="max-w-3xl w-full mx-auto px-5 py-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#A88B64] hover:text-[#E0C097] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to The Velvet Syndicate
        </Link>
        <span className="text-[10px] uppercase tracking-[0.26em] text-[#A88B64]">
          Updated Nov 2026
        </span>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-5 pb-16 space-y-8">
        <div className="space-y-3 border-b velvet-hairline pb-6">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#A88B64]">
            THE VELVET SYNDICATE
          </p>
          <h1 className="font-display text-3xl sm:text-4xl tracking-[0.14em] text-[#E0C097]">
            PRIVACY POLICY
          </h1>
          <p className="text-sm text-[#A88B64] leading-relaxed">
            This Privacy Policy explains what information The Velvet Syndicate
            (thevelvetsyndicate.app) collects when you host or join a game, how we use it, and your
            choices regarding your data.
          </p>
        </div>

        <section className="space-y-2.5">
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            1. Information We Collect
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-[#E0C097]/85 leading-relaxed">
            <li>
              <strong className="text-[#E0C097]">Google Account Information (Optional):</strong> If
              you choose to sign in with Google to save match history or host rooms across devices,
              we receive your basic Google profile information—specifically your email address,
              display name, and profile avatar. We do not request access to your Google Drive,
              contacts, calendar, or emails.
            </li>
            <li>
              <strong className="text-[#E0C097]">Guest Play Data:</strong> Players joining a live
              room by room code or QR code do not need an account. We only store the temporary
              display name you choose for that session and your in-game actions (such as votes and
              night actions) so the game can run.
            </li>
            <li>
              <strong className="text-[#E0C097]">Match History &amp; Issue Reports:</strong> Signed-in
              hosts may sync recent tabletop match logs for convenience, and any user may optionally
              submit an issue report containing the notes they choose to share.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            2. How We Use Information
          </h2>
          <p className="text-sm text-[#E0C097]/85 leading-relaxed">
            We use your information strictly to operate The Velvet Syndicate: authenticating your
            account, running live multi-device rooms, syncing your recent match history, and
            diagnosing bugs you report. We do not sell your personal information, run third-party
            advertising trackers, or share your Google account data with third parties except the
            essential cloud infrastructure required to host the game and process authentication.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            3. Google User Data &amp; Limited Use
          </h2>
          <p className="text-sm text-[#E0C097]/85 leading-relaxed">
            Our use of information received from Google sign-in is limited strictly to
            authenticating you into The Velvet Syndicate and displaying your name or email inside
            your account panel. You can revoke access at any time from your Google Account
            permissions page.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            4. Data Retention &amp; Deletion
          </h2>
          <p className="text-sm text-[#E0C097]/85 leading-relaxed">
            Active room sessions and synced tabletop match logs are kept only as needed to support
            gameplay and short-term match history. You can sign out at any time, and you may
            request deletion of your account and associated data by contacting us through the
            in-app Issue Reporter on the home page.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            5. Changes to This Policy
          </h2>
          <p className="text-sm text-[#E0C097]/85 leading-relaxed">
            We may update this Privacy Policy as the game evolves. Any updates will be posted on
            this page with a revised date at the top.
          </p>
        </section>

        <div className="pt-6 border-t velvet-hairline flex items-center justify-between text-xs text-[#A88B64]">
          <Link href="/" className="hover:text-[#E0C097] transition">
            Home
          </Link>
          <Link href="/terms" className="hover:text-[#E0C097] transition">
            Terms of Service
          </Link>
        </div>
      </main>
    </div>
  );
}
