'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ROLE_LIST,
  getRolesByFaction,
  type Faction,
  type RoleDefinition,
  type RoleId,
  type RoleTier,
} from '@velvet/engine';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { SyndicateHoloCard } from './SyndicateHoloCard';
import { playParlorSfx } from './ParlorAudioController';

interface DossiersSectionProps {
  externalSelectedRoleId: RoleId | null;
}

const CASEBOOKS: Array<{
  vol: string;
  faction: Faction;
  title: string;
  creed: string;
  accentHex: string;
  plateGrad: string;
}> = [
  {
    vol: 'VOL. I',
    faction: 'town',
    title: 'THE TOWN',
    creed: 'Outnumbered by lies. Armed only with logic and a vote.',
    accentHex: '#3D6085',
    plateGrad: 'radial-gradient(circle at 50% 35%, rgba(61,96,133,0.42), #09090B 78%)',
  },
  {
    vol: 'VOL. II',
    faction: 'syndicate',
    title: 'THE SYNDICATE',
    creed: 'United in the dark. Every handshake is an alibi.',
    accentHex: '#A61C26',
    plateGrad: 'radial-gradient(circle at 50% 35%, rgba(166,28,38,0.45), #09090B 78%)',
  },
  {
    vol: 'VOL. III',
    faction: 'neutral',
    title: 'THE NEUTRALS',
    creed: 'Loyal to chaos, vengeance, or survival alone.',
    accentHex: '#B87D3B',
    plateGrad: 'radial-gradient(circle at 50% 35%, rgba(184,125,59,0.42), #09090B 78%)',
  },
];

const TIER_LABEL: Record<RoleTier, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

const DEFENSE_LABEL: Record<number, string> = {
  0: 'NONE (TIER 0)',
  1: 'BASIC (TIER 1)',
  2: 'POWERFUL (TIER 2)',
  3: 'UNSTOPPABLE (TIER 3)',
};

