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
  Crown,
  Eye,
  Flag,
  Flame,
  Gavel,
  KeyRound,
  Moon,
  Shield,
  Smartphone,
  Sparkles,
  Tablet,
  Users,
} from 'lucide-react';

const ACTS = [
  {
    act: 'ACT I',
    title: 'BREAK THE WAX SEAL',
    icon: Shield,
    tone: 'text-[#F3DDBB] border-[#E0C097]/35 bg-[#E0C097]/8',
    copy: 'Every guest receives a classified dossier on their phone or across the table. Some belong to Town. A hidden few wear the Syndicate’s signet. One or two answer to nobody at all.',
  },
  {
    act: 'ACT II',
    title: 'KNIVES IN THE DARK',
    icon: Moon,
    tone: 'text-[#F09A9B] border-[#8F2426]/55 bg-[#8F2426]/14',
    copy: 'The lights go out. Poisons slip into glasses, rooms get swapped, investigators chase shadows, and a midnight contract is signed before sunrise.',
  },
  {
    act: 'ACT III',
    title: 'BLOOD ON THE TABLE',
    icon: Gavel,
    tone: 'text-[#9CC2E8] border-[#3D6085]/55 bg-[#3D6085]/14',
    copy: 'The Midnight Gazette breaks at dawn. Accuse, bluff, manipulate, and read every hesitation across the table—before the gavel falls on the wrong guest.',
  },
] as const;

const BUILT_FOR = [
  {
    icon: Crown,
    label: 'Party Organizers',
    detail: 'Turn 10–20 person house parties, club nights, and retreats into a full noir production in 60 seconds.',
  },
  {
    icon: Flame,
    label: 'Game Hosts',
    detail: 'Auto-balanced casts, live seating ring, silent narrator scripts, and zero manual tallying errors.',
  },
  {
    icon: Users,
    label: 'Large Groups',
    detail: 'Zero-signup QR code join on every phone, shoulder-surf-proof wax seals, and instant private clues.',
  },
] as const;

