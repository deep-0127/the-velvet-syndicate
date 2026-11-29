'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Faction, RoleId } from '@velvet/engine';
import { RoleEmblem } from '@/components/RoleEmblem';
import { RoleCodexModal, type CodexTarget } from '@/components/RoleCodexModal';
import { IssueReporterModal } from '@/components/IssueReporterModal';
import { HostAuthPanel } from '@/components/HostAuthPanel';
import { openCommandMenu } from '@/components/CommandMenu';
import { VELVET_CREST_BLUR } from '@/lib/blurPlaceholders';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Command,
  Crown,
  Fingerprint,
  Flag,
  Flame,
  Gavel,
  History,
  KeyRound,
  LockOpen,
  Moon,
  Newspaper,
  Scale,
  Smartphone,
  Tablet,
  Users,
} from 'lucide-react';

const BUILT_FOR = [
  {
    icon: Crown,
    eyebrow: 'PARTY ORGANIZERS',
    title: 'House Parties & Soirées',
    copy: 'Turn any dinner, birthday, or late-night gathering into a tense parlor thriller in under 60 seconds. Zero downloads, zero setup friction.',
    metaLeft: '4–12 GUESTS',
    metaRight: 'INSTANT SETUP',
  },
  {
    icon: Flame,
    eyebrow: 'GAME HOSTS',
    title: 'Moderators & Event Leads',
    copy: 'Auto-balanced role scripts, cast-aware host narration, circular seating ring, and instant night resolution—no pen, paper, or missed triggers.',
    metaLeft: '39 BALANCED ROLES',
    metaRight: 'ZERO TALLY ERRORS',
  },
  {
    icon: Users,
    eyebrow: 'LARGE GROUPS',
    title: 'Offsites, Retreats & Clubs',
    copy: 'Scales cleanly up to 20 players. Guests scan one QR code to join on their own phones with private wax-seal dossiers and live tribunal voting.',
    metaLeft: 'UP TO 20 GUESTS',
    metaRight: 'ZERO SIGNUP',
  },
] as const;

