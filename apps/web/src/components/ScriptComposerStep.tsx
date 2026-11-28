'use client';

import { useEffect, useState } from 'react';
import {
  buildDetailedJustification,
  evaluateLineupBalance,
  getRoleDef,
  type ScriptVibe,
} from '@velvet/engine';
import { useVelvetStore } from '@/lib/store';
import { buildScriptStory, type StoryTwist } from '@/lib/scriptStory';
import { RoleEmblem } from './RoleEmblem';
import { RoleSwapModal } from './RoleSwapModal';
import {
  ArrowLeftRight,
  BookOpen,
  ChevronDown,
  Dices,
  Flame,
  HelpCircle,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

const VIBES: Array<{ id: ScriptVibe; title: string; subtitle: string }> = [
  {
    id: 'classic_noir',
    title: 'Classic Noir',
    subtitle: 'Clear clues & classic deduction — ideal for first-time groups',
  },
  {
    id: 'smoke_and_mirrors',
    title: 'Smoke & Mirrors',
    subtitle: 'Twisted clues & deep paranoia — verify every story',
  },
  {
    id: 'bloodbath',
    title: 'Bloodbath',
    subtitle: 'Fast, lethal nights — extra attackers & lone killers',
  },
  {
    id: 'chaos_and_wildcards',
    title: 'Chaos & Wildcards',
    subtitle: 'Wild twists, swapped rooms & unpredictable third parties',
  },
];

type StatChipKey = 'clues' | 'danger' | 'deception' | 'wildcards';

const STAT_CHIP_EXPLAIN: Record<StatChipKey, { title: string; body: string }> = {
  clues: {
    title: 'Clues (Night Investigation)',
    body: 'How many guests gather concrete night clues (like checking alignments, tracking visits, or learning roles). Higher means more leads to debate each morning.',
  },
  danger: {
    title: 'Danger (Night Eliminations)',
    body: 'How many guests can eliminate someone at night—including the Syndicate, Town sharpshooters, or lone killers. Higher means faster, more intense rounds.',
  },
  deception: {
    title: 'Deception (Hidden & Twisted Info)',
    body: 'How likely clues are to be disguised, inverted, or scrubbed clean. Low means clues are trustworthy; High means players must cross-check every claim.',
  },
  wildcards: {
    title: 'Wildcards (Twists & Third Parties)',
    body: 'How many independent guests or twist roles are in the cast—such as guests trying to get voted out, secretly swapping rooms, or winning on their own.',
  },
};

const TWIST_TONE_STYLES: Record<StoryTwist['tone'], string> = {
  crimson: 'border-[#8F2426]/50 bg-[#8F2426]/12 text-[#F09A9B]',
  gold: 'border-[#E0C097]/40 bg-[#E0C097]/10 text-[#F2DAB5]',
  sapphire: 'border-[#3D6085]/50 bg-[#3D6085]/14 text-[#9CC2E8]',
  emerald: 'border-[#2D6A4F]/55 bg-[#2D6A4F]/14 text-[#86D3AE]',
};

export function ScriptComposerStep() {
  const {
    playerNames,
    selectedVibe,
    composedScript,
    customRoles,
    settings,
    setVibe,
    generateScript,
    replaceRoleAt,
    openCodex,
    setActiveStep,
    startNewGame,
  } = useVelvetStore();

  const [showJustification, setShowJustification] = useState(false);
  const [swapSlotIndex, setSwapSlotIndex] = useState<number | null>(null);
  const [activeChipInfo, setActiveChipInfo] = useState<StatChipKey | null>(null);

  useEffect(() => {
    if (!composedScript || composedScript.playerCount !== playerNames.length) {
      generateScript();
    }
  }, [composedScript, playerNames.length, generateScript]);

  const activeVibeMeta = VIBES.find((v) => v.id === selectedVibe);
  const liveRoles = customRoles.length > 0 ? customRoles : composedScript?.roles ?? [];
  const liveBal = liveRoles.length > 0 ? evaluateLineupBalance(liveRoles, settings) : null;
  const liveJustifications =
    liveRoles.length > 0 ? buildDetailedJustification(liveRoles, selectedVibe, settings) : [];
  const liveStory =
    liveRoles.length > 0 ? buildScriptStory(liveRoles, selectedVibe, settings) : null;

  const isCustomized =
    Boolean(composedScript) &&
    customRoles.length === composedScript!.roles.length &&
    customRoles.some((r, i) => r !== composedScript!.roles[i]);

  return (
    <div className="space-y-5 sm:space-y-6 pb-20 sm:pb-4">
      {/* Vibe Selector */}
      <div className="velvet-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#A88B64]">
              THE MATCHMAKER · AUTO-BALANCED LINEUPS
            </p>
            <h2 className="font-display text-base sm:text-lg tracking-wider text-[#F2DAB5]">
              TONIGHT’S GAME STYLE ({playerNames.length} SEATS)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => generateScript()}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#E0C097]/45 bg-[#E0C097]/8 text-xs uppercase tracking-widest text-[#F2DAB5] hover:bg-[#E0C097]/15 active:scale-[0.98] transition"
          >
            <Dices className="w-4 h-4" /> Fresh Re-Roll
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {VIBES.map((v) => {
            const active = selectedVibe === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setVibe(v.id)}
                className={`p-3.5 rounded-xl border text-left transition active:scale-[0.98] ${
                  active
                    ? 'border-[#E0C097] bg-gradient-to-br from-[#E0C097]/18 to-[#8F2426]/12 shadow-[0_6px_20px_rgba(0,0,0,0.4)]'
                    : 'velvet-hairline bg-[#0b0a09] hover:border-[#A88B64]/65'
                }`}
              >
                <p className="font-display text-xs sm:text-sm tracking-wider text-[#F2DAB5]">
                  {v.title}
                </p>
                <p className="text-[11px] text-[#A88B64] mt-1 leading-snug">{v.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Thrilling Noir Story Preview — Shows What Could Happen Tonight! */}
      {liveStory && (
        <div className="velvet-card-crimson rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.26em] text-[#F09A9B]">
              <Flame className="w-3.5 h-3.5" /> TONIGHT’S SCENARIO · {liveStory.episodeTitle}
            </p>
            <p className="font-serif-quote italic text-base sm:text-lg text-[#F2DAB5]/95 leading-relaxed">
              “{liveStory.openingHook}”
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {liveStory.twists.map((twist, i) => (
              <div
                key={`${twist.title}-${i}`}
                className="p-3.5 rounded-xl bg-[#0b0a09]/80 border velvet-hairline space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-xs tracking-wider text-[#F2DAB5]">
                    {twist.title}
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[9px] uppercase tracking-widest shrink-0 ${TWIST_TONE_STYLES[twist.tone]}`}
                  >
                    {twist.tag}
                  </span>
                </div>
                <p className="text-xs text-[#E0C097]/80 leading-relaxed">{twist.narrative}</p>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#A88B64] italic border-t velvet-hairline pt-3">
            {liveStory.closingStakes}
          </p>
        </div>
      )}

      {/* Script Balance & Optional Beginner-Friendly Justification Card */}
      {composedScript && liveBal && (
        <div className="velvet-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E0C097]" />
              <h3 className="font-display text-sm tracking-[0.18em] uppercase text-[#F2DAB5]">
                LINEUP BALANCE
              </h3>
              {isCustomized && (
                <span className="px-2 py-0.5 rounded-full bg-[#E0C097]/15 border border-[#E0C097]/45 text-[10px] uppercase tracking-wider text-[#E0C097]">
                  Custom Cast
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] tabular-nums">
              {(
                [
                  ['clues', 'Clues', liveBal.statChips.infoDensity],
                  ['danger', 'Danger', liveBal.statChips.lethality],
                  ['deception', 'Deception', liveBal.statChips.misinfo],
                  ['wildcards', 'Wildcards', liveBal.statChips.chaos],
                ] as Array<[StatChipKey, string, string]>
              ).map(([key, label, value]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveChipInfo((cur) => (cur === key ? null : key))}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border transition ${
                    activeChipInfo === key
                      ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#F2DAB5]'
                      : 'velvet-hairline bg-[#0b0a09] text-[#E0C097] hover:border-[#A88B64]'
                  }`}
                  title={`Tap to explain ${label}`}
                >
                  <span>
                    {label}: <strong>{value}</strong>
                  </span>
                  <HelpCircle className="w-3 h-3 text-[#A88B64]" />
                </button>
              ))}
            </div>
          </div>

          {activeChipInfo && (
            <div className="p-3.5 rounded-xl bg-[#E0C097]/10 border border-[#E0C097]/40 text-xs flex items-start justify-between gap-3 animate-reveal-pop">
              <div className="space-y-0.5">
                <p className="font-semibold text-[#F2DAB5]">
                  {STAT_CHIP_EXPLAIN[activeChipInfo].title}
                </p>
                <p className="text-[#E0C097]/90 leading-relaxed">
                  {STAT_CHIP_EXPLAIN[activeChipInfo].body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveChipInfo(null)}
                className="text-[11px] text-[#A88B64] hover:text-[#E0C097] shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Visual Balance Gauge */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs tabular-nums">
              <span className="text-[#9CC2E8]">Town {liveBal.townPct}%</span>
              {liveBal.neutralPct > 0 && (
                <span className="text-[#E0C097]">Neutral {liveBal.neutralPct}%</span>
              )}
              <span className="text-[#F09A9B]">Syndicate {liveBal.syndicatePct}%</span>
            </div>
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#0b0a09] border velvet-hairline">
              <div
                style={{ width: `${liveBal.townPct}%` }}
                className="bg-[#3D6085] transition-all duration-300"
              />
              {liveBal.neutralPct > 0 && (
                <div
                  style={{ width: `${liveBal.neutralPct}%` }}
                  className="bg-[#A88B64] transition-all duration-300"
                />
              )}
              <div
                style={{ width: `${liveBal.syndicatePct}%` }}
                className="bg-[#8F2426] transition-all duration-300"
              />
            </div>
            <p className="text-[11px] text-[#A88B64] pt-0.5">{liveBal.coord.summary}</p>
          </div>

          {/* Expandable Detailed Balance Notes */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowJustification((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-[#A88B64] hover:text-[#E0C097] transition"
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  showJustification ? 'rotate-180' : ''
                }`}
              />
              <span>
                {showJustification ? 'Hide Detailed Balance Notes' : 'Why This Lineup Is Balanced'}
              </span>
            </button>

            {showJustification && (
              <div className="mt-3 pt-3 border-t velvet-hairline space-y-3">
                <div className="p-3.5 rounded-xl bg-[#0b0a09] border velvet-hairline space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
                    WHAT “{activeVibeMeta?.title.toUpperCase()}” MEANS
                  </p>
                  <p className="text-xs text-[#E0C097]/90 leading-relaxed">
                    {composedScript.vibeDescription}
                  </p>
                </div>

                <ul className="space-y-2 text-xs text-[#E0C097]/90 leading-relaxed">
                  {liveJustifications.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#A88B64] mt-0.5">•</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cast Lineup Grid */}
      <div className="velvet-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm tracking-[0.18em] uppercase text-[#F2DAB5]">
            CAST LINEUP ({customRoles.length} ROLES)
          </h3>
          <span className="text-[11px] text-[#A88B64]">
            Tap a role to swap · Book opens Role Codex
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {customRoles.map((roleId, idx) => {
            const def = getRoleDef(roleId);
            const borderTone =
              def.faction === 'syndicate'
                ? 'border-[#8F2426]/60 hover:border-[#b83235]'
                : def.faction === 'town'
                ? 'border-[#3D6085]/55 hover:border-[#5b86b5]'
                : 'border-[#A88B64]/55 hover:border-[#E0C097]/80';
            return (
              <div
                key={`${roleId}-${idx}`}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl bg-[#0b0a09] border transition ${borderTone}`}
              >
                <button
                  type="button"
                  onClick={() => openCodex(roleId)}
                  className="p-2 rounded-lg bg-[#141210] border velvet-hairline hover:border-[#E0C097] shrink-0"
                  title={`Open ${def.name} Codex`}
                >
                  <RoleEmblem emblem={def.emblem} faction={def.faction} size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setSwapSlotIndex(idx)}
                  className="flex-1 min-w-0 flex items-center gap-1 text-left group rounded focus:outline-none py-1"
                  title={`Swap ${def.name} with recommended alternatives`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-[#F2DAB5] group-hover:text-white truncate leading-tight">
                      {def.name}
                    </p>
                    <p className="text-[10px] uppercase tracking-widest text-[#A88B64] truncate mt-0.5 leading-tight">
                      {def.faction} · Tier {def.tier}
                    </p>
                  </div>
                  <span className="w-8 h-8 flex items-center justify-center rounded-lg text-[#A88B64] group-hover:text-[#E0C097] group-hover:bg-white/5 shrink-0 transition">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openCodex(roleId)}
                  className="w-8 h-8 rounded-lg hover:bg-white/5 text-[#A88B64] hover:text-[#E0C097] shrink-0 flex items-center justify-center transition"
                  aria-label={`View ${def.name} dossier`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Desktop Footer CTAs */}
      <div className="hidden sm:flex flex-row gap-3">
        <button
          type="button"
          onClick={() => setActiveStep('rules')}
          className="w-1/3 py-3.5 px-4 rounded-xl border velvet-hairline text-xs uppercase tracking-[0.18em] text-[#E0C097] hover:bg-white/5 flex items-center justify-center gap-2 transition"
        >
          <SlidersHorizontal className="w-4 h-4" /> Tune House Rules
        </button>
        <button
          type="button"
          disabled={playerNames.length < 4}
          onClick={startNewGame}
          className="w-2/3 py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#8F2426] to-[#a82b2e] hover:from-[#a42c2e] hover:to-[#bc3538] text-[#F2DAB5] font-display text-sm font-semibold tracking-[0.2em] uppercase flex items-center justify-center gap-2 transition shadow-[0_10px_28px_rgba(143,36,38,0.45)] disabled:opacity-40"
        >
          <Play className="w-4 h-4" /> Deal Roles &amp; Open Grimoire
        </button>
      </div>

      {/* Sticky Mobile Action Bar (above Mobile Bottom Nav) */}
      <div className="sm:hidden fixed bottom-[58px] inset-x-0 z-20 px-3 py-2.5 bg-[#0b0a09]/92 backdrop-blur-md border-t velvet-hairline flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveStep('rules')}
          className="px-3.5 py-3 min-h-[44px] rounded-xl border velvet-hairline bg-[#141210] text-xs uppercase tracking-wider text-[#E0C097] flex items-center justify-center gap-1.5 shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" /> Rules
        </button>
        <button
          type="button"
          disabled={playerNames.length < 4}
          onClick={startNewGame}
          className="flex-1 py-3 px-4 min-h-[44px] rounded-xl bg-gradient-to-r from-[#8F2426] to-[#a82b2e] text-[#F2DAB5] font-display text-xs font-semibold tracking-[0.18em] uppercase flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(143,36,38,0.5)] disabled:opacity-40 active:scale-[0.98] transition"
        >
          <Play className="w-3.5 h-3.5" /> Deal Roles
        </button>
      </div>

      {/* Smart Role Swapper Modal */}
      <RoleSwapModal
        open={swapSlotIndex !== null}
        slotIndex={swapSlotIndex ?? 0}
        currentRoles={customRoles}
        vibe={selectedVibe}
        settings={settings}
        onSelectRole={(newRole) => {
          if (swapSlotIndex !== null) {
            replaceRoleAt(swapSlotIndex, newRole);
          }
        }}
        onOpenCodex={(id) => openCodex(id)}
        onClose={() => setSwapSlotIndex(null)}
      />
    </div>
  );
}