export default function LandingPage() {
  const [codexTarget, setCodexTarget] = useState<CodexTarget>(null);
  const [issueOpen, setIssueOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Minimal Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#070606]/85 backdrop-blur-md border-b velvet-hairline">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#E0C097]/40 shrink-0 shadow-md">
              <Image
                src="/logo.png"
                alt="The Velvet Syndicate"
                width={32}
                height={32}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="font-display text-xs sm:text-sm tracking-[0.2em] text-[#F3DDBB] truncate">
                THE VELVET SYNDICATE
              </p>
              <p className="hidden sm:block text-[9px] uppercase tracking-[0.28em] text-[#A88B64]">
                EST. AFTER DARK · PRIVATE MEMBERS ONLY
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/join"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[#8F2426]/60 bg-[#8F2426]/15 text-xs text-[#F3DDBB] hover:bg-[#8F2426]/30 transition"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#F09A9B]" />
              <span>Join Room</span>
            </Link>
            <button
              type="button"
              onClick={() => setCodexTarget('browse')}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[#E0C097]/30 bg-[#141210]/85 text-xs text-[#F3DDBB] hover:border-[#E0C097]/70 active:scale-[0.97] transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#E0C097]" />
              <span>Role Codex</span>
            </button>
            <button
              type="button"
              onClick={() => setIssueOpen(true)}
              className="p-2 min-w-[38px] min-h-[38px] rounded-xl border velvet-hairline bg-[#141210]/85 text-[#A88B64] hover:text-[#E0C097] flex items-center justify-center active:scale-[0.97] transition"
              title="Report an Issue"
              aria-label="Report an Issue"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-12 space-y-12 sm:space-y-16">
        {/* ── HERO STAGE: STEP THROUGH THE VELVET CURTAIN ── */}
        <section className="flex flex-col items-center text-center space-y-6">
          <div className="relative">
            <div className="absolute -inset-6 rounded-full bg-radial from-[#8F2426]/40 via-[#E0C097]/15 to-transparent blur-2xl pointer-events-none" />
            <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border border-[#E0C097]/50 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
              <Image
                src="/logo.png"
                alt="The Velvet Syndicate Crest"
                width={144}
                height={144}
                priority
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-3 max-w-3xl">
            <p className="text-[10px] sm:text-xs uppercase tracking-[0.36em] text-[#F09A9B]">
              DECEIT · MANIPULATION · COLD BLOOD
            </p>
            <h1 className="font-display text-3xl sm:text-6xl lg:text-[4.25rem] tracking-[0.14em] text-[#F3DDBB] leading-[1.08]">
              THE VELVET SYNDICATE
            </h1>
            <div className="w-32 h-px bg-gradient-to-r from-transparent via-[#E0C097]/85 to-transparent mx-auto" />
            <p className="font-serif-quote italic text-xl sm:text-3xl text-[#E0C097]/90 leading-snug">
              “An invitation to belong. A temptation to betray.”
            </p>
            <p className="text-xs sm:text-sm text-[#A88B64] max-w-xl mx-auto leading-relaxed pt-1">
              A live social-deduction stage for house parties, game hosts, and large groups—where
              every smile hides an alibi and one wrong vote hands the room to the killers.
            </p>
          </div>

          {/* Proof Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono-code text-[#E0C097]/90">
            <span className="px-3 py-1 rounded-full bg-[#14110F] border velvet-hairline">
              4–20 GUESTS
            </span>
            <span className="px-3 py-1 rounded-full bg-[#14110F] border velvet-hairline">
              39 SECRET ROLES
            </span>
            <span className="px-3 py-1 rounded-full bg-[#14110F] border velvet-hairline">
              ZERO PLAYER SIGNUP
            </span>
          </div>

          {/* Immediate Action Bar */}
          <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Link
              href="/grimoire"
              className="py-4 px-5 min-h-[52px] rounded-xl bg-gradient-to-r from-[#8F2426] to-[#b02b2e] hover:from-[#a52a2d] hover:to-[#c23438] text-[#F3DDBB] font-display text-xs font-semibold tracking-[0.2em] uppercase flex items-center justify-center gap-2 shadow-[0_12px_34px_rgba(143,36,38,0.5)] active:scale-[0.98] transition"
            >
              <Tablet className="w-4 h-4" /> Open Grimoire <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/room/host"
              className="py-4 px-5 min-h-[52px] rounded-xl bg-[#E0C097] hover:bg-[#f3ddbb] text-[#070606] font-display text-xs font-semibold tracking-[0.18em] uppercase flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(224,192,151,0.22)] active:scale-[0.98] transition"
            >
              <Smartphone className="w-4 h-4" /> Host Live Room <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <Link
            href="/join"
            className="inline-flex items-center gap-2 text-xs text-[#E0C097]/85 hover:text-[#F3DDBB] py-1.5 px-3 rounded-lg hover:bg-white/5 transition"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#F09A9B]" />
            <span>Joining a host’s table? Enter 4-letter Room Code →</span>
          </Link>
        </section>

        {/* ── HOW TONIGHT UNFOLDS: 3-ACT NOIR STORYLINE ── */}
        <section className="space-y-5">
          <div className="text-center space-y-1.5">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#A88B64]">
              THE RITUAL OF THE TABLE
            </p>
            <h2 className="font-display text-xl sm:text-2xl tracking-[0.16em] text-[#F3DDBB]">
              HOW TONIGHT UNFOLDS
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
            {ACTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.act}
                  className="velvet-card rounded-2xl p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-mono-code uppercase tracking-widest ${item.tone}`}
                      >
                        <Icon className="w-3.5 h-3.5" /> {item.act}
                      </span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg tracking-[0.14em] text-[#F3DDBB]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#E0C097]/75 leading-relaxed">
                      {item.copy}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── TWO WAYS TO RUN THE ROOM ── */}
        <section className="space-y-5">
          <div className="text-center space-y-1.5">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#A88B64]">
              CHOOSE YOUR STAGE
            </p>
            <h2 className="font-display text-xl sm:text-2xl tracking-[0.16em] text-[#F3DDBB]">
              TWO WAYS TO PLAY
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 text-left">
            <div className="velvet-card-crimson rounded-2xl p-5 sm:p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-[#F09A9B]">
                    <Tablet className="w-3.5 h-3.5" /> MODE A · SINGLE DEVICE
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#2D6A4F]/25 border border-[#2D6A4F]/70 text-[10px] uppercase tracking-wider text-[#86D3AE]">
                    Zero Wi-Fi Needed
                  </span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl tracking-wider text-[#F3DDBB]">
                  THE VELVET GRIMOIRE
                </h3>
                <p className="text-xs sm:text-sm text-[#E0C097]/80 leading-relaxed">
                  One Host phone or tablet runs the entire living room. Pass the device around for
                  shoulder-surf-proof wax seal reveals, then lead the room with an interactive
                  seating ring, noir host scripts, and Midnight Gazette headlines.
                </p>
              </div>
              <Link
                href="/grimoire"
                className="w-full py-3.5 px-5 min-h-[48px] rounded-xl bg-gradient-to-r from-[#8F2426] to-[#b02b2e] hover:from-[#a52a2d] hover:to-[#c23438] text-[#F3DDBB] font-display text-xs font-semibold tracking-[0.2em] uppercase flex items-center justify-center gap-2 active:scale-[0.98] transition"
              >
                Launch Tabletop Grimoire <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="velvet-card-gold rounded-2xl p-5 sm:p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-[#E0C097]">
                    <Smartphone className="w-3.5 h-3.5" /> MODE B · MULTI-DEVICE
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E0C097]/15 border border-[#E0C097]/40 text-[10px] uppercase tracking-wider text-[#F3DDBB]">
                    Up to 20 Phones
                  </span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl tracking-wider text-[#F3DDBB]">
                  LIVE ROOM COMMAND DECK
                </h3>
                <p className="text-xs sm:text-sm text-[#E0C097]/80 leading-relaxed">
                  Project the QR code or read the 4-letter Room Code aloud. Guests join in seconds
                  with no account, lock in midnight targets silently on their own phones, and vote
                  live when accusations fly.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/room/host"
                  className="py-3.5 px-4 min-h-[48px] rounded-xl bg-[#E0C097] hover:bg-[#f3ddbb] text-[#070606] font-display text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
                >
                  Host Room <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/join"
                  className="py-3.5 px-4 min-h-[48px] rounded-xl border border-[#E0C097]/45 hover:bg-[#E0C097]/12 text-[#F3DDBB] font-display text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
                >
                  Join Code <KeyRound className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── ROLE DOSSIER PREVIEW STRIP ── */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#A88B64] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#E0C097]" /> MEET THE SUSPECTS (39 ROLES)
            </p>
            <button
              type="button"
              onClick={() => setCodexTarget('browse')}
              className="inline-flex items-center gap-1 text-xs text-[#E0C097] hover:text-[#F3DDBB] transition"
            >
              <Eye className="w-3.5 h-3.5" /> Browse Full Codex →
            </button>
          </div>
          <div className="flex sm:flex-wrap sm:justify-center gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x">
            {(
              [
                { id: 'godfather', emblem: 'signet', faction: 'syndicate', label: 'Godfather' },
                { id: 'poisoner', emblem: 'vial', faction: 'syndicate', label: 'Poisoner' },
                { id: 'janitor', emblem: 'broom', faction: 'syndicate', label: 'Janitor' },
                { id: 'detective', emblem: 'eye', faction: 'town', label: 'Detective' },
                { id: 'doctor', emblem: 'caduceus', faction: 'town', label: 'Doctor' },
                { id: 'magistrate', emblem: 'gavel', faction: 'town', label: 'Magistrate' },
                { id: 'deluded', emblem: 'cracked_goblet', faction: 'town', label: 'Deluded' },
                { id: 'jester', emblem: 'jester_cap', faction: 'neutral', label: 'Jester' },
                { id: 'arsonist', emblem: 'flame', faction: 'neutral', label: 'Arsonist' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCodexTarget(item.id)}
                className="snap-start shrink-0 inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#120f0d] border velvet-hairline hover:border-[#E0C097]/70 hover:bg-[#1a1512] text-xs text-[#F3DDBB] active:scale-[0.97] transition"
              >
                <RoleEmblem emblem={item.emblem} faction={item.faction} size={17} />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* ── BUILT FOR ORGANIZERS, HOSTS & LARGE GROUPS ── */}
        <section className="velvet-card rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b velvet-hairline pb-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#A88B64]">
                DESIGNED FOR LIVE TABLES
              </p>
              <h2 className="font-display text-lg sm:text-xl tracking-[0.14em] text-[#F3DDBB]">
                BUILT FOR EVERY ROOM
              </h2>
            </div>
            <span className="font-serif-quote italic text-sm text-[#A88B64]">
              “Balanced by math. Driven by paranoia.”
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            {BUILT_FOR.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.label} className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-[#F3DDBB]">
                    <Icon className="w-4 h-4 text-[#E0C097]" />
                    <h3 className="font-display text-sm tracking-wider uppercase">{b.label}</h3>
                  </div>
                  <p className="text-xs text-[#A88B64] leading-relaxed">{b.detail}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── OPTIONAL HOST ACCOUNT PANEL ── */}
        <section className="w-full max-w-2xl mx-auto">
          <HostAuthPanel />
        </section>
      </main>

      <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 mt-2 border-t velvet-hairline flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#A88B64] pb-safe">
        <span className="font-display uppercase tracking-[0.22em]">THE VELVET SYNDICATE</span>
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
