'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUpRight, RefreshCw, RotateCcw } from 'lucide-react';
import { ROLE_LIST, type Faction, type RoleDefinition } from '@velvet/engine';
import {
  drawNextRandomRole,
  getFactionAccent,
  getFactionLabel,
  NOIR_ART_ASSETS,
} from '@/lib/landingData';
import { parlorAudio } from '@/lib/parlorAudio';
import { SyndicateHoloCard } from './SyndicateHoloCard';

interface HeroSectionProps {
  onOpenPlayModal: () => void;
}

type DeckFilter = 'all' | Faction;

const DECK_FILTERS: ReadonlyArray<{ id: DeckFilter; label: string }> = [
  { id: 'all', label: 'Any' },
  { id: 'town', label: 'Town' },
  { id: 'syndicate', label: 'Syndicate' },
  { id: 'neutral', label: 'Neutral' },
];

const HERO_EMBERS: ReadonlyArray<{
  left: string;
  bottom: string;
  size: number;
  dur: string;
  delay: string;
}> = [
  { left: '14%', bottom: '18%', size: 3, dur: '9.5s', delay: '0s' },
  { left: '26%', bottom: '28%', size: 2, dur: '11.2s', delay: '1.8s' },
  { left: '41%', bottom: '12%', size: 3, dur: '8.8s', delay: '3.1s' },
  { left: '54%', bottom: '24%', size: 2, dur: '10.6s', delay: '0.9s' },
  { left: '68%', bottom: '16%', size: 3, dur: '9.2s', delay: '2.4s' },
  { left: '82%', bottom: '30%', size: 2, dur: '12s', delay: '4.2s' },
];

const INITIAL_HERO_ROLE: RoleDefinition =
  ROLE_LIST.find((r) => r.id === 'coroner') ??
  ROLE_LIST.find((r) => r.id === 'detective') ??
  ROLE_LIST[0]!;

