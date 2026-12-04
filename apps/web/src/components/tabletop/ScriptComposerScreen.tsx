'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  buildDetailedJustification,
  evaluateLineupBalance,
  getRoleDef,
  ROLE_LIST,
  SCRIPT_VIBE_CATALOG,
  type RoleDefinition,
  type RoleId,
  type ScriptVibe,
} from '@velvet/engine';
import { useVelvetStore, type WorkspaceStep } from '@/lib/store';
import { buildScriptStory } from '@/lib/scriptStory';
import {
  formatTierRoman,
  getFactionAccent,
  getFactionLabel,
  getRoleStillPlate,
} from '@/lib/landingData';
import { parlorAudio } from '@/lib/parlorAudio';
import { CaseFileModal } from '@/components/landing/LandingModals';
import { RoleSwapDrawer } from './RoleSwapDrawer';

interface ScriptComposerScreenProps {
  onSelectStep: (step: WorkspaceStep) => void;
}

function getBalanceVerdict(townPct: number, syndicatePct: number): string {
  const diff = Math.abs(townPct - syndicatePct);
  if (diff <= 6) return 'Balanced Matchup';
  if (diff <= 14) {
    return townPct > syndicatePct ? 'Slight Town Edge' : 'Slight Syndicate Edge';
  }
  return townPct > syndicatePct ? 'Town Favored' : 'Syndicate Favored';
}

