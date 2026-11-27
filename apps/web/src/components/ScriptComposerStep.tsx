'use client';

import { useEffect, useState } from 'react';
import {
  buildDetailedJustification,
  evaluateLineupBalance,
  getRoleDef,
  type ScriptVibe,
} from '@velvet/engine';
import { useVelvetStore } from '@/lib/store';
import { RoleEmblem } from './RoleEmblem';
import { RoleSwapModal } from './RoleSwapModal';
import {
  ArrowLeftRight,
  BookOpen,
  ChevronDown,
  Dices,
  HelpCircle,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

const VIBES: Array<{ id: ScriptVibe; title: string; subtitle: string }> = [
  {
    id: 'classic_noir',
    title: 'Classic Noir',
    subtitle: 'Straightforward clues & classic deduction — best for first-time groups',
  },
  {
    id: 'smoke_and_mirrors',
    title: 'Smoke & Mirrors',
    subtitle: 'High-suspicion mystery — clues can be secretly twisted, so verify every story',
  },
  {
    id: 'bloodbath',
    title: 'Bloodbath',
    subtitle: 'Fast, high-action rounds — extra night attackers and lone killers raise the stakes',
  },
  {
    id: 'chaos_and_wildcards',
    title: 'Chaos & Wildcards',
    subtitle: 'Unpredictable twists — wild third-party goals, swapped rooms & bold daytime gambits',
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

  const isCustomized =
    Boolean(composedScript) &&
    customRoles.length === composedScript!.roles.length &&
    customRoles.some((r, i) => r !== composedScript!.roles[i]);

  return (
    <div className="space-y-6">
      {/* Vibe Selector */}
      <div className="velvet-card rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#A88B64]">
              THE MATCHMAKER · AUTO-BALANCED LINEUPS
            </p>
            <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
              CHOOSE TONIGHT’S GAME STYLE ({playerNames.length} SEATS)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => generateScript()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E0C097]/45 text-xs uppercase tracking-widest text-[#E0C097] hover:bg-[#E0C097]/10 transition"
          >
            <Dices className="w-4 h-4" /> Fresh Re-Roll
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {VIBES.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVibe(v.id)}
              className={`p-3.5 rounded-lg border text-left transition ${
                selectedVibe === v.id
                  ? 'border-[#E0C097] bg-[#E0C097]/12'
                  : 'velvet-hairline bg-[#0E0D0B] hover:border-[#A88B64]/60'
              }`}
            >
              <p className="font-display text-sm tracking-wider text-[#E0C097]">{v.title}</p>
              <p className="text-[11px] text-[#A88B64] mt-1 leading-snug">{v.subtitle}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Script Balance & Optional Beginner-Friendly Justification Card (Updates Live on Role Swaps!) */}
      {composedScript && liveBal && (
        <div className="velvet-card rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E0C097]" />
              <h3 className="font-display text-sm tracking-[0.18em] uppercase text-[#E0C097]">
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
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border transition ${
                    activeChipInfo === key
                      ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#E0C097]'
                      : 'velvet-hairline bg-[#0E0D0B] text-[#E0C097] hover:border-[#A88B64]'
                  }`}
                  title={`Tap to explain ${label}`}
                >
                  <span>
                    {label}: <strong>{value}</strong>
                  </span>
                  <HelpCircle className="w-2.5 h-2.5 text-[#A88B64]" />
                </button>
              ))}
            </div>
          </div>

          {activeChipInfo && (
            <div className="p-3 rounded-lg bg-[#E0C097]/10 border border-[#E0C097]/40 text-xs flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <p className="font-semibold text-[#E0C097]">
                  {STAT_CHIP_EXPLAIN[activeChipInfo].title}
                </p>
                <p className="text-[#E0C097]/90 leading-relaxed">
                  {STAT_CHIP_EXPLAIN[activeChipInfo].body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveChipInfo(null)}
                className="text-[10px] text-[#A88B64] hover:text-[#E0C097] shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Visual Balance Gauge (Live) */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs tabular-nums">
              <span className="text-[#9CC2E8]">Town {liveBal.townPct}%</span>
              {liveBal.neutralPct > 0 && (
                <span className="text-[#E0C097]">Neutral {liveBal.neutralPct}%</span>
              )}
              <span className="text-[#F09A9B]">Syndicate {liveBal.syndicatePct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#0E0D0B] border velvet-hairline">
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

          {/* Optional Expandable Beginner-Friendly Breakdown */}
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
                {showJustification
                  ? 'Hide How This Game Plays Out'
                  : 'How This Game Plays Out & Why It’s Balanced'}
              </span>
            </button>

            {showJustification && (
              <div className="mt-3 pt-3 border-t velvet-hairline space-y-3">
                <div className="p-3.5 rounded-lg bg-[#0E0D0B] border velvet-hairline space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
                    WHAT “{activeVibeMeta?.title.toUpperCase()}” MEANS
                  </p>
                  <p className="text-xs text-[#E0C097]/90 leading-relaxed">
                    {composedScript.vibeDescription}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
                    HOW THIS EXACT CAST WORKS TOGETHER
                  </p>
                  <ul className="space-y-2.5 text-xs text-[#E0C097]/90 leading-relaxed">
                    {liveJustifications.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#A88B64] mt-0.5">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cast Lineup Grid — Click any card to open Smart Role Swapper Modal */}
      <div className="velvet-card rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm tracking-[0.18em] uppercase text-[#E0C097]">
            CAST LINEUP ({customRoles.length} ROLES)
          </h3>
          <span className="text-[11px] text-[#A88B64]">
            Tap any role to swap with tailored recommendations · Book icon opens Role Codex
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {customRoles.map((roleId, idx) => {
            const def = getRoleDef(roleId);
            const borderTone =
              def.faction === 'syndicate'
                ? 'border-[#8F2426]/60 hover:border-[#8F2426]'
                : def.faction === 'town'
                ? 'border-[#3D6085]/55 hover:border-[#3D6085]'
                : 'border-[#A88B64]/55 hover:border-[#E0C097]/75';
            return (
              <div
                key={`${roleId}-${idx}`}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg bg-[#0E0D0B] border transition ${borderTone}`}
              >
                <button
                  type="button"
                  onClick={() => openCodex(roleId)}
                  className="p-2 rounded-md bg-[#141210] border velvet-hairline hover:border-[#E0C097] shrink-0"
                  title={`Open ${def.name} Codex`}
                >
                  <RoleEmblem emblem={def.emblem} faction={def.faction} size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setSwapSlotIndex(idx)}
                  className="flex-1 min-w-0 flex items-center gap-1 text-left group rounded focus:outline-none"
                  title={`Swap ${def.name} with recommended alternatives`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[#E0C097] group-hover:text-white truncate leading-tight">
                      {def.name}
                    </p>
                    <p className="text-[10px] uppercase tracking-widest text-[#A88B64] truncate mt-0.5 leading-tight">
                      {def.faction} · Tier {def.tier}
                    </p>
                  </div>
                  <span className="w-7 h-7 flex items-center justify-center rounded text-[#A88B64] group-hover:text-[#E0C097] group-hover:bg-white/5 shrink-0 transition">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openCodex(roleId)}
                  className="w-7 h-7 rounded hover:bg-white/5 text-[#A88B64] hover:text-[#E0C097] shrink-0 flex items-center justify-center transition"
                  aria-label={`View ${def.name} dossier`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer CTAs */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={() => setActiveStep('rules')}
          className="sm:w-1/3 py-3 px-4 rounded-xl border velvet-hairline text-xs uppercase tracking-[0.18em] text-[#E0C097] hover:bg-white/5 flex items-center justify-center gap-2"
        >
          <SlidersHorizontal className="w-4 h-4" /> Tune House Rules
        </button>
        <button
          type="button"
          disabled={playerNames.length < 4}
          onClick={startNewGame}
          className="sm:w-2/3 py-3.5 px-5 rounded-xl bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] font-display text-sm font-semibold tracking-[0.2em] uppercase flex items-center justify-center gap-2 transition shadow-lg disabled:opacity-40"
        >
          <Play className="w-4 h-4" /> Deal Roles & Open Grimoire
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
