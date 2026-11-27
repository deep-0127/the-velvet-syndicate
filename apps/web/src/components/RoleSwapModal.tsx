'use client';

import { useMemo, useState } from 'react';
import {
  getRoleDef,
  getRoleSwapRecommendations,
  type Faction,
  type GameSettings,
  type RoleId,
  type RoleSwapRecommendation,
  type ScriptVibe,
} from '@velvet/engine';
import { RoleEmblem } from './RoleEmblem';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  HelpCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

const TIER_HELP: Record<1 | 2 | 3, string> = {
  1: 'Tier 1 (Core Classic): Easy to learn in 10 seconds — ideal for first-time players.',
  2: 'Tier 2 (Tactical): Adds deeper night strategy, surveillance, or third-party goals.',
  3: 'Tier 3 (Advanced): High-twist roles with hidden misinformation or dramatic gambits.',
};

interface RoleSwapModalProps {
  open: boolean;
  slotIndex: number;
  currentRoles: RoleId[];
  vibe: ScriptVibe;
  settings: GameSettings;
  onSelectRole: (newRole: RoleId) => void;
  onOpenCodex: (roleId: RoleId) => void;
  onClose: () => void;
}

type FilterTab = 'recommended' | 'all' | Faction;

export function RoleSwapModal({
  open,
  slotIndex,
  currentRoles,
  vibe,
  settings,
  onSelectRole,
  onOpenCodex,
  onClose,
}: RoleSwapModalProps) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<FilterTab>('recommended');
  const [tierTip, setTierTip] = useState<1 | 2 | 3 | null>(null);

  const currentRoleId = currentRoles[slotIndex];
  const currentDef = currentRoleId ? getRoleDef(currentRoleId) : null;

  const allRecommendations = useMemo(() => {
    if (!open || !currentRoleId) return [];
    return getRoleSwapRecommendations({
      currentRoles,
      slotIndex,
      vibe,
      settings,
    });
  }, [open, currentRoleId, currentRoles, slotIndex, vibe, settings]);

  const matchesSearch = (rec: RoleSwapRecommendation, q: string) => {
    if (!q) return true;
    const def = getRoleDef(rec.roleId);
    return (
      def.name.toLowerCase().includes(q) ||
      def.faction.toLowerCase().includes(q) ||
      def.tagline.toLowerCase().includes(q) ||
      rec.reason.toLowerCase().includes(q)
    );
  };

  const q = search.trim().toLowerCase();

  // Split Recommended tab into: (1) Same-Faction Top Fits + (2) Other Factions Top Picks!
  const sameFactionRecommended = useMemo(() => {
    if (!currentDef) return [];
    return allRecommendations
      .filter(
        (rec) =>
          getRoleDef(rec.roleId).faction === currentDef.faction &&
          rec.badge !== 'Caution' &&
          matchesSearch(rec, q)
      )
      .slice(0, 6);
  }, [allRecommendations, currentDef, q]);

  const otherFactionRecommended = useMemo(() => {
    if (!currentDef) return [];
    return allRecommendations
      .filter(
        (rec) =>
          getRoleDef(rec.roleId).faction !== currentDef.faction &&
          rec.badge !== 'Caution' &&
          matchesSearch(rec, q)
      )
      .slice(0, 6);
  }, [allRecommendations, currentDef, q]);

  const flatFiltered = useMemo(() => {
    return allRecommendations.filter((rec) => {
      if (!matchesSearch(rec, q)) return false;
      if (tab === 'all') return true;
      return getRoleDef(rec.roleId).faction === tab;
    });
  }, [allRecommendations, q, tab]);

  if (!open || !currentDef || !currentRoleId) return null;

  const badgeStyle = (badge: string) => {
    switch (badge) {
      case 'Top Fit':
        return 'bg-[#E0C097]/20 border-[#E0C097]/60 text-[#E0C097]';
      case 'Balance Fit':
        return 'bg-[#2D6A4F]/20 border-[#2D6A4F]/60 text-[#86D3AE]';
      case 'Vibe Synergy':
        return 'bg-[#3D6085]/25 border-[#3D6085]/60 text-[#9CC2E8]';
      case 'Counterplay':
        return 'bg-[#A88B64]/20 border-[#A88B64]/60 text-[#E0C097]';
      case 'Caution':
        return 'bg-[#8F2426]/25 border-[#8F2426]/65 text-[#F09A9B]';
      default:
        return 'bg-[#141210] velvet-hairline text-[#A88B64]';
    }
  };

  const renderCard = (rec: RoleSwapRecommendation) => {
    const def = getRoleDef(rec.roleId);
    const borderTone =
      def.faction === 'syndicate'
        ? 'border-[#8F2426]/55 hover:border-[#8F2426]'
        : def.faction === 'town'
        ? 'border-[#3D6085]/50 hover:border-[#3D6085]'
        : 'border-[#A88B64]/50 hover:border-[#E0C097]/70';

    return (
      <div
        key={rec.roleId}
        className={`p-3.5 rounded-xl bg-[#0E0D0B] border transition ${borderTone} space-y-2`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-[#141210] border velvet-hairline shrink-0 mt-0.5">
              <RoleEmblem emblem={def.emblem} faction={def.faction} size={22} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="font-display text-sm tracking-wider text-[#E0C097]">{def.name}</h3>
                <span className="text-[10px] uppercase tracking-widest text-[#A88B64]">
                  {def.faction}
                </span>
                <button
                  type="button"
                  onClick={() => setTierTip((cur) => (cur === def.tier ? null : def.tier))}
                  className="inline-flex items-center gap-0.5 text-[10px] uppercase tracking-widest text-[#A88B64] hover:text-[#E0C097] transition"
                  title="Tap to explain Tier"
                >
                  Tier {def.tier}
                  <HelpCircle className="w-2.5 h-2.5 opacity-75" />
                </button>
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] uppercase tracking-wider inline-flex items-center gap-1 ${badgeStyle(
                    rec.badge
                  )}`}
                >
                  {rec.badge === 'Caution' && <AlertTriangle className="w-2.5 h-2.5" />}
                  {rec.badge}
                </span>
              </div>

              <p className="text-xs text-[#E0C097]/90 leading-relaxed">{rec.reason}</p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10px] tabular-nums">
                <span className="px-2 py-0.5 rounded bg-[#141210] border velvet-hairline text-[#A88B64]">
                  Projected Balance:{' '}
                  <strong className="text-[#9CC2E8]">{rec.projectedTownPct}% T</strong> /{' '}
                  <strong className="text-[#F09A9B]">{rec.projectedSyndicatePct}% S</strong>
                  {rec.projectedNeutralPct > 0 && (
                    <>
                      {' '}
                      / <strong className="text-[#E0C097]">{rec.projectedNeutralPct}% N</strong>
                    </>
                  )}
                </span>
                {rec.coordinationNote && (
                  <span className="px-2 py-0.5 rounded bg-[#141210] border velvet-hairline text-[#E0C097]/80">
                    {rec.coordinationNote}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenCodex(rec.roleId)}
              className="w-8 h-8 rounded-lg border velvet-hairline text-[#A88B64] hover:text-[#E0C097] flex items-center justify-center"
              title={`Inspect ${def.name} in Role Codex`}
            >
              <BookOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectRole(rec.roleId);
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-[#E0C097] hover:bg-[#ebd1ad] text-[#0E0D0B] text-[11px] font-semibold uppercase tracking-wider transition"
            >
              Select
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Swap Cast Role"
    >
      <div className="velvet-card w-full max-w-3xl h-[88vh] max-h-[88vh] rounded-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b velvet-hairline flex items-start justify-between gap-3 bg-[#141210] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-lg bg-[#0E0D0B] border velvet-hairline shrink-0">
              <RoleEmblem emblem={currentDef.emblem} faction={currentDef.faction} size={24} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#A88B64] inline-flex items-center gap-1.5">
                <ArrowLeftRight className="w-3 h-3 text-[#E0C097]" />
                REPLACING SLOT {slotIndex + 1} · {vibe.replace(/_/g, ' ').toUpperCase()}
              </p>
              <h2 className="font-display text-lg sm:text-xl tracking-wider text-[#E0C097] truncate">
                {currentDef.name}{' '}
                <span className="text-xs font-sans uppercase tracking-widest text-[#A88B64]">
                  ({currentDef.faction} · Tier {currentDef.tier})
                </span>
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border velvet-hairline text-[#A88B64] hover:text-[#E0C097] shrink-0"
            aria-label="Close role swapper"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-4 sm:px-6 py-3 border-b velvet-hairline bg-[#0E0D0B] flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between shrink-0">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['recommended', 'Recommended'],
                ['town', 'Town'],
                ['syndicate', 'Syndicate'],
                ['neutral', 'Neutral'],
                ['all', 'All Roles'],
              ] as Array<[FilterTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-2.5 py-1.5 rounded-md text-[11px] uppercase tracking-wider border transition inline-flex items-center gap-1 ${
                  tab === id
                    ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#E0C097]'
                    : 'velvet-hairline bg-[#141210] text-[#A88B64] hover:text-[#E0C097]'
                }`}
              >
                {id === 'recommended' && <Sparkles className="w-3 h-3" />}
                {label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#A88B64] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter roles or synergies..."
              className="w-full bg-[#141210] border velvet-hairline rounded-md pl-8 pr-2.5 py-1.5 text-xs text-[#E0C097] placeholder:text-[#A88B64]/60 focus:outline-none focus:border-[#E0C097]"
            />
          </div>
        </div>

        {tierTip && (
          <div className="px-4 sm:px-6 py-2.5 border-b velvet-hairline bg-[#E0C097]/10 text-xs text-[#E0C097] flex items-center justify-between gap-2 shrink-0">
            <span>{TIER_HELP[tierTip]}</span>
            <button
              type="button"
              onClick={() => setTierTip(null)}
              className="text-[10px] text-[#A88B64] hover:text-[#E0C097] shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scrollable Alternatives List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
          {tab === 'recommended' ? (
            <>
              {/* Section 1: Best Same-Faction Swaps */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E0C097]">
                    TOP {currentDef.faction.toUpperCase()} ALTERNATIVES (KEEPS FACTION COUNT)
                  </p>
                  <span className="text-[10px] text-[#A88B64]">
                    {sameFactionRecommended.length} picks
                  </span>
                </div>
                {sameFactionRecommended.length > 0 ? (
                  <div className="space-y-2.5">{sameFactionRecommended.map(renderCard)}</div>
                ) : (
                  <p className="text-xs text-[#A88B64] py-2">
                    No matching same-faction roles.
                  </p>
                )}
              </div>

              {/* Section 2: Top Picks From Other Factions */}
              <div className="space-y-2.5 pt-2 border-t velvet-hairline">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9CC2E8]">
                    TOP PICKS FROM OTHER FACTIONS (SHIFTS LINEUP DYNAMICS)
                  </p>
                  <span className="text-[10px] text-[#A88B64]">
                    {otherFactionRecommended.length} picks
                  </span>
                </div>
                {otherFactionRecommended.length > 0 ? (
                  <div className="space-y-2.5">{otherFactionRecommended.map(renderCard)}</div>
                ) : (
                  <p className="text-xs text-[#A88B64] py-2">
                    No matching cross-faction roles.
                  </p>
                )}
              </div>
            </>
          ) : flatFiltered.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <p className="text-xs text-[#A88B64]">
                No matching roles in this tab. Try switching to <strong>All Roles</strong>.
              </p>
              {tab !== 'all' && (
                <button
                  type="button"
                  onClick={() => setTab('all')}
                  className="px-3 py-1.5 rounded-md border velvet-hairline text-xs text-[#E0C097]"
                >
                  Show All 38 Alternatives
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">{flatFiltered.map(renderCard)}</div>
          )}
        </div>
      </div>
    </div>
  );
}
