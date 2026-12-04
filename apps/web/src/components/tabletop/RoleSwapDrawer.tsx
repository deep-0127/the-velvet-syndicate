'use client';

import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import {
  getRoleDef,
  getRoleSwapRecommendations,
  type Faction,
  type GameSettings,
  type RoleDefinition,
  type RoleId,
  type ScriptVibe,
} from '@velvet/engine';
import {
  formatTierRoman,
  getFactionAccent,
  getFactionLabel,
  getRoleStillPlate,
} from '@/lib/landingData';
import { parlorAudio } from '@/lib/parlorAudio';

interface RoleSwapDrawerProps {
  open: boolean;
  slotIndex: number | null;
  currentRoles: RoleId[];
  vibe: ScriptVibe;
  settings: GameSettings;
  onClose: () => void;
  onSelectRole: (slotIndex: number, roleId: RoleId) => void;
  onInspectRole: (role: RoleDefinition) => void;
}

const FACTION_TABS: ReadonlyArray<{ id: Faction | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'town', label: 'Town' },
  { id: 'syndicate', label: 'Syndicate' },
  { id: 'neutral', label: 'Neutral' },
];

export function RoleSwapDrawer({
  open,
  slotIndex,
  currentRoles,
  vibe,
  settings,
  onClose,
  onSelectRole,
  onInspectRole,
}: RoleSwapDrawerProps) {
  const [factionFilter, setFactionFilter] = useState<Faction | 'all'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setFactionFilter('all');
    setQuery('');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, slotIndex, onClose]);

  const currentRoleDef =
    slotIndex !== null && currentRoles[slotIndex]
      ? getRoleDef(currentRoles[slotIndex]!)
      : null;

  const recommendations = useMemo(() => {
    if (!open || slotIndex === null) return [];
    return getRoleSwapRecommendations({
      currentRoles,
      slotIndex,
      vibe,
      settings,
    });
  }, [open, slotIndex, currentRoles, vibe, settings]);

  const filteredRecs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recommendations.filter((rec) => {
      const def = getRoleDef(rec.roleId);
      if (factionFilter !== 'all' && def.faction !== factionFilter) return false;
      if (!q) return true;
      return (
        def.name.toLowerCase().includes(q) ||
        def.tagline.toLowerCase().includes(q) ||
        rec.reason.toLowerCase().includes(q) ||
        rec.badge.toLowerCase().includes(q)
      );
    });
  }, [recommendations, factionFilter, query]);

  if (!open || slotIndex === null || !currentRoleDef) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-swap-drawer-title"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl h-full flex flex-col bg-[#0B0B0D] border-l border-[#D4B47C]/40 shadow-[0_0_80px_rgba(0,0,0,0.95)] overflow-hidden">
        {/* Pinned Drawer Header */}
        <div className="shrink-0 px-5 sm:px-6 py-4 sm:py-5 border-b border-[#F0ECE4]/12 bg-[#08080A] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C] tabular-nums">
              Smart Role Swapper · Slot {String(slotIndex + 1).padStart(2, '0')}
            </p>
            <h2
              id="role-swap-drawer-title"
              className="mt-1 font-display text-2xl text-[#F0ECE4] truncate"
            >
              Replace {currentRoleDef.name}
            </h2>
            <p className="mt-1 text-xs text-[#98938B]">
              Ranked by balance impact, vibe fit, and counterplay against your current cast.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close role swapper"
            className="shrink-0 w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/18 hover:border-[#D4B47C] text-[#A8A39B] hover:text-[#F0ECE4] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Faction Filter Controls */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-[#F0ECE4]/12 bg-[#0D0D10] space-y-3">
          <div className="flex items-center border border-[#F0ECE4]/18 bg-[#070708] focus-within:border-[#D4B47C]">
            <Search className="w-4 h-4 ml-3.5 text-[#8E8A84] shrink-0" aria-hidden="true" />
            <label htmlFor="swap-role-search" className="sr-only">
              Search replacement roles
            </label>
            <input
              id="swap-role-search"
              type="text"
              value={query}
              suppressHydrationWarning
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roles by name, ability, or synergy..."
              className="flex-1 min-w-0 min-h-[42px] px-3 py-2 bg-transparent text-sm text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear role search"
                className="px-3 text-[#8E8A84] hover:text-[#F0ECE4] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter replacement roles by faction"
              className="inline-flex items-center p-1 bg-[#070708] border border-[#F0ECE4]/14"
            >
              {FACTION_TABS.map((tab) => {
                const active = factionFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFactionFilter(tab.id)}
                    className={`min-h-[34px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1A191D] text-[#F0ECE4]'
                        : 'text-[#8E8A84] hover:text-[#CFC8BC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span className="font-mono text-[11px] text-[#8E8A84] tabular-nums">
              {filteredRecs.length} {filteredRecs.length === 1 ? 'role' : 'roles'}
            </span>
          </div>
        </div>

        {/* Scrollable Ranked Recommendations List */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[#F0ECE4]/10">
          {filteredRecs.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2">
              <p className="font-display text-lg text-[#F0ECE4]">No matching roles</p>
              <p className="text-xs text-[#98938B]">
                Clear your search or switch faction filters to browse all available replacements.
              </p>
            </div>
          ) : (
            filteredRecs.map((rec) => {
              const def = getRoleDef(rec.roleId);
              const accent = getFactionAccent(def.faction);
              const isCaution = rec.badge === 'Caution';
              return (
                <div
                  key={rec.roleId}
                  className="px-5 sm:px-6 py-4 hover:bg-[#131216] transition-colors space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className="w-11 h-12 rounded-[2px] border overflow-hidden shrink-0 bg-[#070709]"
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
                        <p className="text-sm sm:text-base font-medium text-[#F0ECE4] leading-snug">
                          {def.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#98938B] tabular-nums">
                          <span style={{ color: accent }}>{getFactionLabel(def.faction)}</span>
                          {' · '}Tier {formatTierRoman(def.tier)}
                          {' · '}
                          <span
                            className={
                              isCaution
                                ? 'text-[#E87C82]'
                                : rec.isRecommended
                                ? 'text-[#D4B47C]'
                                : 'text-[#A8A39B]'
                            }
                          >
                            {rec.badge}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          parlorAudio.playFoley('paper');
                          onInspectRole(def);
                        }}
                        aria-label={`Inspect ${def.name} dossier`}
                        className="w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/14 hover:border-[#D4B47C]/60 text-[#98938B] hover:text-[#F0ECE4] transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          parlorAudio.playFoley('brass');
                          onSelectRole(slotIndex, rec.roleId);
                          onClose();
                        }}
                        aria-label={`Swap in ${def.name}`}
                        className={`min-h-[40px] px-3.5 py-2 rounded-[2px] border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isCaution
                            ? 'border-[#E87C82]/45 text-[#E87C82] hover:bg-[#A61C26] hover:text-[#F0ECE4] hover:border-[#A61C26]'
                            : 'border-[#D4B47C]/60 text-[#F0ECE4] hover:bg-[#D4B47C] hover:text-[#070708]'
                        }`}
                      >
                        Use Role
                      </button>
                    </div>
                  </div>

                  <p
                    className={`text-xs leading-relaxed ${
                      isCaution ? 'text-[#E87C82]' : 'text-[#CFC8BC]'
                    }`}
                  >
                    {rec.reason}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#8E8A84] tabular-nums">
                    <span>
                      Projected odds: Town {rec.projectedTownPct}% · Syndicate{' '}
                      {rec.projectedSyndicatePct}%
                      {rec.projectedNeutralPct > 0
                        ? ` · Neutral ${rec.projectedNeutralPct}%`
                        : ''}
                    </span>
                    {rec.coordinationNote && (
                      <span className="text-[#D4B47C]">{rec.coordinationNote}</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