const TAROT_ROLES: Array<{
  id: RoleId;
  num: string;
  faction: Faction;
  emblem: Parameters<typeof RoleEmblem>[0]['emblem'];
  badge: string;
  name: string;
  summary: string;
  footer: string;
  accent: string;
}> = [
  {
    id: 'godfather',
    num: 'NO. 01',
    faction: 'syndicate',
    emblem: 'signet',
    badge: 'SYNDICATE',
    name: 'The Godfather',
    summary:
      'Commands the Syndicate’s midnight contract and reads clean under standard Detective scrutiny.',
    footer: 'PASSIVE: UNTRACEABLE',
    accent: 'from-[#421315] via-[#261112] to-[#171212]',
  },
  {
    id: 'poisoner',
    num: 'NO. 07',
    faction: 'syndicate',
    emblem: 'vial',
    badge: 'SYNDICATE',
    name: 'The Poisoner',
    summary:
      'Slips a delayed toxin into a guest’s glass—unless cured in time, they collapse silently at dawn.',
    footer: 'ACTION: DELAYED VENOM',
    accent: 'from-[#3a1219] via-[#221114] to-[#171212]',
  },
  {
    id: 'detective',
    num: 'NO. 14',
    faction: 'town',
    emblem: 'eye',
    badge: 'TOWN',
    name: 'The Detective',
    summary:
      'Investigates one guest each night to uncover hidden Syndicate loyalties before the room turns.',
    footer: 'ACTION: PRIVATE INQUEST',
    accent: 'from-[#182738] via-[#151b24] to-[#171212]',
  },
  {
    id: 'jester',
    num: 'NO. 22',
    faction: 'neutral',
    emblem: 'jester_cap',
    badge: 'NEUTRAL',
    name: 'The Jester',
    summary:
      'Sows chaos until the table votes you out during the daytime tribunal—turning their verdict into your win.',
    footer: 'GOAL: BAIT THE GAVEL',
    accent: 'from-[#362816] via-[#221a12] to-[#171212]',
  },
  {
    id: 'arsonist',
    num: 'NO. 33',
    faction: 'neutral',
    emblem: 'flame',
    badge: 'NEUTRAL',
    name: 'The Arsonist',
    summary:
      'Quietly douses guests across multiple nights, then strikes a single match to ignite every marked seat at once.',
    footer: 'ACTION: TOTAL INFERNO',
    accent: 'from-[#441d11] via-[#241410] to-[#171212]',
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [codexTarget, setCodexTarget] = useState<CodexTarget>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState<'all' | Faction>('all');
  const [codeDigits, setCodeDigits] = useState(['', '', '', '']);
  const codeRefs = useRef<Array<HTMLInputElement | null>>([]);
  const pageRef = useRef<HTMLDivElement>(null);

  const handleHeroCodeChange = (idx: number, raw: string) => {
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) {
      setCodeDigits((prev) => {
        const next = [...prev];
        next[idx] = '';
        return next;
      });
      return;
    }
    if (clean.length > 1) {
      const chars = clean.slice(0, 4).split('');
      setCodeDigits([chars[0] ?? '', chars[1] ?? '', chars[2] ?? '', chars[3] ?? '']);
      codeRefs.current[Math.min(3, chars.length)]?.focus();
      return;
    }
    setCodeDigits((prev) => {
      const next = [...prev];
      next[idx] = clean[0] ?? '';
      return next;
    });
    if (idx < 3) codeRefs.current[idx + 1]?.focus();
  };

  const handleHeroCodeKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !codeDigits[idx] && idx > 0) {
      e.preventDefault();
      setCodeDigits((prev) => {
        const next = [...prev];
        next[idx - 1] = '';
        return next;
      });
      codeRefs.current[idx - 1]?.focus();
    } else if (e.key === 'Enter') {
      const joined = codeDigits.join('');
      router.push(joined.length === 4 ? `/join/${joined}` : '/join');
    }
  };

  const handleHeroJoinSubmit = () => {
    const joined = codeDigits.join('');
    router.push(joined.length === 4 ? `/join/${joined}` : '/join');
  };

  // Safe GSAP ScrollTrigger Choreography (guarded against reduced-motion & React Strict Mode)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let ctx: gsap.Context | undefined;
    try {
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        gsap.from('.hero-stagger', {
          y: 22,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        });

        gsap.to('.hero-spotlight', {
          y: 44,
          scale: 1.15,
          opacity: 0.35,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: 1,
          },
        });

        ScrollTrigger.batch('.reveal-card', {
          start: 'top 88%',
          interval: 0.08,
          batchMax: 3,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { y: 24, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.55,
                stagger: 0.08,
                ease: 'power3.out',
                overwrite: 'auto',
                clearProps: 'transform',
              }
            ),
          once: true,
        });
      }, pageRef);
    } catch {
      // Fail gracefully without crashing the page
    }

    return () => {
      ctx?.revert();
    };
  }, []);

  const visibleTarot =
    roleFilter === 'all' ? TAROT_ROLES : TAROT_ROLES.filter((r) => r.faction === roleFilter);

  return (
    <div ref={pageRef} className="min-h-screen flex flex-col bg-[#171212] text-[#EAE0E0]">
      {/* Sticky Obsidian & Brass Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#110D0D]/92 backdrop-blur-xl border-b border-[#E8C08C]/15 pt-safe">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full overflow-hidden ring-1 ring-[#E8C08C]/45 shrink-0">
              <Image
                src="/logo.png"
                alt="The Velvet Syndicate"
                width={36}
                height={36}
                placeholder="blur"
                blurDataURL={VELVET_CREST_BLUR}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base tracking-[0.16em] text-[#EAE0E0] uppercase truncate leading-none">
                THE VELVET SYNDICATE
              </p>
              <p className="hidden sm:block font-mono-code text-[9px] uppercase tracking-[0.22em] text-[#E8C08C]/85 mt-1">
                SOCIAL DEDUCTION PARLOR
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DEBFBD]">
            <a href="#story" className="hover:text-[#EAE0E0] transition">
              How It Plays
            </a>
            <a href="#modes" className="hover:text-[#EAE0E0] transition">
              Play Modes
            </a>
            <a href="#roles" className="hover:text-[#EAE0E0] transition">
              39 Roles
            </a>
            <a href="#gazette" className="hover:text-[#EAE0E0] transition">
              Gazette
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openCommandMenu}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-[#1F1A1A] text-xs text-[#DEBFBD] hover:text-[#EAE0E0] transition"
              aria-label="Open Command Menu"
            >
              <Command className="w-3.5 h-3.5 text-[#E8C08C]" />
              <kbd className="font-mono-code text-[10px] text-[#E8C08C]">⌘K</kbd>
            </button>
            <button
              type="button"
              onClick={() => setCodexTarget('browse')}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg bg-[#231E1E] hover:bg-[#2E2929] text-xs text-[#E8C08C] transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Codex</span>
            </button>
            <Link
              href="/grimoire"
              prefetch
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 min-h-[44px] rounded-full bg-[#7E191B] hover:bg-[#961F22] text-[#FFDDB3] text-[11px] font-semibold uppercase tracking-[0.16em] shadow-[0_0_18px_rgba(126,25,27,0.55)] active:scale-95 transition"
            >
              Host a Game
            </Link>
            <button
              type="button"
              onClick={() => setIssueOpen(true)}
              className="p-2 min-w-[44px] min-h-[44px] rounded-lg text-[#A68A88] hover:text-[#EAE0E0] flex items-center justify-center transition"
              aria-label="Report an Issue"
            >
              <Flag className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">
        {/* ── SECTION 1: CINEMA-POSTER HERO WITH INLINE 4-BOX ROOM JOIN ── */}
        <section className="hero-section relative w-full overflow-hidden bg-[#110D0D] pt-12 sm:pt-16 pb-16 sm:pb-20">
          <div className="hero-spotlight pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(232,192,140,0.14)_0%,rgba(126,25,27,0.28)_44%,rgba(17,13,13,0.96)_78%)]" />

          <div className="pointer-events-none absolute top-8 left-8 opacity-30 hidden md:block text-[#E8C08C]">
            <svg width="56" height="56" viewBox="0 0 68 68" fill="none">
              <path d="M2 2H66V12H12V66H2V2Z" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </div>
          <div className="pointer-events-none absolute top-8 right-8 opacity-30 hidden md:block text-[#E8C08C]">
            <svg width="56" height="56" viewBox="0 0 68 68" fill="none" className="rotate-90">
              <path d="M2 2H66V12H12V66H2V2Z" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </div>

          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 flex flex-col items-center text-center">
            <div className="hero-stagger relative mb-6">
              <div className="absolute -inset-5 rounded-full bg-gradient-to-r from-[#E8C08C]/20 via-[#7E191B]/45 to-[#E8C08C]/20 blur-xl opacity-75 pointer-events-none" />
              <div className="relative p-1.5 rounded-full bg-[#2E2929] shadow-[0_14px_40px_rgba(0,0,0,0.85)]">
                <div className="p-1 rounded-full bg-[#110D0D]">
                  <Image
                    src="/logo.png"
                    alt="The Velvet Syndicate Crest"
                    width={132}
                    height={132}
                    priority
                    placeholder="blur"
                    blurDataURL={VELVET_CREST_BLUR}
                    className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="hero-stagger inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#231E1E] text-[#E8C08C] font-mono-code text-[10px] sm:text-[11px] uppercase tracking-[0.2em] tabular-nums mb-5 shadow-md">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FFB3AE] animate-pulse" />
              <span>4–20 GUESTS · 39 SECRET ROLES · ZERO PLAYER SIGNUP</span>
            </div>

            <h1 className="hero-stagger font-display text-4xl sm:text-6xl lg:text-7xl font-bold uppercase tracking-[0.14em] text-[#EAE0E0] leading-[1.04] drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]">
              THE VELVET SYNDICATE
            </h1>

            <p className="hero-stagger font-serif-quote italic text-xl sm:text-2xl text-[#DEBFBD] max-w-2xl mt-4 mb-8 leading-relaxed">
              “Every seat at the table holds a secret. Every whisper carries weight. Every alibi has
              a crack.”
            </p>

            {/* Dual Hero Action Row: Crimson Wax Seal Host + Inline 4-Letter Room Code */}
            <div className="hero-stagger w-full flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href="/grimoire"
                prefetch
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 min-h-[54px] rounded-full bg-[#7E191B] hover:bg-[#961F22] text-[#FFDDB3] text-xs font-semibold uppercase tracking-[0.2em] shadow-[0_10px_34px_rgba(126,25,27,0.65)] active:scale-[0.98] transition"
              >
                <Flame className="w-4 h-4 text-[#E8C08C]" />
                <span>Host a Parlor</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <div className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#231E1E] px-3.5 py-2 rounded-full shadow-inner">
                <span className="font-mono-code text-[11px] uppercase tracking-widest text-[#E8C08C] pl-1">
                  JOIN:
                </span>
                <div className="flex items-center gap-1.5">
                  {codeDigits.map((ch, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        codeRefs.current[idx] = el;
                      }}
                      type="text"
                      maxLength={4}
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                      autoCapitalize="characters"
                      aria-label={`Room code character ${idx + 1}`}
                      placeholder={['V', 'L', 'V', 'T'][idx]}
                      value={ch}
                      onChange={(e) => handleHeroCodeChange(idx, e.target.value)}
                      onKeyDown={(e) => handleHeroCodeKeyDown(idx, e)}
                      className="w-9 h-10 text-center font-mono-code text-base font-bold uppercase bg-[#110D0D] text-[#E8C08C] placeholder:text-[#A68A88]/30 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#E8C08C]"
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleHeroJoinSubmit}
                  className="px-4 py-2 min-h-[40px] rounded-full bg-[#E8C08C] hover:bg-[#FFDDB3] text-[#291800] text-[11px] font-semibold uppercase tracking-wider active:scale-95 transition"
                >
                  Enter
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ── SECTION 2: BUILT FOR PARTY ORGANIZERS, HOSTS & LARGE GROUPS ── */}
        <section className="w-full bg-[#1F1A1A] py-14 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div>
                <p className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-[#E8C08C]">
                  BUILT FOR LIVE TABLES
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold uppercase tracking-wider text-[#EAE0E0] mt-1">
                  Conspiracies Tailored to Your Room
                </h2>
              </div>
              <p className="font-serif-quote italic text-lg text-[#DEBFBD] max-w-md">
                Engineered for high-tension debates where laughter meets cold calculation.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {BUILT_FOR.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.eyebrow}
                    className="reveal-card bg-[#231E1E] hover:bg-[#2E2929] p-6 rounded-xl shadow-lg transition-colors flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-4">
                      <div className="w-11 h-11 rounded-lg bg-[#110D0D] flex items-center justify-center text-[#E8C08C]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#E8C08C]">
                          {item.eyebrow}
                        </p>
                        <h3 className="font-display text-2xl text-[#EAE0E0] mt-1">{item.title}</h3>
                      </div>
                      <p className="text-sm text-[#DEBFBD] leading-relaxed">{item.copy}</p>
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-white/5 font-mono-code text-[11px] tabular-nums">
                      <span className="text-[#A68A88]">{item.metaLeft}</span>
                      <span className="text-[#E8C08C]">{item.metaRight}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── SECTION 3: ASYMMETRIC 3-ACT THRILLER STORYLINE ── */}
        <section id="story" className="w-full bg-[#171212] py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.25em] text-[#E8C08C]">
                RITUAL OF PLAY
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold uppercase tracking-wider text-[#EAE0E0]">
                The Anatomy of a Parlor Night
              </h2>
              <div className="w-24 h-px bg-gradient-to-r from-transparent via-[#E8C08C] to-transparent mx-auto" />
            </div>

            <div className="space-y-6">
              {/* ACT I */}
              <div className="reveal-card flex flex-col lg:flex-row items-center gap-8 bg-[#1F1A1A] p-6 sm:p-8 rounded-xl shadow-xl">
                <div className="w-full lg:w-1/2 space-y-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#231E1E] font-mono-code text-[11px] uppercase tracking-widest text-[#E8C08C]">
                    ACT I · SECRET DEAL
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold uppercase text-[#EAE0E0]">
                    Break The Wax Seal
                  </h3>
                  <p className="text-sm sm:text-base text-[#DEBFBD] leading-relaxed">
                    Every guest receives a sealed dossier—either on their own phone via QR code or
                    passed silently around the table. Press and hold the wax seal to peek your true
                    allegiance; release and it snaps shut.
                  </p>
                  <div className="p-4 rounded-lg bg-[#110D0D]">
                    <p className="font-mono-code text-[10px] uppercase tracking-widest text-[#E8C08C] mb-1">
                      PRIVATE DOSSIER
                    </p>
                    <p className="font-serif-quote italic text-lg text-[#EAE0E0]">
                      “You are The Poisoner. Slip a silent toxin into one guest’s glass tonight.”
                    </p>
                  </div>
                </div>
                <div className="w-full lg:w-1/2">
                  <div className="relative h-60 sm:h-64 rounded-xl bg-gradient-to-br from-[#2d1416] via-[#171010] to-[#110D0D] p-6 flex flex-col items-center justify-center text-center space-y-4 shadow-2xl overflow-hidden">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#9C1E21] to-[#5B0E11] ring-2 ring-[#E8C08C]/40 flex items-center justify-center animate-seal-pulse shadow-xl">
                      <Fingerprint className="w-9 h-9 text-[#FFDDB3]" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-display text-lg uppercase tracking-[0.2em] text-[#EAE0E0]">
                        SEALED DOSSIER
                      </p>
                      <p className="font-mono-code text-[10px] uppercase tracking-[0.24em] text-[#E8C08C]">
                        HOLD 0.5S · SHOULDER-SURF PROOF
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ACT II (Reversed) */}
              <div className="reveal-card flex flex-col lg:flex-row-reverse items-center gap-8 bg-[#1F1A1A] p-6 sm:p-8 rounded-xl shadow-xl">
                <div className="w-full lg:w-1/2 space-y-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#7E191B]/35 font-mono-code text-[11px] uppercase tracking-widest text-[#FFB3AE]">
                    ACT II · NIGHTFALL
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold uppercase text-[#EAE0E0]">
                    Knives in the Shadows
                  </h3>
                  <p className="text-sm sm:text-base text-[#DEBFBD] leading-relaxed">
                    The room goes quiet. Behind lowered screens or guided by the Host’s Grimoire,
                    the Syndicate marks its target, investigators probe alibis, protectors guard
                    seats, and wildcards spring traps.
                  </p>
                </div>
                <div className="w-full lg:w-1/2">
                  <div className="relative h-60 sm:h-64 rounded-xl bg-gradient-to-br from-[#1f1214] via-[#130d0e] to-[#0c0808] p-6 flex flex-col items-center justify-center text-center space-y-4 shadow-2xl">
                    <div className="w-16 h-16 rounded-full bg-[#110D0D] ring-1 ring-[#FFB3AE]/35 flex items-center justify-center">
                      <Moon className="w-7 h-7 text-[#FFB3AE]" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-display text-lg uppercase tracking-[0.2em] text-[#EAE0E0]">
                        MIDNIGHT RESOLUTION
                      </p>
                      <p className="font-mono-code text-[10px] uppercase tracking-[0.24em] text-[#FFB3AE]">
                        PRIORITY ENGINE · ZERO HOST MATH
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ACT III */}
              <div className="reveal-card flex flex-col lg:flex-row items-center gap-8 bg-[#1F1A1A] p-6 sm:p-8 rounded-xl shadow-xl">
                <div className="w-full lg:w-1/2 space-y-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#231E1E] font-mono-code text-[11px] uppercase tracking-widest text-[#E8C08C]">
                    ACT III · DAWN TRIBUNAL
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold uppercase text-[#EAE0E0]">
                    Blood on the Broadsheet
                  </h3>
                  <p className="text-sm sm:text-base text-[#DEBFBD] leading-relaxed">
                    Sunrise hits and The Midnight Gazette reveals who survived the night. Accuse,
                    bluff, read every hesitation across the table, and cast your tribunal ballot
                    before the Syndicate claims the room.
                  </p>
                  <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E8C08C]">
                    <Gavel className="w-4 h-4" />
                    <span>Live Guilty / Innocent / Abstain Tribunal</span>
                  </p>
                </div>
                <div className="w-full lg:w-1/2">
                  <div className="relative h-60 sm:h-64 rounded-xl bg-[#EFE5D2] text-[#1A1513] p-6 flex flex-col items-center justify-center text-center space-y-3 shadow-2xl">
                    <Newspaper className="w-8 h-8 text-[#7E191B]" />
                    <p className="font-display text-2xl font-bold uppercase tracking-tight">
                      THE MIDNIGHT GAZETTE
                    </p>
                    <p className="font-serif-quote italic text-sm text-[#4A3B34] max-w-xs">
                      “Two empty chairs at sunrise. Someone at this table is lying.”
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── SECTION 4: TWO WAYS TO CONSPIRE ── */}
        <section id="modes" className="w-full bg-[#110D0D] py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.25em] text-[#E8C08C]">
                FLEXIBLE STAGING
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold uppercase tracking-wider text-[#EAE0E0]">
                Two Ways to Conspire
              </h2>
              <p className="font-serif-quote italic text-lg text-[#DEBFBD]">
                Run the entire room from one Host device, or put a private dossier in every guest’s
                hand.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="reveal-card bg-[#231E1E] p-6 sm:p-8 rounded-xl shadow-xl flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded bg-[#110D0D] font-mono-code text-[11px] uppercase tracking-wider text-[#E8C08C]">
                      MODE A · SINGLE DEVICE
                    </span>
                    <Tablet className="w-5 h-5 text-[#E8C08C]" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl uppercase text-[#EAE0E0]">
                      The Tabletop Grimoire
                    </h3>
                    <p className="font-mono-code text-[11px] uppercase tracking-widest text-[#E8C08C] mt-1">
                      ZERO WI-FI REQUIRED · ONE HOST PHONE OR TABLET
                    </p>
                  </div>
                  <p className="text-sm text-[#DEBFBD] leading-relaxed">
                    Pass one device around for shoulder-surf-proof wax seal reveals, then lead the
                    room with an interactive Velvet Seating Ring, cast-aware noir scripts, and
                    automatic night resolution.
                  </p>
                  <ul className="space-y-2 text-xs text-[#DEBFBD]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#E8C08C] shrink-0" />
                      <span>Zero guest phones required at the table</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#E8C08C] shrink-0" />
                      <span>Auto-balanced casts for 4 to 20 guests</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#E8C08C] shrink-0" />
                      <span>Dynamic “Tonight’s Scenario” narrator story generator</span>
                    </li>
                  </ul>
                </div>
                <Link
                  href="/grimoire"
                  prefetch
                  className="w-full py-3.5 px-5 min-h-[50px] rounded-xl bg-[#2E2929] hover:bg-[#393333] text-[#E8C08C] font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition"
                >
                  Open Tabletop Grimoire <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="reveal-card bg-[#231E1E] p-6 sm:p-8 rounded-xl shadow-xl flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded bg-[#7E191B] font-mono-code text-[11px] uppercase tracking-wider text-[#FFDDB3]">
                      MODE B · MULTI-PHONE ROOM
                    </span>
                    <Smartphone className="w-5 h-5 text-[#FFB3AE]" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl uppercase text-[#EAE0E0]">
                      Live Multi-Phone Parlor
                    </h3>
                    <p className="font-mono-code text-[11px] uppercase tracking-widest text-[#FFB3AE] mt-1">
                      INSTANT QR &amp; 4-LETTER CODE FOR UP TO 20 GUESTS
                    </p>
                  </div>
                  <p className="text-sm text-[#DEBFBD] leading-relaxed">
                    Guests scan the room QR or type the 4-letter code with no account. Secret
                    dossiers, night targeting, private clues, and daytime tribunal votes sync live
                    across every phone.
                  </p>
                  <ul className="space-y-2 text-xs text-[#DEBFBD]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#FFB3AE] shrink-0" />
                      <span>Zero app downloads or guest signups</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#FFB3AE] shrink-0" />
                      <span>Silent night actions &amp; one-tap stealth screen dimmer</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#FFB3AE] shrink-0" />
                      <span>Real-time Host command deck with live vote tallies</span>
                    </li>
                  </ul>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/room/host"
                    prefetch
                    className="py-3.5 px-4 min-h-[50px] rounded-xl bg-[#7E191B] hover:bg-[#961F22] text-[#FFDDB3] font-semibold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-1.5 transition"
                  >
                    Host Room <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/join"
                    prefetch
                    className="py-3.5 px-4 min-h-[50px] rounded-xl bg-[#2E2929] hover:bg-[#393333] text-[#E8C08C] font-semibold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-1.5 transition"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Join Code
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── SECTION 5: COLLECTIBLE TAROT ROLE DOSSIERS ── */}
        <section id="roles" className="w-full bg-[#1F1A1A] py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-[#E8C08C]">
                  ARCHIVE OF 39 ROLES
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold uppercase tracking-wider text-[#EAE0E0] mt-1">
                  Dossiers of the Syndicate
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All (39)' },
                    { id: 'syndicate', label: 'Syndicate' },
                    { id: 'town', label: 'Town' },
                    { id: 'neutral', label: 'Neutral' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRoleFilter(tab.id)}
                    className={`px-3 py-2 min-h-[40px] rounded-lg font-mono-code text-xs transition ${
                      roleFilter === tab.id
                        ? 'bg-[#7E191B] text-[#FFDDB3]'
                        : 'bg-[#231E1E] text-[#E8C08C] hover:bg-[#2E2929]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCodexTarget('browse')}
                  className="px-3 py-2 min-h-[40px] rounded-lg bg-[#E8C08C] text-[#291800] font-mono-code text-xs font-semibold hover:bg-[#FFDDB3] transition"
                >
                  Open Full Codex →
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {visibleTarot.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setCodexTarget(role.id)}
                  className="reveal-card text-left bg-[#231E1E] hover:bg-[#2E2929] p-4 rounded-xl shadow-xl flex flex-col justify-between gap-4 group hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between font-mono-code text-[10px]">
                      <span className="text-[#E8C08C] font-semibold">{role.num}</span>
                      <span
                        className={`px-2 py-0.5 rounded uppercase ${
                          role.faction === 'syndicate'
                            ? 'bg-[#7E191B] text-[#FFDDB3]'
                            : role.faction === 'town'
                            ? 'bg-[#2E2929] text-[#E8C08C]'
                            : 'bg-[#393333] text-[#EAE0E0]'
                        }`}
                      >
                        {role.badge}
                      </span>
                    </div>
                    <div
                      className={`h-36 w-full rounded-lg bg-gradient-to-b ${role.accent} flex items-center justify-center relative overflow-hidden`}
                    >
                      <div className="w-16 h-16 rounded-full bg-[#110D0D]/85 ring-1 ring-[#E8C08C]/35 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <RoleEmblem emblem={role.emblem} faction={role.faction} size={32} />
                      </div>
                    </div>
                    <h3 className="font-display text-xl text-[#EAE0E0]">{role.name}</h3>
                    <p className="text-xs text-[#DEBFBD] leading-relaxed">{role.summary}</p>
                  </div>
                  <span className="font-mono-code text-[10px] text-[#E8C08C] font-semibold uppercase tracking-wider">
                    {role.footer}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ── SECTION 6: AUTHENTIC CREAM-PAPER MIDNIGHT GAZETTE PREVIEW ── */}
        <section id="gazette" className="w-full bg-[#171212] py-16 sm:py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.25em] text-[#E8C08C]">
                DAWN REVEAL
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold uppercase tracking-wider text-[#EAE0E0]">
                The Midnight Gazette
              </h2>
              <p className="font-serif-quote italic text-lg text-[#DEBFBD]">
                Every morning’s casualties and clues land like a crime broadsheet dropped on the
                table.
              </p>
            </div>

            <div className="reveal-card gazette-sheet rounded-xl p-6 sm:p-10 text-[#1A1513]">
              <div className="text-center pb-4 border-b-2 border-[#1A1513]/20 space-y-1.5">
                <div className="flex items-center justify-between font-mono-code text-[10px] uppercase tracking-wider text-[#4A3B34] border-y border-[#1A1513]/20 py-1.5">
                  <span>PARLOR EDITION</span>
                  <span>EXTRA DISPATCH</span>
                  <span>VOL. I · ISSUE 03</span>
                </div>
                <h3 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-[#1A1513] pt-1">
                  THE MIDNIGHT GAZETTE
                </h3>
                <p className="font-serif-quote italic text-sm text-[#4A3B34]">
                  “The unvarnished truth printed under candlelight.”
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
                <div className="md:col-span-2 space-y-3">
                  <h4 className="font-display text-2xl sm:text-3xl font-bold uppercase leading-tight text-[#1A1513]">
                    SILENCE BROKEN AT DAWN: TWO GUESTS FOUND COLD BEFORE TRIBUNAL
                  </h4>
                  <p className="text-sm leading-relaxed text-[#2A221F]">
                    <strong>PARLOR DISPATCH —</strong> Sunrise confirms two empty chairs after Round
                    Three. Traces of bitter almond lingered in a crystal tumbler while a second
                    scene was scrubbed clean before the Detective could arrive.
                  </p>
                  <div className="p-3 rounded bg-[#E4D8C0] font-mono-code text-[11px] text-[#3A2E28]">
                    • TRIBUNAL NOTICE: Living guests must convene immediately to question alibis
                    and cast guilty or innocent verdicts.
                  </div>
                </div>
                <div className="space-y-4 md:border-l md:border-[#1A1513]/15 md:pl-5 text-xs text-[#3A2E28]">
                  <div>
                    <p className="font-semibold uppercase tracking-widest text-[#1A1513] mb-1">
                      WHISPERS
                    </p>
                    <p className="leading-relaxed">
                      <strong>OVERHEARD:</strong> Someone swapped rooms at midnight. Two testimonies
                      cannot both be true.
                    </p>
                  </div>
                  <div className="p-2.5 rounded bg-[#E4D8C0] text-center font-mono-code text-[10px] uppercase font-semibold text-[#1A1513]">
                    GENERATED LIVE EACH DAWN
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── SECTION 7: HOST COMMAND SUITE & FREE LAUNCHER ── */}
        <section className="w-full bg-[#110D0D] py-16 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="reveal-card p-6 rounded-xl bg-[#1F1A1A] flex items-start gap-4">
                <Scale className="w-5 h-5 text-[#E8C08C] shrink-0 mt-1" />
                <div className="space-y-1">
                  <h3 className="font-display text-xl text-[#EAE0E0]">
                    Algorithmic Balance Engine
                  </h3>
                  <p className="text-sm text-[#DEBFBD] leading-relaxed">
                    Automatically calibrates Town, Syndicate, and Neutral power across every guest
                    count from 4 to 20 so every round stays razor-close.
                  </p>
                </div>
              </div>
              <div className="reveal-card p-6 rounded-xl bg-[#1F1A1A] flex items-start gap-4">
                <History className="w-5 h-5 text-[#E8C08C] shrink-0 mt-1" />
                <div className="space-y-1">
                  <h3 className="font-display text-xl text-[#EAE0E0]">
                    Forensic Vote &amp; Betrayal Ledger
                  </h3>
                  <p className="text-sm text-[#DEBFBD] leading-relaxed">
                    Tracks every accusation, vote flip, and midnight move so hosts and groups can
                    relive the biggest bluffs after the final gavel falls.
                  </p>
                </div>
              </div>
            </div>

            <div className="reveal-card bg-gradient-to-b from-[#2E2929] to-[#231E1E] p-8 sm:p-10 rounded-xl shadow-2xl text-center flex flex-col items-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#7E191B] flex items-center justify-center shadow-lg">
                <LockOpen className="w-6 h-6 text-[#E8C08C]" />
              </div>
              <p className="font-mono-code text-[11px] uppercase tracking-[0.25em] text-[#E8C08C]">
                100% FREE · NO SUBSCRIPTION REQUIRED
              </p>
              <h2 className="font-display text-3xl sm:text-4xl uppercase text-[#EAE0E0]">
                Open Tonight’s Parlor
              </h2>
              <p className="font-serif-quote italic text-lg text-[#DEBFBD] max-w-lg">
                All 39 roles, Tabletop Grimoire, and Live Multi-Phone Rooms ready in seconds.
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <Link
                  href="/grimoire"
                  prefetch
                  className="px-7 py-3.5 min-h-[50px] rounded-full bg-[#E8C08C] hover:bg-[#FFDDB3] text-[#291800] text-xs font-semibold uppercase tracking-[0.2em] inline-flex items-center gap-2 active:scale-95 transition"
                >
                  Open Tabletop Grimoire <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/room/host"
                  prefetch
                  className="px-7 py-3.5 min-h-[50px] rounded-full bg-[#7E191B] hover:bg-[#961F22] text-[#FFDDB3] text-xs font-semibold uppercase tracking-[0.2em] inline-flex items-center gap-2 active:scale-95 transition"
                >
                  Host Live Room <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="max-w-2xl mx-auto">
              <HostAuthPanel />
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full bg-[#110D0D] border-t border-[#E8C08C]/15 py-8 pb-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A68A88]">
          <span className="font-display uppercase tracking-[0.22em] text-[#EAE0E0]">
            THE VELVET SYNDICATE
          </span>
          <div className="flex items-center gap-6">
            <Link href="/privacy" prefetch className="hover:text-[#E8C08C] py-1 transition">
              Privacy Policy
            </Link>
            <Link href="/terms" prefetch className="hover:text-[#E8C08C] py-1 transition">
              Terms of Service
            </Link>
          </div>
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
