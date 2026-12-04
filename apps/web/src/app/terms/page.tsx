import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service — THE VELVET SYNDICATE',
  description: 'Terms of Service for playing The Velvet Syndicate.',
};

export default function TermsOfServicePage() {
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
            TERMS OF SERVICE
          </h1>
          <p className="text-sm text-[#A88B64] leading-relaxed">
            By accessing or playing The Velvet Syndicate (thevelvetsyndicate.app), you agree to
            these simple terms.
          </p>
        </div>

        <section className="space-y-2.5">
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            1. Free Party Game Use
          </h2>
          <p className="text-sm text-[#E0C097]/85 leading-relaxed">
            The Velvet Syndicate is a free social deduction web application intended for personal,
            non-commercial entertainment with friends and groups.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            2. Acceptable Conduct
          </h2>
          <p className="text-sm text-[#E0C097]/85 leading-relaxed">
            You agree not to abuse, disrupt, or attempt to interfere with live rooms, other
            players&apos; sessions, or the underlying service. Please choose respectful display
            names when joining shared rooms.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            3. Service Availability
          </h2>
          <p className="text-sm text-[#E0C097]/85 leading-relaxed">
            The Velvet Syndicate is provided &ldquo;as is&rdquo; without warranties of uninterrupted
            uptime. Temporary game rooms and synced match logs may be cleared periodically.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            4. Privacy
          </h2>
          <p className="text-sm text-[#E0C097]/85 leading-relaxed">
            Your use of the service is also governed by our{' '}
            <Link href="/privacy" className="underline text-[#E0C097] hover:text-white">
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <div className="pt-6 border-t velvet-hairline flex items-center justify-between text-xs text-[#A88B64]">
          <Link href="/" className="hover:text-[#E0C097] transition">
            Home
          </Link>
          <Link href="/privacy" className="hover:text-[#E0C097] transition">
            Privacy Policy
          </Link>
        </div>
      </main>
    </div>
  );
}
