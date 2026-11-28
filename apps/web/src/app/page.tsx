'use client';

import Link from 'next/link';
import { useState } from 'react';
import { RoleEmblem } from '@/components/RoleEmblem';
import { RoleCodexModal } from '@/components/RoleCodexModal';
import { IssueReporterModal } from '@/components/IssueReporterModal';
import { HostAuthPanel } from '@/components/HostAuthPanel';
import type { RoleId } from '@velvet/engine';
import { ArrowRight, BookOpen, Flag, KeyRound, Smartphone, Sparkles, Tablet } from 'lucide-react';

export default function LandingPage() {
  const [codexRole, setCodexRole] = useState<RoleId | null>(null);
  const [issueOpen, setIssueOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Minimal Header */}
      <header className="max-w-6xl w-full mx-auto px-5 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <RoleEmblem emblem="signet" faction="syndicate" size={22} />
          <span className="text-[10px] uppercase tracking-[0.3em] text-[#A88B64]">
            EST. AFTER DARK · PRIVATE MEMBERS ONLY
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCodexRole('godfather')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border velvet-hairline text-xs text-[#A88B64] hover:text-[#E0C097]"
          >
            <BookOpen className="w-3.5 h-3.5" /> Role Codex
          </button>
          <button
            type="button"
            onClick={() => setIssueOpen(true)}
            className="p-2 rounded-lg border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
            title="Report an Issue"
            aria-label="Report an Issue"
          >
            <Flag className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-5 py-8 sm:py-12 flex flex-col items-center text-center space-y-8">
        <div className="space-y-4 max-w-3xl">
          <p className="text-[11px] uppercase tracking-[0.36em] text-[#A88B64]">
            A GAME OF DECEIT · DECADENCE · DISTRUST
          </p>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl tracking-[0.16em] text-[#E0C097] leading-tight">
            THE VELVET SYNDICATE
          </h1>
          <div className="w-32 h-px bg-gradient-to-r from-transparent via-[#A88B64] to-transparent mx-auto" />
          <p className="font-serif-quote italic text-xl sm:text-2xl text-[#E0C097]/85">
            “An invitation to belong. A temptation to betray.”
          </p>
        </div>

        {/* Host Login Directly on the First Page */}
        <div className="w-full max-w-2xl">
          <HostAuthPanel />
        </div>

        {/* Dual-Mode Play Architecture Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full text-left">
          {/* Mode A: Tabletop */}
          <div className="velvet-card rounded-2xl p-6 space-y-4 border border-[#E0C097]/35 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.26em] text-[#E0C097]">
                  <Tablet className="w-3.5 h-3.5" /> MODE A · SINGLE DEVICE
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#2D6A4F]/25 border border-[#2D6A4F] text-[10px] uppercase tracking-wider text-[#86D3AE]">
                  Live Now
                </span>
              </div>
              <h2 className="font-display text-2xl tracking-wider text-[#E0C097]">
                THE VELVET GRIMOIRE
              </h2>
              <p className="text-xs text-[#A88B64] leading-relaxed">
                Run an in-person party from a single Host phone or tablet. Includes auto-balanced
                lineups, private hold-to-peek role reveals, an interactive seating ring, a guided
                night script, morning news, ghost ballots, and live vote tracking.
              </p>
            </div>

            <Link
              href="/grimoire"
              className="w-full py-3.5 px-5 rounded-xl bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] font-display text-xs font-semibold tracking-[0.22em] uppercase flex items-center justify-center gap-2 transition"
            >
              Enter The Grimoire <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mode B: Multi-Device Live Room */}
          <div className="velvet-card rounded-2xl p-6 space-y-4 border border-[#A88B64]/45 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.26em] text-[#E0C097]">
                  <Smartphone className="w-3.5 h-3.5" /> MODE B · MULTI-DEVICE
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#2D6A4F]/25 border border-[#2D6A4F] text-[10px] uppercase tracking-wider text-[#86D3AE]">
                  Live Now
                </span>
              </div>
              <h2 className="font-display text-2xl tracking-wider text-[#E0C097]">
                LIVE ROOM COMMAND DECK
              </h2>
              <p className="text-xs text-[#A88B64] leading-relaxed">
                Everyone plays on their own phone—just scan a QR code or enter a 4-letter Room Code
                with no signup required. Each guest sees only their own secret role, private clues,
                and live voting card.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/room/host"
                className="py-3.5 px-4 rounded-xl bg-[#E0C097] hover:bg-[#ebd1ad] text-[#0E0D0B] font-display text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-1.5 transition"
              >
                Host Room <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/join"
                className="py-3.5 px-4 rounded-xl border border-[#E0C097]/45 hover:bg-[#E0C097]/10 text-[#E0C097] font-display text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-1.5 transition"
              >
                Join Code <KeyRound className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Role Emblem Showcase Strip */}
        <div className="w-full pt-4 space-y-3">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#A88B64] flex items-center justify-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#E0C097]" /> 39 UNIQUE ROLES ACROSS 3 TIERS — TAP ANY EMBLEM
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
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
                onClick={() => setCodexRole(item.id)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#141210] border velvet-hairline hover:border-[#E0C097]/60 text-xs text-[#E0C097] transition"
              >
                <RoleEmblem emblem={item.emblem} faction={item.faction} size={16} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto px-5 py-6 mt-4 border-t velvet-hairline flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#A88B64]">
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
        roleId={codexRole}
        onSelectRole={(id) => setCodexRole(id)}
        onClose={() => setCodexRole(null)}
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