export function HeroSection({ onOpenPlayModal }: HeroSectionProps) {
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('all');
  const [activeRole, setActiveRole] = useState<RoleDefinition>(INITIAL_HERO_ROLE);
  const [flipped, setFlipped] = useState(false);

  const filteredPool = useMemo(() => {
    if (deckFilter === 'all') return ROLE_LIST;
    return ROLE_LIST.filter((r) => r.faction === deckFilter);
  }, [deckFilter]);

  const globalIndex = useMemo(() => {
    const idx = ROLE_LIST.findIndex((r) => r.id === activeRole.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [activeRole.id]);

  const factionAccent = getFactionAccent(activeRole.faction);

  const handleSelectFilter = (nextFilter: DeckFilter) => {
    if (nextFilter === deckFilter) return;
    parlorAudio.playFoley('paper');
    setDeckFilter(nextFilter);
    setFlipped(false);
    const nextPool =
      nextFilter === 'all'
        ? ROLE_LIST
        : ROLE_LIST.filter((r) => r.faction === nextFilter);
    if (nextFilter !== 'all' && activeRole.faction !== nextFilter) {
      setActiveRole(drawNextRandomRole(nextPool, activeRole.id));
    }
  };

  const handleToggleFlip = () => {
    parlorAudio.playFoley('paper');
    setFlipped((prev) => !prev);
  };

  const handleDealNext = () => {
    parlorAudio.playFoley('paper');
    setFlipped(false);
    setActiveRole((prev) => drawNextRandomRole(filteredPool, prev.id));
  };

  const handleScrollToChapters = () => {
    parlorAudio.playFoley('paper');
    document
      .getElementById('how-it-plays')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="top"
      data-testid="hero-section"
      aria-label="The Velvet Syndicate: An Invitation to Belong. A Temptation to Betray."
      className="relative min-h-[calc(100dvh-78px)] sm:min-h-[calc(100dvh-88px)] md:min-h-[calc(100dvh-96px)] bg-[#070708] border-b border-[#F0ECE4]/12 overflow-hidden flex items-center"
    >
      {/* Full-bleed atmospheric 1930s velvet parlor background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img
          src={NOIR_ART_ASSETS.heroParlor}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-45 scale-[1.02]"
        />
        {/* Deep editorial left vignette so display serif stands in razor-sharp contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #070708 0%, rgba(7,7,8,0.92) 34%, rgba(7,7,8,0.52) 64%, rgba(7,7,8,0.78) 100%)',
          }}
        />
        {/* Warm overhead amber spotlight cone & atmospheric smoke haze */}
        <div
          className="hero-haze-drift absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 48% 58% at 54% 34%, rgba(212, 162, 92, 0.24) 0%, rgba(166, 28, 38, 0.08) 46%, transparent 74%)',
          }}
        />
        {/* Subtle animated Venetian-blind diagonal shadow sweep */}
        <div className="hero-venetian-slats absolute -inset-12 opacity-30 mix-blend-multiply" />
        {/* Top & bottom obsidian integration vignettes */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#070708]/85 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#070708] via-[#070708]/65 to-transparent" />

        {/* Subtle drifting golden embers */}
        {HERO_EMBERS.map((ember, idx) => (
          <span
            key={idx}
            className="hero-ember absolute rounded-full bg-[#E8C988]/75 shadow-[0_0_8px_rgba(232,201,136,0.75)]"
            style={
              {
                left: ember.left,
                bottom: ember.bottom,
                width: `${ember.size}px`,
                height: `${ember.size}px`,
                '--ember-dur': ember.dur,
                '--ember-delay': ember.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Subtle architectural brass corner hairlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute inset-4 lg:inset-6 z-10"
      >
        <span className="absolute top-0 left-0 w-5 h-5 border-t border-l border-[#D4B47C]/45" />
        <span className="absolute top-0 right-0 w-5 h-5 border-t border-r border-[#D4B47C]/45" />
        <span className="absolute bottom-0 left-0 w-5 h-5 border-b border-l border-[#D4B47C]/45" />
        <span className="absolute bottom-0 right-0 w-5 h-5 border-b border-r border-[#D4B47C]/45" />
      </div>

      {/* Main Two-Column Hero Content */}
      <div className="relative z-20 w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-14 py-9 sm:py-12 lg:py-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-8">
        {/* LEFT COLUMN: Editorial Headline, Parlor Copy, Spec Strip & Actions */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col items-start">
          {/* Eyebrow */}
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="w-8 h-[1px] bg-[#D4B47C]/70 shrink-0"
            />
            <p className="font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.26em] text-[#D4B47C]">
              After Dark · Private Edition
            </p>
          </div>

          {/* Monumental Broadsheet Serif Headline */}
          <h1
            data-testid="hero-game-title"
            className="mt-5 font-display text-[clamp(2.85rem,5.4vw,5.15rem)] font-medium leading-[0.95] tracking-[-0.025em] text-[#F0ECE4] drop-shadow-[0_10px_28px_rgba(0,0,0,0.8)]"
          >
            <span className="block">An Invitation</span>
            <span className="block italic text-[#E8C988]">to Belong.</span>
            <span className="block">A Temptation</span>
            <span className="block italic text-[#D9434F]">to Betray.</span>
          </h1>

          {/* Editorial Subcopy */}
          <p className="mt-6 max-w-[44ch] font-display italic text-[17px] sm:text-[19px] leading-[1.52] text-[#D8D2C8]">
            One room. Thirty-nine secret identities. Every handshake hides an
            alibi, and only the living vote at dawn.
          </p>

          {/* Compact Architectural Spec Strip */}
          <div className="mt-7 w-full max-w-[560px] py-3 sm:py-3.5 border-y border-[#F0ECE4]/14 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-y-2 sm:gap-x-3.5 sm:gap-y-1.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.15em] sm:tracking-[0.18em] text-[#ABA59C]">
            <span className="pr-3 sm:pr-0 border-r border-[#F0ECE4]/12 sm:border-r-0">
              <strong className="font-semibold text-[#F0ECE4] tabular-nums">
                4–20
              </strong>{' '}
              Guests
            </span>
            <span
              aria-hidden="true"
              className="hidden sm:inline text-[#D4B47C]/65 text-[9px]"
            >
              ◆
            </span>
            <span className="pl-3 sm:pl-0">
              <strong className="font-semibold text-[#D4B47C] tabular-nums">
                39
              </strong>{' '}
              Secret Roles
            </span>
            <span
              aria-hidden="true"
              className="hidden sm:inline text-[#D4B47C]/65 text-[9px]"
            >
              ◆
            </span>
            <span className="col-span-2 pt-2 sm:pt-0 border-t border-[#F0ECE4]/10 sm:border-t-0">
              <strong className="font-semibold text-[#DF656E]">Live QR</strong>{' '}
              or{' '}
              <strong className="font-semibold text-[#DF656E]">
                Single Device
              </strong>
            </span>
          </div>

          {/* Primary CTA + Quiet Scroll Cue */}
          <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-7">
            <button
              type="button"
              data-testid="hero-play-now-btn"
              onClick={() => {
                parlorAudio.playFoley('brass');
                onOpenPlayModal();
              }}
              className="min-h-[46px] inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] border border-[#E6A98A]/35 text-[#F7F2E8] font-mono text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_34px_rgba(166,28,38,0.48)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
            >
              <span>Play Now</span>
              <ArrowUpRight
                className="w-3.5 h-3.5 text-[#F4D594]"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              data-testid="hero-scroll-to-enter"
              onClick={handleScrollToChapters}
              className="group inline-flex items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#D8D2C8] hover:text-[#F0ECE4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
            >
              <span className="border-b border-[#D4B47C]/55 pb-1 group-hover:border-[#D4B47C] transition-colors">
                Scroll Down to Know More
              </span>
              <span className="w-7 h-7 rounded-full border border-[#D4B47C]/45 group-hover:border-[#D4B47C] inline-flex items-center justify-center transition-colors">
                <ArrowDown
                  className="w-3 h-3 text-[#D4B47C] transition-transform duration-200 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive 3D Role Card Showcase ("Tonight's Deck") */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col items-center lg:items-end">
          <div className="relative w-full max-w-[430px] flex flex-col items-center">
            {/* Subtle Engraved Astrolabe Ring Hairline Behind Card */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full border border-[#D4B47C]/10"
            >
              <div className="absolute inset-8 rounded-full border border-dashed border-[#D4B47C]/10" />
            </div>

            {/* Top Deck Faction Filter Strip */}
            <div className="relative z-10 w-full flex flex-wrap items-center justify-between gap-2 mb-4">
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#B8A98E]">
                Tonight&apos;s Deck
              </span>
              <div
                role="group"
                aria-label="Filter tonight's sample deck by faction"
                className="inline-flex items-center gap-1"
              >
                {DECK_FILTERS.map((f) => {
                  const active = deckFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleSelectFilter(f.id)}
                      aria-pressed={active}
                      data-testid={`hero-deck-filter-${f.id}`}
                      className={`px-2.5 py-1.5 rounded-[2px] border font-mono text-[9.5px] uppercase tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C] ${
                        active
                          ? 'bg-[#D4B47C] text-[#070708] border-[#D4B47C] font-semibold'
                          : 'bg-[#0B0A0D]/85 text-[#A8A39B] border-[#F0ECE4]/16 hover:border-[#D4B47C]/50 hover:text-[#F0ECE4]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subtle Crest Dock Anchor Above Card Crown */}
            <div className="relative z-20 h-6 flex items-center justify-center mb-1">
              <span
                data-tvs-dock="hero-card-crown"
                data-tvs-kind="hero"
                data-tvs-scale="0.86"
                aria-hidden="true"
                className="w-11 h-11 rounded-full flex items-center justify-center"
              >
                <span className="w-2 h-2 rotate-45 border border-[#D4B47C]/55 bg-[#070708]" />
              </span>
            </div>

            {/* Card Stage with Fanned Ghost Deck Silhouettes Behind the 3D Holo Card */}
            <div className="relative w-full max-w-[330px] sm:max-w-[360px] flex items-center justify-center">
              {/* Left & Right Fanned Ghost Deck Cards */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-7 inset-y-9 -rotate-[6.5deg] -translate-x-4 rounded-[2px] border border-[#D4B47C]/20 bg-[#0A0A0E]/80 shadow-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-7 inset-y-9 rotate-[6.5deg] translate-x-4 rounded-[2px] border border-[#D4B47C]/20 bg-[#0A0A0E]/80 shadow-2xl"
              />

              {/* Live 3D Holographic Brass Foil Card */}
              <div className="relative z-10 w-full">
                <SyndicateHoloCard
                  role={activeRole}
                  dossierIndex={globalIndex}
                  totalRoles={ROLE_LIST.length}
                  flipped={flipped}
                  onToggleFlip={handleToggleFlip}
                />
              </div>
            </div>

            {/* Deck Controls: Flip Dossier & Deal Next */}
            <div className="relative z-10 mt-1.5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                data-testid="hero-flip-dossier-btn"
                onClick={handleToggleFlip}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#D4B47C]/60 bg-[#0B0A0D]/90 hover:bg-[#141318] font-mono text-[10px] uppercase tracking-[0.18em] text-[#D8D2C8] hover:text-[#F0ECE4] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
              >
                <RotateCcw className="w-3 h-3 text-[#D4B47C]" aria-hidden="true" />
                <span>Flip Dossier</span>
              </button>

              <button
                type="button"
                data-testid="hero-deal-next-btn"
                onClick={handleDealNext}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[2px] border border-[#D4B47C]/45 hover:border-[#D4B47C] bg-[#0B0A0D]/90 hover:bg-[#16141A] font-mono text-[10px] uppercase tracking-[0.18em] text-[#F0ECE4] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
              >
                <RefreshCw className="w-3 h-3 text-[#D4B47C]" aria-hidden="true" />
                <span>Deal Next</span>
              </button>
            </div>

            {/* Active Role Caption */}
            <p
              data-testid="hero-active-role-caption"
              className="relative z-10 mt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#9E988E] text-center tabular-nums"
            >
              <span style={{ color: factionAccent }}>
                {getFactionLabel(activeRole.faction)}
              </span>{' '}
              · <span className="text-[#E4DFD6]">{activeRole.name}</span> ·{' '}
              <span>
                {String(globalIndex).padStart(2, '0')}/{ROLE_LIST.length}
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
