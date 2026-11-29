'use client';

import { getRoleDef, ROLE_LIST, type Faction, type RoleId } from '@velvet/engine';
import { ArrowLeft, ChevronDown, ChevronRight, HelpCircle, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { RoleEmblem } from './RoleEmblem';

export type CodexTarget = RoleId | 'browse' | null;

interface RoleCodexModalProps {
  roleId: CodexTarget;
  onSelectRole: (id: RoleId) => void;
  onClose: () => void;
}

const FACTION_BADGE: Record<Faction, string> = {
  town: 'border-[#3D6085] bg-[#3D6085]/20 text-[#9CC2E8]',
  syndicate: 'border-[#8F2426] bg-[#8F2426]/25 text-[#F09A9B]',
  neutral: 'border-[#A88B64] bg-[#A88B64]/20 text-[#E0C097]',
};

const FACTION_GROUPS: Array<{ id: Faction; label: string; headerCls: string; dotCls: string }> = [
  { id: 'syndicate', label: 'The Velvet Syndicate', headerCls: 'text-[#F09A9B]', dotCls: 'bg-[#8F2426]' },
  { id: 'town', label: 'Town', headerCls: 'text-[#9CC2E8]', dotCls: 'bg-[#3D6085]' },
  { id: 'neutral', label: 'Neutral Wildcards', headerCls: 'text-[#E0C097]', dotCls: 'bg-[#A88B64]' },
];

const FACTION_EXPLAIN: Record<Faction, { title: string; body: string }> = {
  town: {
    title: 'Town (The Majority)',
    body: 'Town guests do not know who anyone else is. They work together during daytime debates and vote out every Syndicate member and independent killer to win.',
  },
  syndicate: {
    title: 'The Velvet Syndicate (Mafia)',
    body: 'The hidden minority who eliminate guests at night and blend in by day. The Syndicate wins as soon as their living numbers equal or outnumber the remaining Town.',
  },
  neutral: {
    title: 'Neutral (Independent Wildcard)',
    body: 'Neutrals are on neither Town’s nor the Syndicate’s side—they chase their own personal victory goal (such as surviving to the end, getting voted out, or outlasting everyone).',
  },
};

const TIER_EXPLAIN: Record<1 | 2 | 3, { title: string; body: string }> = {
  1: {
    title: 'Tier 1 — Core Classic Role',
    body: 'Beginner-friendly foundational role with straightforward rules that can be explained in 10 seconds—ideal for any group.',
  },
  2: {
    title: 'Tier 2 — Tactical & Deception Role',
    body: 'Intermediate role that adds deeper night strategy, surveillance, role-hiding, or third-party win paths.',
  },
  3: {
    title: 'Tier 3 — Advanced & Wildcard Role',
    body: 'High-twist role featuring secret misinformation, target-swapping, or dramatic daytime gambits for groups who want maximum intrigue.',
  },
};

function getDefenseExplanation(tier: number): { title: string; body: string } {
  if (tier === 1) {
    return {
      title: 'Tier 1 Passive Defense (Basic Protection)',
      body: 'Automatically survives standard night attacks (like a Mafioso hit, Vigilante shot, or Serial Killer stab) every night without needing a Doctor. Still eliminated by daytime votes or stronger Tier 2+ kills (Bodyguard counter-kill, Arsonist Ignite, Veteran Alert, Jester Haunt).',
    };
  }
  return {
    title: `Tier ${tier} Passive Defense`,
    body: `Automatically blocks any night attack weaker than Tier ${tier}. Daytime votes and Tier 3 Unstoppable kills still eliminate this guest.`,
  };
}

type ActiveTermKey = 'faction' | 'tier' | 'defense' | null;

export function RoleCodexModal({ roleId, onSelectRole, onClose }: RoleCodexModalProps) {
  const [query, setQuery] = useState('');
  const [mobileView, setMobileView] = useState<'list' | 'detail'>(
    roleId === 'browse' ? 'list' : 'detail'
  );
  const [openFactions, setOpenFactions] = useState<Record<Faction, boolean>>({
    syndicate: true,
    town: true,
    neutral: true,
  });
  const [activeTerm, setActiveTerm] = useState<ActiveTermKey>(null);

  // Swipe-to-dismiss mobile sheet state
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartYRef = useRef<number | null>(null);
  const dragStartTimeRef = useRef<number>(0);

  // Sync mobile screen state whenever modal opens or roleId changes
  useEffect(() => {
    setActiveTerm(null);
    setDragY(0);
    setIsDragging(false);
    if (roleId === 'browse') {
      setMobileView('list');
    } else if (roleId) {
      setMobileView('detail');
    }
  }, [roleId]);

  // Predictive Back Gesture support on mobile: pressing browser/OS back from detail returns to Roles list
  useEffect(() => {
    if (!roleId) return;
    const onPopState = () => {
      if (mobileView === 'detail') {
        setMobileView('list');
      } else {
        onClose();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [roleId, mobileView, onClose]);

  // Keyboard navigation (Esc to close)
  useEffect(() => {
    if (!roleId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [roleId, onClose]);

  if (!roleId) return null;

  const activeRoleId: RoleId = roleId === 'browse' ? 'godfather' : roleId;
  const def = getRoleDef(activeRoleId);
  const q = query.trim().toLowerCase();
  const filtered = ROLE_LIST.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.faction.toLowerCase().includes(q) ||
      r.tagline.toLowerCase().includes(q)
  );

  const grouped = FACTION_GROUPS.map((g) => ({
    ...g,
    roles: filtered.filter((r) => r.faction === g.id),
  })).filter((g) => g.roles.length > 0);

  const toggleFaction = (f: Faction) =>
    setOpenFactions((prev) => ({ ...prev, [f]: !prev[f] }));

  const activeExplanation =
    activeTerm === 'faction'
      ? FACTION_EXPLAIN[def.faction]
      : activeTerm === 'tier'
      ? TIER_EXPLAIN[def.tier]
      : activeTerm === 'defense' && def.passiveDefense > 0
      ? getDefenseExplanation(def.passiveDefense)
      : null;

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartYRef.current = e.clientY;
    dragStartTimeRef.current = performance.now();
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStartYRef.current === null) return;
    const delta = e.clientY - dragStartYRef.current;
    // Rubber-band upward resistance, 1:1 downward pull
    setDragY(delta > 0 ? delta : delta * 0.18);
  };

  const handleDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStartYRef.current === null) return;
    const delta = e.clientY - dragStartYRef.current;
    const elapsed = Math.max(1, performance.now() - dragStartTimeRef.current);
    const velocity = delta / elapsed; // px/ms
    setIsDragging(false);
    dragStartYRef.current = null;
    if (delta > 110 || (delta > 45 && velocity > 0.45)) {
      onClose();
    } else {
      setDragY(0);
    }
  };

  const handleOpenRoleDetail = (id: RoleId) => {
    onSelectRole(id);
    if (mobileView === 'list' && typeof window !== 'undefined') {
      window.history.pushState({ tvsCodexDetail: id }, '');
    }
    setMobileView('detail');
  };

  const roleListContent = (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-[#100e0c]">
      <div className="p-3 sm:p-3.5 border-b velvet-hairline shrink-0 space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-[#A88B64] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search all ${ROLE_LIST.length} roles...`}
            className="w-full bg-[#0b0a09] border velvet-hairline rounded-xl pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm md:text-xs text-[#E0C097] placeholder:text-[#A88B64]/55 focus:outline-none focus:border-[#E0C097]"
          />
        </div>
        <p className="text-[10px] text-[#A88B64] tabular-nums px-0.5">
          Showing {filtered.length} of {ROLE_LIST.length} roles · Tap any role to inspect
        </p>
      </div>

      <div className="overflow-y-auto p-2.5 space-y-3 flex-1 min-h-0 pb-safe">
        {grouped.map((group) => {
          const isOpen = q.length > 0 || openFactions[group.id];
          return (
            <div key={group.id} className="space-y-1.5">
              <button
                type="button"
                onClick={() => toggleFaction(group.id)}
                className="w-full px-2.5 py-2.5 min-h-[44px] rounded-lg hover:bg-white/5 flex items-center justify-between border-b velvet-hairline/60 transition text-left"
              >
                <span className="inline-flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${group.dotCls}`} />
                  <span
                    className={`text-[11px] md:text-[10px] font-semibold uppercase tracking-[0.2em] ${group.headerCls}`}
                  >
                    {group.label}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A88B64] tabular-nums">
                  <span>{group.roles.length}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </span>
              </button>

              {isOpen && (
                <div className="space-y-1">
                  {group.roles.map((r) => {
                    const isSelected = roleId !== 'browse' && r.id === activeRoleId;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleOpenRoleDetail(r.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[52px] md:min-h-[44px] rounded-xl text-left transition active:scale-[0.99] ${
                          isSelected
                            ? 'bg-[#E0C097]/15 border border-[#E0C097]/45 text-[#F2DAB5]'
                            : 'border border-transparent hover:bg-white/5 text-[#E0C097]/85'
                        }`}
                      >
                        <div className="p-2 md:p-1.5 rounded-lg bg-[#0b0a09] border velvet-hairline shrink-0">
                          <RoleEmblem emblem={r.emblem} faction={r.faction} size={18} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm md:text-xs font-medium truncate leading-snug">
                            {r.name}
                          </p>
                          <p className="md:hidden text-[11px] text-[#A88B64] truncate mt-0.5">
                            {r.tagline}
                          </p>
                        </div>
                        <span className="text-[10px] uppercase tracking-wider text-[#A88B64] tabular-nums shrink-0">
                          T{r.tier}
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#A88B64]/60 md:hidden shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const detailContent = (
    <div className="flex-1 p-4 sm:p-6 overflow-y-auto min-h-0 space-y-5 pb-safe animate-reveal-pop">
      <div className="flex items-start gap-3.5 sm:gap-4">
        <div className="p-3.5 rounded-2xl bg-[#0b0a09] border border-[#E0C097]/30 shrink-0 shadow-inner">
          <RoleEmblem emblem={def.emblem} faction={def.faction} size={38} />
        </div>
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-2xl sm:text-3xl tracking-wider text-[#F2DAB5]">
              {def.name}
            </h3>
            <button
              type="button"
              onClick={() => setActiveTerm((t) => (t === 'faction' ? null : 'faction'))}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[10px] uppercase tracking-widest rounded-lg border transition hover:brightness-125 ${FACTION_BADGE[def.faction]}`}
              title="Tap to explain faction"
            >
              {def.faction}
              <HelpCircle className="w-3 h-3 opacity-75" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTerm((t) => (t === 'tier' ? null : 'tier'))}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[10px] uppercase tracking-widest rounded-lg border transition tabular-nums ${
                activeTerm === 'tier'
                  ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#E0C097]'
                  : 'velvet-hairline text-[#A88B64] hover:text-[#E0C097]'
              }`}
              title="Tap to explain Tier"
            >
              Tier {def.tier}
              <HelpCircle className="w-3 h-3 opacity-75" />
            </button>
            {def.passiveDefense > 0 && (
              <button
                type="button"
                onClick={() => setActiveTerm((t) => (t === 'defense' ? null : 'defense'))}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[10px] uppercase tracking-widest rounded-lg border transition tabular-nums ${
                  activeTerm === 'defense'
                    ? 'border-[#86D3AE] bg-[#2D6A4F]/35 text-[#E0C097]'
                    : 'border-[#2D6A4F] bg-[#2D6A4F]/20 text-[#86D3AE] hover:brightness-125'
                }`}
                title="Tap to explain Passive Defense"
              >
                Tier {def.passiveDefense} Defense
                <HelpCircle className="w-3 h-3 opacity-75" />
              </button>
            )}
          </div>
          <p className="font-serif-quote italic text-base sm:text-lg text-[#D6BE9B]">
            “{def.tagline}”
          </p>
        </div>
      </div>

      {/* Tappable Term Explanation Card */}
      {activeExplanation && (
        <div className="p-3.5 rounded-xl bg-[#E0C097]/10 border border-[#E0C097]/40 text-xs space-y-1 animate-reveal-pop">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-[#F2DAB5]">{activeExplanation.title}</p>
            <button
              type="button"
              onClick={() => setActiveTerm(null)}
              className="text-[11px] text-[#A88B64] hover:text-[#E0C097] px-2 py-1"
            >
              Dismiss
            </button>
          </div>
          <p className="text-[#E0C097]/90 leading-relaxed">{activeExplanation.body}</p>
        </div>
      )}

      <div className="p-4 rounded-xl bg-[#0b0a09] border velvet-hairline space-y-1.5">
        <p className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">Ability</p>
        <p className="text-sm text-[#F2DAB5]/95 leading-relaxed">{def.ability}</p>
      </div>

      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
          Edge Cases &amp; Priority Rules
        </p>
        <ul className="space-y-2 text-sm text-[#E0C097]/90">
          {def.edgeCases.map((ec, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="text-[#A88B64] mt-1">•</span>
              <span className="leading-relaxed">{ec}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-4 rounded-xl bg-[#8F2426]/12 border border-[#8F2426]/40 space-y-1.5">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#F09A9B]">How to Bluff</p>
          <p className="text-xs sm:text-sm text-[#E0C097]/90 leading-relaxed">{def.howToBluff}</p>
        </div>
        <div className="p-4 rounded-xl bg-[#3D6085]/12 border border-[#3D6085]/40 space-y-1.5">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#9CC2E8]">How to Counter</p>
          <p className="text-xs sm:text-sm text-[#E0C097]/90 leading-relaxed">{def.howToCounter}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Role Codex"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          transform: dragY !== 0 ? `translateY(${dragY}px)` : undefined,
          transition: isDragging ? 'none' : 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)',
        }}
        className="velvet-card w-full max-w-5xl h-[94dvh] sm:h-[86vh] rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col"
      >
        {/* Mobile Swipe-to-Dismiss Drag Handle */}
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          className="sm:hidden flex items-center justify-center pt-2.5 pb-1 bg-[#141210] touch-none cursor-grab active:cursor-grabbing shrink-0"
          aria-label="Swipe down to dismiss Role Codex"
        >
          <div className="w-11 h-1.5 rounded-full bg-[#A88B64]/45" />
        </div>

        {/* Sticky Top Header — Shows Back to Roles Arrow on Mobile Detail View */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b velvet-hairline bg-[#141210] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {mobileView === 'detail' && (
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl bg-[#0b0a09] border border-[#E0C097]/35 text-xs font-medium text-[#F2DAB5] active:scale-[0.97] transition shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Roles</span>
              </button>
            )}
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[10px] tracking-[0.24em] uppercase text-[#A88B64] truncate tabular-nums">
                ROLE CODEX · {ROLE_LIST.length} ROLES
              </p>
              <h2 className="font-display text-sm sm:text-lg tracking-wider text-[#F2DAB5] truncate">
                {mobileView === 'list' ? 'ALL ROLES' : def.name.toUpperCase()}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <kbd className="hidden md:inline-flex px-2 py-0.5 rounded border velvet-hairline bg-[#080707] text-[10px] font-mono text-[#A88B64]">
              ESC
            </kbd>
            <button
              type="button"
              onClick={onClose}
              className="p-2 min-w-[44px] min-h-[44px] rounded-xl border velvet-hairline text-[#A88B64] hover:text-[#E0C097] hover:bg-white/5 flex items-center justify-center transition shrink-0"
              aria-label="Close Role Codex"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Desktop Split Layout */}
        <div className="hidden md:grid md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          <div className="md:col-span-4 border-r velvet-hairline flex flex-col min-h-0 overflow-hidden">
            {roleListContent}
          </div>
          <div className="md:col-span-8 flex flex-col min-h-0 overflow-hidden">
            {detailContent}
          </div>
        </div>

        {/* Mobile Native Stack Layout: List First, Tap Role -> Detail with Top Back Arrow */}
        <div className="md:hidden flex-1 min-h-0 flex flex-col overflow-hidden">
          {mobileView === 'list' ? roleListContent : detailContent}
        </div>
      </div>
    </div>
  );
}
