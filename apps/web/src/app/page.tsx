'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { RoleEmblem } from '@/components/RoleEmblem';
import { RoleCodexModal, type CodexTarget } from '@/components/RoleCodexModal';
import { IssueReporterModal } from '@/components/IssueReporterModal';
import { HostAuthPanel } from '@/components/HostAuthPanel';
import {
  ArrowRight,
  BookOpen,
  Flag,
  KeyRound,
  Smartphone,
  Sparkles,
  Tablet,
} from 'lucide-react';

export default function LandingPage() {
  const [codexTarget, setCodexTarget] = useState<CodexTarget>(null);
  const [issueOpen, setIssueOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Mobile-First Minimal Header */}
      <header className="sticky top-0 z-30 bg-[#0b0a09]/85 backdrop-blur-md border-b velvet-hairline">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#E0C097]/35 shrink-0 shadow-md">
              <Image
                src="/logo.png"
                alt="The Velvet Syndicate"
                width={32}
                height={32}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="font-display text-xs sm:text-sm tracking-[0.2em] text-[#E0C097] truncate">
                THE VELVET SYNDICATE
              </p>
              <p className="hidden sm:block text-[9px] uppercase tracking-[0.28em] text-[#A88B64]">
                EST. AFTER DARK · PRIVATE MEMBERS ONLY
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCodexTarget('browse')}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[#E0C097]/30 bg-[#141210]/80 text-xs text-[#E0C097] hover:border-[#E0C097]/70 hover:bg-[#E0C097]/10 active:scale-[0.98] transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#E0C097]" />
              <span>Role Codex</span>
            </button>
            <button
              type="button"
              onClick={() => setIssueOpen(true)}
              className="p-2 min-w-[38px] min-h-[38px] rounded-xl border velvet-hairline bg-[#141210]/80 text-[#A88B64] hover:text-[#E0C097] flex items-center justify-center active:scale-[0.98] transition"
              title="Report an Issue"
              aria-label="Report an Issue"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-12 pb-10 flex flex-col items-center text-center space-y-7 sm:space-y-10">
        {/* Dramatic Noir Crest Hero */}
        <section className="space-y-4 max-w-3xl flex flex-col items-center">
          <div className="relative">
            <div className="absolute -inset-3 rounded-3xl bg-gradient-to-b from-[#8F2426]/35 via-[#E0C097]/15 to-transparent blur-2xl pointer-events-none" />
            <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border border-[#E0C097]/45 shadow-[0_18px_50px_rgba(0,0,0,0.75)]">
              <Image
                src="/logo.png"
                alt="The Velvet Syndicate Crest"
                width={128}
                height={128}
                priority
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.34em] text-[#A88B64]">
              A GAME OF DECEIT · DECADENCE · DISTRUST
            </p>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl tracking-[0.15em] text-[#F2DAB5] leading-tight">
              THE VELVET SYNDICATE
            </h1>
            <div className="w-28 h-px bg-gradient-to-r from-transparent via-[#E0C097]/80 to-transparent mx-auto" />
            <p className="font-serif-quote italic text-lg sm:text-2xl text-[#E0C097]/85">
              “An invitation to belong. A temptation to betray.”
            </p>
          </div>
        </section>

        {/* Dual-Mode Play Architecture Cards — Front & Center on Mobile */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 w-full text-left">
          {/* Mode A: Single Device Tabletop */}
          <div className="velvet-card-crimson rounded-2xl p-5 sm:p-6 space-y-4 flex flex-col justify-between transition hover:border-[#b83235]/80">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-[#F09A9B]">
                  <Tablet className="w-3.5 h-3.5" /> MODE A · SINGLE DEVICE
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#2D6A4F]/25 border border-[#2D6A4F]/70 text-[10px] uppercase tracking-wider text-[#86D3AE]">
                  Pass &amp; Play
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl tracking-wider text-[#F2DAB5]">
                THE VELVET GRIMOIRE
              </h2>
              <p className="text-xs sm:text-sm text-[#E0C097]/75 leading-relaxed">
                Run an in-person party from one Host phone or tablet. Auto-balanced scripts,
                hold-to-peek wax seal reveals, live seating ring, guided night script, and
                morning headlines.
              </p>
            </div>

            <Link
              href="/grimoire"
              className="w-full py-3.5 px-5 min-h-[48px] rounded-xl bg-gradient-to-r from-[#8F2426] to-[#a82b2e] hover:from-[#a42c2e] hover:to-[#bc3538] text-[#F2DAB5] font-display text-xs font-semibold tracking-[0.22em] uppercase flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(143,36,38,0.45)] active:scale-[0.99] transition"
            >
              Enter The Grimoire <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mode B: Multi-Device Live Room */}
          <div className="velvet-card-gold rounded-2xl p-5 sm:p-6 space-y-4 flex flex-col justify-between transition hover:border-[#E0C097]/70">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-[#E0C097]">
                  <Smartphone className="w-3.5 h-3.5" /> MODE B · MULTI-DEVICE
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#E0C097]/15 border border-[#E0C097]/40 text-[10px] uppercase tracking-wider text-[#F2DAB5]">
                  Live Phones
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl tracking-wider text-[#F2DAB5]">
                LIVE ROOM COMMAND DECK
              </h2>
              <p className="text-xs sm:text-sm text-[#E0C097]/75 leading-relaxed">
                Everyone plays on their own phone—scan a QR code or enter a 4-letter Room Code
                with zero signup. Each guest gets a private role dossier, secret clues, and live
                voting ballot.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/room/host"
                className="py-3.5 px-4 min-h-[48px] rounded-xl bg-[#E0C097] hover:bg-[#f0d6b0] text-[#0b0a09] font-display text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-1.5 shadow-[0_8px_22px_rgba(224,192,151,0.22)] active:scale-[0.99] transition"
              >
                Host Room <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/join"
                className="py-3.5 px-4 min-h-[48px] rounded-xl border border-[#E0C097]/45 hover:bg-[#E0C097]/12 text-[#F2DAB5] font-display text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-1.5 active:scale-[0.99] transition"
              >
                Join Code <KeyRound className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Role Emblem Showcase Strip — Swipeable Carousel on Mobile */}
        <section className="w-full space-y-3">
          <div className="flex items-center justify-between sm:justify-center gap-2 px-1">
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#A88B64] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#E0C097]" /> 39 ROLES ACROSS 3 TIERS
            </p>
            <button
              type="button"
              onClick={() => setCodexTarget('browse')}
              className="sm:hidden text-[11px] text-[#E0C097] underline underline-offset-4"
            >
              View All →
            </button>
          </div>
          <div className="flex sm:flex-wrap sm:justify-center gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x">
            {(
              [
                { id: 'godfather', emblem: 'signet', faction: 'syndicate', label: 'Godfather' },
                { id: 'detective', emblem: 'eye', faction: 'town', label: 'Detective' },
                { id: 'doctor', emblem: 'caduceus', faction: 'town', label: 'Doctor' },
                { id: 'magistrate', emblem: 'gavel', faction: 'town', label: 'Magistrate' },
                { id: 'poisoner', emblem: 'vial', faction: 'syndicate', label: 'Poisoner' },
                { id: 'deluded', emblem: 'cracked_goblet', faction: 'town', label: 'Deluded' },
                { id: 'jester', emblem: 'jester_cap', faction: 'neutral', label: 'Jester' },
                { id: 'arsonist', emblem: 'flame', faction: 'neutral', label: 'Arsonist' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCodexTarget(item.id)}
                className="snap-start shrink-0 inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#141210]/90 border velvet-hairline hover:border-[#E0C097]/65 hover:bg-[#1a1613] text-xs text-[#E0C097] active:scale-[0.97] transition"
              >
                <RoleEmblem emblem={item.emblem} faction={item.faction} size={17} />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Member Account Panel (Optional Sign-In for Saved Rosters & Match History) */}
        <section className="w-full max-w-2xl pt-1">
          <HostAuthPanel />
        </section>
      </main>

      <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 mt-2 border-t velvet-hairline flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#A88B64] pb-safe">
        <span className="uppercase tracking-[0.2em]">THE VELVET SYNDICATE</span>
        <div className="flex items-center gap-5">
          <Link href="/privacy" className="hover:text-[#E0C097] transition">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-[#E0C097] transition">
            Terms of Service
          </Link>
        </div>
      </footer>

      <RoleCodexModal
        roleId={codexTarget}
        onSelectRole={(id) => setCodexTarget(id)}
        onClose={() => setCodexTarget(null)}
      />
      <IssueReporterModal
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        phase="landing"
        consoleErrors={[]}
      />
    </div>
  );
}