export function ScriptComposerScreen({ onSelectStep }: ScriptComposerScreenProps) {
  const playerNames = useVelvetStore((s) => s.playerNames);
  const selectedVibe = useVelvetStore((s) => s.selectedVibe);
  const customRoles = useVelvetStore((s) => s.customRoles);
  const settings = useVelvetStore((s) => s.settings);

  const setVibe = useVelvetStore((s) => s.setVibe);
  const generateScript = useVelvetStore((s) => s.generateScript);
  const replaceRoleAt = useVelvetStore((s) => s.replaceRoleAt);

  const [mounted, setMounted] = useState(false);
  const [swapSlotIndex, setSwapSlotIndex] = useState<number | null>(null);
  const [caseFileRole, setCaseFileRole] = useState<RoleDefinition | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  const seatCount = mounted ? playerNames.length : 0;
  const activeRoles = mounted ? customRoles : [];

  // Auto-compose a balanced cast whenever entering Script Composer with 4+ seated guests
  useEffect(() => {
    if (!mounted) return;
    if (playerNames.length >= 4 && customRoles.length !== playerNames.length) {
      generateScript(selectedVibe);
    }
  }, [mounted, playerNames.length, customRoles.length, selectedVibe, generateScript]);

  const activeVibeInfo = useMemo(
    () =>
      SCRIPT_VIBE_CATALOG.find((v) => v.id === selectedVibe) ??
      SCRIPT_VIBE_CATALOG[0]!,
    [selectedVibe]
  );

  const balance = useMemo(() => {
    if (activeRoles.length === 0) return null;
    return evaluateLineupBalance(activeRoles, settings);
  }, [activeRoles, settings]);

  const story = useMemo(() => {
    if (activeRoles.length === 0) return null;
    return buildScriptStory(activeRoles, selectedVibe, settings);
  }, [activeRoles, selectedVibe, settings]);

  const justificationBullets = useMemo(() => {
    if (activeRoles.length === 0) return [];
    return buildDetailedJustification(activeRoles, selectedVibe, settings);
  }, [activeRoles, selectedVibe, settings]);

  const factionCounts = useMemo(() => {
    let town = 0;
    let syndicate = 0;
    let neutral = 0;
    for (const id of activeRoles) {
      const f = getRoleDef(id).faction;
      if (f === 'town') town += 1;
      else if (f === 'syndicate') syndicate += 1;
      else neutral += 1;
    }
    return { town, syndicate, neutral };
  }, [activeRoles]);

  const hasSyndicateKiller = useMemo(
    () =>
      activeRoles.some(
        (id) =>
          getRoleDef(id).faction === 'syndicate' && getRoleDef(id).isKillingRole
      ),
    [activeRoles]
  );

  // Gate view when fewer than 4 guests are seated
  if (mounted && seatCount < 4) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 flex justify-center">
        <div className="w-full max-w-xl bg-[#0F0F11] border border-[#F0ECE4]/14 p-6 sm:p-10 text-center space-y-5">
          <div className="w-11 h-11 mx-auto border border-[#D4B47C]/50 flex items-center justify-center text-[#D4B47C]">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
              Minimum 4 Guests Required
            </p>
            <h1 className="font-display text-3xl text-[#F0ECE4] [text-wrap:balance]">
              Seat Your Table Before Composing a Script
            </h1>
            <p className="text-sm leading-relaxed text-[#98938B]">
              You currently have{' '}
              <span className="font-mono text-[#F0ECE4] tabular-nums">{seatCount}</span>{' '}
              {seatCount === 1 ? 'guest' : 'guests'} seated. Add at least 4 guests in the
              Tabletop Lobby so the Matchmaker can balance a cast for your table size.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              parlorAudio.playFoley('paper');
              onSelectStep('lobby');
            }}
            className="min-h-[44px] px-6 py-2.5 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-xs font-semibold uppercase tracking-[0.14em] text-[#F0ECE4] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Return to Lobby</span>
          </button>
        </div>
      </div>
    );
  }

  const handleChooseVibe = (vibeId: ScriptVibe) => {
    parlorAudio.playFoley('brass');
    setVibe(vibeId);
  };

  const handleReroll = () => {
    parlorAudio.playFoley('brass');
    generateScript(selectedVibe);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Masthead */}
      <div className="pb-6 border-b border-[#F0ECE4]/12 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#98938B] tabular-nums">
            <span>Step 2 · Script Composer</span>
            <span aria-hidden="true">·</span>
            <span>{seatCount} Seated Guests</span>
            <span aria-hidden="true">·</span>
            <span>{activeVibeInfo.label}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#F0ECE4] [text-wrap:balance]">
            Compose Tonight&apos;s Cast
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleReroll}
            className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D4B47C]/60 hover:bg-[#D4B47C] text-xs font-semibold text-[#F0ECE4] hover:text-[#070708] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Re-Roll Script</span>
          </button>
        </div>
      </div>

      {/* Vibe Selector Bar */}
      <section aria-labelledby="vibe-selector-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="vibe-selector-heading"
            className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]"
          >
            Choose a Script Vibe
          </h2>
          <p className="text-xs text-[#98938B]">{activeVibeInfo.shortDescription}</p>
        </div>

        <div
          role="radiogroup"
          aria-label="Script vibe presets"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-[#F0ECE4]/12 divide-x divide-y lg:divide-y-0 divide-[#F0ECE4]/12 bg-[#0F0F11]"
        >
          {SCRIPT_VIBE_CATALOG.map((vibe) => {
            const selected = selectedVibe === vibe.id;
            return (
              <button
                key={vibe.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => handleChooseVibe(vibe.id)}
                className={`p-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C] ${
                  selected
                    ? 'bg-[#18151A] text-[#F0ECE4]'
                    : 'bg-[#0F0F11] text-[#A8A39B] hover:bg-[#141317] hover:text-[#F0ECE4]'
                }`}
              >
                <p
                  className={`font-display text-lg leading-snug ${
                    selected ? 'text-[#D4B47C]' : 'text-[#F0ECE4]'
                  }`}
                >
                  {vibe.label}
                </p>
                <p className="mt-1 text-xs text-[#98938B] leading-snug">
                  {vibe.bestFor}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Guardrail Warning if user manually removed last Syndicate killer */}
      {activeRoles.length > 0 && !hasSyndicateKiller && (
        <div
          role="alert"
          className="bg-[#1A0D10] border border-[#A61C26] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm text-[#F0ECE4]">
            No Syndicate killing role is currently in the lineup. Add a Godfather or Mafioso, or click Re-Roll Script so the Syndicate can act at night.
          </p>
          <button
            type="button"
            onClick={handleReroll}
            className="min-h-[38px] px-3.5 py-1.5 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-xs font-semibold text-[#F0ECE4] cursor-pointer whitespace-nowrap"
          >
            Auto-Balance Cast
          </button>
        </div>
      )}

      {/* Primary Asymmetric 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (7 cols): Role Lineup Ledger */}
        <section
          aria-labelledby="cast-lineup-heading"
          className="lg:col-span-7 bg-[#0F0F11] border border-[#F0ECE4]/12"
        >
          <div className="px-5 sm:px-6 py-5 border-b border-[#F0ECE4]/12 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="cast-lineup-heading"
                className="font-display text-2xl text-[#F0ECE4]"
              >
                Role Lineup
              </h2>
              <p className="mt-1 font-mono text-xs text-[#98938B] tabular-nums">
                <span className="text-[#4F79A8]">{factionCounts.town} Town</span>
                {' · '}
                <span className="text-[#D95B66]">{factionCounts.syndicate} Syndicate</span>
                {factionCounts.neutral > 0 && (
                  <>
                    {' · '}
                    <span className="text-[#D4B47C]">{factionCounts.neutral} Neutral</span>
                  </>
                )}
                {' · '}Shuffled secretly at deal
              </p>
            </div>
          </div>

          <ol
            aria-label="Composed role lineup"
            className="divide-y divide-[#F0ECE4]/10"
          >
            {activeRoles.map((roleId, idx) => {
              const def = getRoleDef(roleId);
              const accent = getFactionAccent(def.faction);
              return (
                <li
                  key={`${roleId}-${idx}`}
                  className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3 hover:bg-[#151418] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono text-xs text-[#8E8A84] tabular-nums w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="w-10 h-11 rounded-[2px] border overflow-hidden shrink-0 bg-[#070709]"
                      style={{ borderColor: `${accent}70` }}
                    >
                      <img
                        src={getRoleStillPlate(def)}
                        alt={`${def.name} portrait`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm sm:text-[15px] font-medium text-[#F0ECE4] truncate">
                        {def.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#98938B] truncate">
                        <span style={{ color: accent }}>
                          {getFactionLabel(def.faction)}
                        </span>
                        {' · '}Tier {formatTierRoman(def.tier)}
                        {' · '}
                        {def.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        setCaseFileRole(def);
                      }}
                      aria-label={`Inspect ${def.name} dossier`}
                      className="w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/14 hover:border-[#D4B47C]/60 text-[#98938B] hover:text-[#F0ECE4] transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        setSwapSlotIndex(idx);
                      }}
                      aria-label={`Swap slot ${idx + 1} (${def.name})`}
                      className="min-h-[40px] px-3 py-1.5 rounded-[2px] border border-[#F0ECE4]/16 hover:border-[#D4B47C]/65 text-xs font-medium text-[#E4DFD6] hover:text-[#D4B47C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Swap</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Progression Footer */}
          <div className="px-5 sm:px-6 py-5 border-t border-[#F0ECE4]/12 bg-[#0B0B0D] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('paper');
                onSelectStep('lobby');
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#D4B47C]/60 text-xs font-medium text-[#CFC8BC] hover:text-[#F0ECE4] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Lobby</span>
            </button>

            <button
              type="button"
              disabled={!hasSyndicateKiller || activeRoles.length < 4}
              onClick={() => {
                parlorAudio.playFoley('brass');
                onSelectStep('rules');
              }}
              className="min-h-[46px] px-6 py-3 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none"
            >
              <span>Continue to House Rules</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* RIGHT COLUMN (5 cols): Balance Gauge, Story & Strategy Breakdown */}
        <aside aria-label="Script balance and briefing" className="lg:col-span-5 space-y-6">
          {/* 01. Live Balance Gauge */}
          {balance && (
            <section className="bg-[#0F0F11] border border-[#F0ECE4]/12 p-5 sm:p-6 space-y-5">
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                    01. Matchup Balance
                  </p>
                  <h2 className="mt-1 font-display text-xl text-[#F0ECE4]">
                    {getBalanceVerdict(balance.townPct, balance.syndicatePct)}
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#98938B] tabular-nums">
                  {balance.townPct}% / {balance.syndicatePct}%
                  {balance.neutralPct > 0 ? ` / ${balance.neutralPct}%` : ''}
                </span>
              </div>

              {/* Tri-Faction Bar */}
              <div className="space-y-2.5">
                <div
                  role="img"
                  aria-label={`Balance estimate: Town ${balance.townPct} percent, Syndicate ${balance.syndicatePct} percent, Neutral ${balance.neutralPct} percent`}
                  className="h-2.5 w-full flex overflow-hidden bg-[#070708] border border-[#F0ECE4]/14"
                >
                  <div
                    style={{ width: `${balance.townPct}%` }}
                    className="h-full bg-[#4F79A8] transition-all duration-300"
                  />
                  <div
                    style={{ width: `${balance.syndicatePct}%` }}
                    className="h-full bg-[#A61C26] transition-all duration-300"
                  />
                  {balance.neutralPct > 0 && (
                    <div
                      style={{ width: `${balance.neutralPct}%` }}
                      className="h-full bg-[#D4B47C] transition-all duration-300"
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#98938B] tabular-nums">
                  <span className="text-[#8EB4DD]">Town {balance.townPct}%</span>
                  <span className="text-[#E87C82]">Syndicate {balance.syndicatePct}%</span>
                  {balance.neutralPct > 0 && (
                    <span className="text-[#D4B47C]">Neutral {balance.neutralPct}%</span>
                  )}
                </div>
              </div>

              {/* 4 Stat Readouts */}
              <dl className="grid grid-cols-2 border border-[#F0ECE4]/12 divide-x divide-y divide-[#F0ECE4]/12 font-mono">
                <div className="p-3">
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#8E8A84]">
                    Info Density
                  </dt>
                  <dd className="mt-1 text-xs text-[#F0ECE4]">
                    {balance.statChips.infoDensity}
                  </dd>
                </div>
                <div className="p-3">
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#8E8A84]">
                    Lethality
                  </dt>
                  <dd className="mt-1 text-xs text-[#F0ECE4]">
                    {balance.statChips.lethality}
                  </dd>
                </div>
                <div className="p-3">
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#8E8A84]">
                    Misinfo
                  </dt>
                  <dd className="mt-1 text-xs text-[#F0ECE4]">
                    {balance.statChips.misinfo}
                  </dd>
                </div>
                <div className="p-3">
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#8E8A84]">
                    Chaos
                  </dt>
                  <dd className="mt-1 text-xs text-[#F0ECE4]">
                    {balance.statChips.chaos}
                  </dd>
                </div>
              </dl>

              <p className="text-xs leading-relaxed text-[#ABA59C]">
                {balance.coord.summary}
              </p>
            </section>
          )}

          {/* 02. Tonight's Plot & Twists */}
          {story && (
            <section className="bg-[#0F0F11] border border-[#F0ECE4]/12 p-5 sm:p-6 space-y-4">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                  02. Tonight&apos;s Briefing
                </p>
                <h2 className="font-display text-xl text-[#F0ECE4]">
                  {story.episodeTitle}
                </h2>
                <p className="text-xs leading-relaxed text-[#CFC8BC]">
                  {story.openingHook}
                </p>
              </div>

              <div className="divide-y divide-[#F0ECE4]/10 border-t border-[#F0ECE4]/10">
                {story.twists.map((twist) => (
                  <div key={twist.title} className="py-3.5 space-y-1">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D4B47C]">
                      {twist.tag} · {twist.title}
                    </p>
                    <p className="text-xs leading-relaxed text-[#ABA59C]">
                      {twist.narrative}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 03. Plain-English Host Guide */}
          {justificationBullets.length > 0 && (
            <section className="bg-[#0F0F11] border border-[#F0ECE4]/12">
              <button
                type="button"
                onClick={() => setBreakdownOpen((v) => !v)}
                aria-expanded={breakdownOpen}
                className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#151418] transition-colors"
              >
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                    03. Host Breakdown
                  </p>
                  <p className="text-sm font-medium text-[#F0ECE4]">
                    How This Cast Plays Out
                  </p>
                </div>
                {breakdownOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#98938B] shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#98938B] shrink-0" aria-hidden="true" />
                )}
              </button>

              {breakdownOpen && (
                <ul className="px-5 sm:px-6 pb-5 pt-2 border-t border-[#F0ECE4]/10 space-y-3">
                  {justificationBullets.map((bullet, idx) => (
                    <li
                      key={idx}
                      className="text-xs leading-relaxed text-[#CFC8BC] flex items-baseline gap-2.5"
                    >
                      <span className="font-mono text-[10px] text-[#8E8A84] tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </aside>
      </div>

      {/* Smart Role Swapper Drawer */}
      <RoleSwapDrawer
        open={swapSlotIndex !== null}
        slotIndex={swapSlotIndex}
        currentRoles={activeRoles}
        vibe={selectedVibe}
        settings={settings}
        onClose={() => setSwapSlotIndex(null)}
        onSelectRole={(idx, roleId: RoleId) => replaceRoleAt(idx, roleId)}
        onInspectRole={(role) => setCaseFileRole(role)}
      />

      {/* Detailed Role Dossier Quick-Peek */}
      <CaseFileModal
        role={caseFileRole}
        list={ROLE_LIST}
        onClose={() => setCaseFileRole(null)}
        onSelectRole={(role) => setCaseFileRole(role)}
      />
    </div>
  );
}