export function DossiersSection({ externalSelectedRoleId }: DossiersSectionProps) {
  const spotlightRef = useRef<HTMLDivElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);

  const [factionFilter, setFactionFilter] = useState<'all' | Faction>('all');
  const [tierFilter, setTierFilter] = useState<'all' | RoleTier>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<RoleId>('godfather');
  const [cardFlipped, setCardFlipped] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // Sync external role selection (e.g. from Header Search Overlay)
  useEffect(() => {
    if (externalSelectedRoleId) {
      setFactionFilter('all');
      setTierFilter('all');
      setSearch('');
      setSelectedId(externalSelectedRoleId);
      setCardFlipped(false);
    }
  }, [externalSelectedRoleId]);

  const filteredRoles = useMemo<RoleDefinition[]>(() => {
    const q = search.trim().toLowerCase();
    return ROLE_LIST.filter((r) => {
      if (factionFilter !== 'all' && r.faction !== factionFilter) return false;
      if (tierFilter !== 'all' && r.tier !== tierFilter) return false;
      if (
        q &&
        !r.name.toLowerCase().includes(q) &&
        !r.ability.toLowerCase().includes(q) &&
        !r.howToBluff.toLowerCase().includes(q) &&
        !r.tagline.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [factionFilter, tierFilter, search]);

  const activeRole = useMemo(() => {
    return (
      filteredRoles.find((r) => r.id === selectedId) ??
      filteredRoles[0] ??
      ROLE_LIST[0]!
    );
  }, [filteredRoles, selectedId]);

  const activeIndexInFiltered = Math.max(
    0,
    filteredRoles.findIndex((r) => r.id === activeRole.id)
  );

  // Modal keyboard cycling (Escape, ArrowLeft, ArrowRight)
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      } else if (e.key === 'ArrowRight' && filteredRoles.length > 1) {
        const next = filteredRoles[(activeIndexInFiltered + 1) % filteredRoles.length]!;
        playParlorSfx('paper');
        setSelectedId(next.id);
        setCardFlipped(false);
      } else if (e.key === 'ArrowLeft' && filteredRoles.length > 1) {
        const prev =
          filteredRoles[
            (activeIndexInFiltered - 1 + filteredRoles.length) % filteredRoles.length
          ]!;
        playParlorSfx('paper');
        setSelectedId(prev.id);
        setCardFlipped(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, filteredRoles, activeIndexInFiltered]);

  const handleSpotlightMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = spotlightRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section id="dossiers" className="w-full bg-[#060607] border-b border-[#F0ECE4]/12">
      {/* Part A — Theatrical 3D Story Opening: Cursor-Driven Spotlight + 3 Physical Casebooks */}
      <div
        ref={spotlightRef}
        onPointerMove={handleSpotlightMove}
        style={
          {
            '--mx': '50%',
            '--my': '38%',
          } as React.CSSProperties
        }
        className="relative overflow-hidden py-20 lg:py-28 border-b border-[#F0ECE4]/12"
      >
        {/* Cursor-driven candlelit brass spotlight illuminating subtle evidence markings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(560px circle at var(--mx) var(--my), rgba(212, 180, 124, 0.11), rgba(166, 28, 38, 0.03) 45%, transparent 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(212,180,124,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,180,124,0.06) 1px, transparent 1px)',
            backgroundSize: '96px 96px',
            maskImage: 'radial-gradient(460px circle at var(--mx) var(--my), black, transparent 78%)',
            WebkitMaskImage:
              'radial-gradient(460px circle at var(--mx) var(--my), black, transparent 78%)',
          }}
        />

        <div className="relative z-10 max-w-[1440px] mx-auto px-6 lg:px-14 space-y-14">
          <div className="max-w-3xl space-y-4">
            <p className="tabular-mono text-[11px] uppercase tracking-[0.24em] text-[#D4B47C]">
              THREE FACTIONS · ONE TABLE · {ROLE_LIST.length} CLASSIFIED FILES
            </p>
            <h2 className="font-display headline-balance text-[clamp(2.5rem,5vw,4.75rem)] leading-[0.96] tracking-[-0.03em] text-[#F0ECE4]">
              The Suspect <span className="italic text-[#D4B47C]">Dossiers</span>
            </h2>
            <p className="text-[16px] leading-[1.65] text-[#A8A39B] max-w-[58ch]">
              Every guest arrives with a cover story. Open a volume to inspect the factions hunting
              each other in the dark.
            </p>
          </div>

          {/* Three Interactive 3D Physical Casebooks */}
          <div className="casebook-scene flex lg:grid lg:grid-cols-3 gap-8 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-4 lg:pb-0">
            {CASEBOOKS.map((book, idx) => {
              const count = getRolesByFaction(book.faction).length;
              const isSelected = factionFilter === book.faction;
              return (
                <button
                  key={book.faction}
                  type="button"
                  data-open={isSelected ? 'true' : 'false'}
                  data-parallax-book={idx === 1 ? 'center' : 'side'}
                  onMouseEnter={() => playParlorSfx('paper')}
                  onClick={() => {
                    playParlorSfx('paper');
                    setFactionFilter(isSelected ? 'all' : book.faction);
                    setCardFlipped(false);
                    deskRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="casebook-group snap-center shrink-0 w-[290px] sm:w-[320px] lg:w-auto text-left relative will-change-transform focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
                >
                  <div className="relative h-[360px] w-full pr-3">
                    <div
                      aria-hidden="true"
                      className="paper-edge-block absolute top-2 bottom-2 right-0 w-3 border-y border-r border-[#8E8A84]/45"
                    />
                    <div className="absolute inset-y-1.5 left-1 right-3 border border-[#F0ECE4]/16 overflow-hidden p-6 flex flex-col justify-between bg-[#09090B]">
                      <img
                        src={
                          book.faction === 'town'
                            ? '/noir/vol-town.jpg'
                            : book.faction === 'syndicate'
                            ? '/noir/vol-syndicate.jpg'
                            : '/noir/vol-neutral.jpg'
                        }
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover opacity-55"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#070708]/95 via-[#070708]/55 to-[#070708]/65" />
                      <span className="relative z-10 tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                        INSIDE {book.vol}
                      </span>
                      <p className="relative z-10 font-display italic text-lg text-[#F0ECE4] leading-snug">
                        “{book.creed}”
                      </p>
                      <span className="relative z-10 tabular-mono text-[10px] uppercase tracking-[0.18em] text-[#D4B47C]">
                        FILTER {count} FILES →
                      </span>
                    </div>

                    {/* 3D Swinging Hard Cover */}
                    <div
                      className={`casebook-cover relative h-full w-full bg-[#0E0E10] border p-7 flex flex-col justify-between ${
                        isSelected ? 'border-[#D4B47C]' : 'border-[#D4B47C]/28'
                      }`}
                    >
                      {/* Debossed brass spine ridge */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-4 border-r border-[#D4B47C]/25 bg-gradient-to-r from-[#18171B] to-[#0B0B0D]"
                      />

                      <div className="pl-4 flex items-center justify-between tabular-mono text-[11px] uppercase tracking-[0.2em]">
                        <span className="text-[#8E8A84]">{book.vol}</span>
                        <span className="text-[#D4B47C]">{count} FILES</span>
                      </div>

                      <div className="pl-4 space-y-3 my-auto">
                        <div
                          className="w-10 h-[2px]"
                          style={{ backgroundColor: book.accentHex }}
                        />
                        <h3 className="font-display text-3xl text-[#F0ECE4] tracking-[0.04em]">
                          {book.title}
                        </h3>
                        <p className="text-xs text-[#A8A39B] leading-relaxed">{book.creed}</p>
                      </div>

                      <div className="pl-4 pt-4 border-t border-[#F0ECE4]/10 flex items-center justify-between tabular-mono text-[10px] uppercase tracking-[0.18em]">
                        <span className={isSelected ? 'text-[#D4B47C]' : 'text-[#8E8A84]'}>
                          {isSelected ? 'ACTIVE FILTER' : 'HOVER TO OPEN'}
                        </span>
                        <span className="text-[#F0ECE4]">→</span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {factionFilter !== 'all' && (
            <div>
              <button
                type="button"
                onClick={() => setFactionFilter('all')}
                className="tabular-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C] hover:text-[#F0ECE4] border-b border-[#D4B47C]/50 pb-1"
              >
                Reset to All Factions ({ROLE_LIST.length}) ↻
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Part B — Live Split Dossier Desk (Master-Detail Broadsheet) */}
      <div
        ref={deskRef}
        className="max-w-[1440px] mx-auto lg:border-x border-[#F0ECE4]/12 grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left Column (lg:col-span-5) — The Suspect Index */}
        <div className="lg:col-span-5 lg:border-r border-[#F0ECE4]/12 flex flex-col bg-[#070708]">
          {/* Filter & Search Rail */}
          <div className="p-4 lg:p-6 border-b border-[#F0ECE4]/12 space-y-4">
            <div className="flex items-center gap-2.5 border border-[#F0ECE4]/16 bg-[#0C0C0E] px-3.5 py-2.5">
              <Search className="w-3.5 h-3.5 text-[#D4B47C] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by role, ability, or bluff…"
                className="w-full bg-transparent text-xs text-[#F0ECE4] placeholder:text-[#8E8A84] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 tabular-mono text-[11px]">
              <div className="flex items-center gap-3">
                {(['all', 'town', 'syndicate', 'neutral'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      playParlorSfx('click');
                      setFactionFilter(f);
                    }}
                    className={`uppercase tracking-[0.14em] pb-0.5 border-b transition-colors ${
                      factionFilter === f
                        ? 'text-[#F0ECE4] border-[#D4B47C]'
                        : 'text-[#8E8A84] border-transparent hover:text-[#F0ECE4]'
                    }`}
                  >
                    {f === 'all' ? 'All' : f}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                {(['all', 1, 2, 3] as const).map((t) => (
                  <button
                    key={String(t)}
                    type="button"
                    onClick={() => {
                      playParlorSfx('click');
                      setTierFilter(t);
                    }}
                    className={`uppercase tracking-[0.12em] transition-colors ${
                      tierFilter === t ? 'text-[#D4B47C]' : 'text-[#8E8A84] hover:text-[#F0ECE4]'
                    }`}
                  >
                    {t === 'all' ? 'All Tiers' : `T${TIER_LABEL[t]}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Scrollable Typographic Index */}
          <div className="max-h-[420px] lg:max-h-[600px] overflow-y-auto divide-y divide-[#F0ECE4]/10">
            {filteredRoles.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#8E8A84]">
                No dossiers match that filter.
              </div>
            ) : (
              filteredRoles.map((role, idx) => {
                const isActive = role.id === activeRole.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onMouseEnter={() => {
                      if (role.id !== selectedId) {
                        setSelectedId(role.id);
                        setCardFlipped(false);
                      }
                    }}
                    onClick={() => {
                      playParlorSfx('paper');
                      setSelectedId(role.id);
                      setCardFlipped(false);
                    }}
                    className={`w-full py-3.5 px-6 flex items-center justify-between gap-4 text-left transition-colors relative ${
                      isActive ? 'bg-[#121215]' : 'hover:bg-[#0D0D10]'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-[2px] bg-[#D4B47C]"
                      />
                    )}
                    <div className="flex items-baseline gap-4 min-w-0">
                      <span className="tabular-mono text-[11px] text-[#8E8A84]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-medium text-[#F0ECE4] truncate">
                        {role.name}
                      </span>
                    </div>
                    <span className="tabular-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8A84] shrink-0">
                      {role.faction} · Tier {TIER_LABEL[role.tier]}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column (lg:col-span-7) — Live Classified Preview (Punchy Front Sheet) */}
        <div className="lg:col-span-7 bg-[#0B0B0D] p-6 lg:p-10 grid grid-cols-1 xl:grid-cols-12 gap-8 items-center">
          {/* 3D Shader Role Card */}
          <div data-parallax-float className="xl:col-span-6 flex flex-col items-center will-change-transform">
            <SyndicateHoloCard
              role={activeRole}
              flipped={cardFlipped}
              onToggleFlip={() => setCardFlipped((v) => !v)}
              heightClassName="h-[390px] sm:h-[440px]"
            />
          </div>

          {/* Punchy Dossier Copy */}
          <div className="xl:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="tabular-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                CASE FILE #{String(activeIndexInFiltered + 1).padStart(2, '0')} ·{' '}
                {activeRole.faction.toUpperCase()} · TIER {TIER_LABEL[activeRole.tier]}
              </p>
              <h3 className="font-display text-[clamp(1.75rem,2.8vw,2.5rem)] leading-[1.04] text-[#F0ECE4]">
                {activeRole.name}
              </h3>
              <p className="font-display italic text-lg text-[#D4B47C]">“{activeRole.tagline}”</p>
            </div>

            <div className="space-y-1.5 pt-4 border-t border-[#F0ECE4]/12">
              <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]">
                NIGHT ABILITY
              </p>
              <p className="text-sm leading-[1.65] text-[#F0ECE4]/90">{activeRole.ability}</p>
            </div>

            <div className="space-y-1.5 pt-4 border-t border-[#F0ECE4]/12">
              <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                BLUFF ANGLE
              </p>
              <p className="text-sm leading-[1.65] text-[#A8A39B]">{activeRole.howToBluff}</p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  playParlorSfx('paper');
                  setModalOpen(true);
                }}
                className="px-6 py-3.5 min-h-[46px] rounded-[2px] border border-[#D4B47C]/55 hover:bg-[#D4B47C] text-[#F0ECE4] hover:text-[#070708] text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
              >
                Open Full Case File →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Part C — Deep Classified Case File Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full case file for ${activeRole.name}`}
          className="fixed inset-0 z-[85] bg-[#070708]/92 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-[#0B0B0D] border border-[#F0ECE4]/18 rounded-[2px] pr-2"
          >
            {/* Layered paper-stack right edge */}
            <div
              aria-hidden="true"
              className="paper-edge-block hidden sm:block absolute top-3 bottom-3 right-0 w-2 opacity-60"
            />

            {/* Top Bar */}
            <div className="sticky top-0 z-10 bg-[#0B0B0D]/95 backdrop-blur-md px-6 sm:px-8 py-4 border-b border-[#F0ECE4]/14 flex items-center justify-between gap-4">
              <span className="tabular-mono text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
                CLASSIFIED DOSSIER · {String(activeIndexInFiltered + 1).padStart(2, '0')} /{' '}
                {filteredRoles.length}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (filteredRoles.length <= 1) return;
                    const prev =
                      filteredRoles[
                        (activeIndexInFiltered - 1 + filteredRoles.length) % filteredRoles.length
                      ]!;
                    playParlorSfx('paper');
                    setSelectedId(prev.id);
                    setCardFlipped(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 border border-[#F0ECE4]/16 hover:border-[#D4B47C] tabular-mono text-[11px] text-[#F0ECE4]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (filteredRoles.length <= 1) return;
                    const next =
                      filteredRoles[(activeIndexInFiltered + 1) % filteredRoles.length]!;
                    playParlorSfx('paper');
                    setSelectedId(next.id);
                    setCardFlipped(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 border border-[#F0ECE4]/16 hover:border-[#D4B47C] tabular-mono text-[11px] text-[#F0ECE4]"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 inline-flex items-center justify-center border border-[#F0ECE4]/16 hover:border-[#D4B47C] text-[#A8A39B] hover:text-[#F0ECE4] ml-2"
                  aria-label="Close case file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left — 3D Card + Tabular Tactical Specs */}
              <div className="lg:col-span-5 space-y-6">
                <SyndicateHoloCard
                  role={activeRole}
                  flipped={cardFlipped}
                  onToggleFlip={() => setCardFlipped((v) => !v)}
                  heightClassName="h-[380px]"
                />

                <dl className="divide-y divide-[#F0ECE4]/12 border-y border-[#F0ECE4]/12 tabular-mono text-xs">
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#8E8A84]">NIGHT PRIORITY</dt>
                    <dd className="text-[#F0ECE4]">
                      {activeRole.nightPriority > 0 ? `STAGE 0${activeRole.nightPriority}` : 'DAY ONLY'}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#8E8A84]">PASSIVE DEFENSE</dt>
                    <dd className="text-[#F0ECE4]">
                      {DEFENSE_LABEL[activeRole.passiveDefense] ?? `TIER ${activeRole.passiveDefense}`}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#8E8A84]">PHYSICAL VISITOR</dt>
                    <dd className="text-[#F0ECE4]">{activeRole.isPhysicalVisitor ? 'YES' : 'NO'}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#8E8A84]">POWER WEIGHT</dt>
                    <dd className="text-[#D4B47C]">
                      {activeRole.powerWeight > 0
                        ? `+${activeRole.powerWeight.toFixed(1)}`
                        : activeRole.powerWeight.toFixed(1)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Right — Complete Classified Breakdown */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-1.5">
                  <p className="tabular-mono text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
                    {activeRole.faction.toUpperCase()} · TIER {TIER_LABEL[activeRole.tier]}
                  </p>
                  <h3 className="font-display text-4xl text-[#F0ECE4]">{activeRole.name}</h3>
                  <p className="font-display italic text-xl text-[#D4B47C]">“{activeRole.tagline}”</p>
                </div>

                <div className="space-y-2 pt-4 border-t border-[#F0ECE4]/12">
                  <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                    FULL ABILITY MECHANICS
                  </p>
                  <p className="text-sm leading-[1.7] text-[#F0ECE4]/90">{activeRole.ability}</p>
                </div>

                <div className="space-y-2 pt-4 border-t border-[#F0ECE4]/12">
                  <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                    HOW TO BLUFF
                  </p>
                  <p className="text-sm leading-[1.7] text-[#A8A39B]">{activeRole.howToBluff}</p>
                </div>

                <div className="space-y-2 pt-4 border-t border-[#F0ECE4]/12">
                  <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                    HOW TO COUNTER
                  </p>
                  <p className="text-sm leading-[1.7] text-[#A8A39B]">{activeRole.howToCounter}</p>
                </div>

                {activeRole.edgeCases.length > 0 && (
                  <div className="space-y-3 pt-4 border-t border-[#F0ECE4]/12">
                    <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                      KNOWN EDGE CASES &amp; RULINGS
                    </p>
                    <ol className="space-y-2 text-sm text-[#A8A39B]">
                      {activeRole.edgeCases.map((rule, i) => (
                        <li key={rule} className="flex gap-3 leading-relaxed">
                          <span className="tabular-mono text-xs text-[#D4B47C] shrink-0">
                            {String(i + 1).padStart(2, '0')}.
                          </span>
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
