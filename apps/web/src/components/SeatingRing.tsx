'use client';

import { getRoleDef, type PlayerState, type RoleId } from '@velvet/engine';
import { RoleEmblem } from './RoleEmblem';

interface SeatingRingProps {
  players: PlayerState[];
  round: number;
  revealHostSecrets: boolean;
  onSelectRole: (roleId: RoleId) => void;
}

function getSeatBadges(p: PlayerState, round: number): string[] {
  const badges: string[] = [];
  if (p.jailedThisNight) badges.push('🛡️');
  if (p.poisonedThisNight) badges.push('☠️');
  if (p.doused) badges.push('⛽');
  if (p.silencedUntilRound !== null && p.silencedUntilRound >= round) badges.push('🤐');
  if (p.framedThisNight) badges.push('🎭');
  if (!p.alive && !p.ghostVoteUsed) badges.push('👻');
  return badges;
}

export function SeatingRing({
  players,
  round,
  revealHostSecrets,
  onSelectRole,
}: SeatingRingProps) {
  const ordered = [...players].sort((a, b) => a.seatIndex - b.seatIndex);
  const count = ordered.length;
  const aliveCount = ordered.filter((p) => p.alive).length;

  return (
    <div className="velvet-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-mono-code uppercase tracking-[0.26em] text-[#A88B64]">
            THE VELVET TABLE · LIVE SEATING
          </p>
          <h3 className="font-display text-sm sm:text-base tracking-wider text-[#F3DDBB]">
            {aliveCount} ALIVE / {count} SEATED
          </h3>
        </div>
        <span className="text-[11px] text-[#A88B64]">
          🛡️ Jailed · ☠️ Poison · ⛽ Doused · 🤐 Silenced · 🎭 Framed · 👻 Ghost
        </span>
      </div>

      {/* Overhead Candlelit Circular Table (sm+) */}
      <div className="hidden sm:block relative w-full h-[380px] rounded-2xl velvet-table-surface border border-[#E0C097]/22 overflow-hidden">
        {/* Outer Engraved Brass Ring */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[76%] h-[78%] rounded-full border border-dashed border-[#A88B64]/20" />
        {/* Center Parlor Table */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[48%] h-[44%] rounded-full border border-[#E0C097]/30 bg-gradient-to-b from-[#1a1411]/95 to-[#0c0a09]/95 shadow-[inset_0_0_40px_rgba(0,0,0,0.85),0_0_50px_rgba(224,192,151,0.08)] flex flex-col items-center justify-center text-center px-4">
          <p className="text-[9px] font-mono-code uppercase tracking-[0.32em] text-[#A88B64]">
            THE VELVET SYNDICATE
          </p>
          <p className="font-display text-base tracking-[0.24em] text-[#F3DDBB] mt-1">
            ROUND {round}
          </p>
          <p className="text-[10px] text-[#A88B64] mt-0.5 tabular-nums">
            {aliveCount} Standing
          </p>
        </div>

        {ordered.map((p, idx) => {
          const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
          const x = 50 + 39 * Math.cos(angle);
          const y = 50 + 39 * Math.sin(angle);
          const def = getRoleDef(p.role);
          const badges = getSeatBadges(p, round);

          const factionStyle = !p.alive
            ? 'border-zinc-700/60 bg-[#0b0a09]/80 opacity-55'
            : revealHostSecrets
            ? def.faction === 'syndicate'
              ? 'border-[#b52d30]/75 bg-[#201011]/95 shadow-[0_0_18px_rgba(143,36,38,0.28)]'
              : def.faction === 'town'
              ? 'border-[#3D6085]/75 bg-[#101720]/95'
              : 'border-[#E0C097]/65 bg-[#1d1711]/95'
            : 'border-[#A88B64]/45 bg-[#14110f]/95';

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => revealHostSecrets && onSelectRole(p.role)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-2 rounded-xl border ${factionStyle} min-w-[104px] max-w-[134px] text-center hover:border-[#F3DDBB] hover:scale-[1.03] active:scale-[0.98] transition`}
            >
              {badges.length > 0 && (
                <div className="absolute -top-2.5 right-0 flex gap-0.5 text-[11px] bg-[#070606] px-1.5 py-0.5 rounded-full border velvet-hairline shadow">
                  {badges.join('')}
                </div>
              )}
              <div className="flex items-center justify-center gap-1.5">
                {revealHostSecrets && (
                  <RoleEmblem emblem={def.emblem} faction={def.faction} size={14} />
                )}
                <span
                  className={`text-xs font-medium truncate ${
                    p.alive ? 'text-[#F3DDBB]' : 'line-through text-[#A88B64]'
                  }`}
                >
                  {p.name}
                </span>
              </div>
              <p className="text-[10px] text-[#A88B64] truncate mt-0.5">
                {revealHostSecrets
                  ? def.name
                  : p.revealedRole
                  ? getRoleDef(p.revealedRole).name
                  : p.cleanedByJanitor
                  ? 'Cleaned'
                  : p.alive
                  ? `Seat ${idx + 1}`
                  : 'Eliminated'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Mobile High-Craft Seat Grid (preserves faction colors & all status badges!) */}
      <div className="grid grid-cols-2 gap-2 sm:hidden">
        {ordered.map((p, idx) => {
          const def = getRoleDef(p.role);
          const badges = getSeatBadges(p, round);
          const cardTone = !p.alive
            ? 'border-zinc-800 bg-[#0b0a09]/70 opacity-55'
            : revealHostSecrets
            ? def.faction === 'syndicate'
              ? 'border-[#8F2426]/65 bg-[#1b0f10]'
              : def.faction === 'town'
              ? 'border-[#3D6085]/55 bg-[#10161d]'
              : 'border-[#E0C097]/50 bg-[#18130e]'
            : 'velvet-hairline bg-[#0d0b0a]';

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => revealHostSecrets && onSelectRole(p.role)}
              className={`p-3 rounded-xl border text-left space-y-1 active:scale-[0.98] transition ${cardTone}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] font-mono-code text-[#A88B64]">#{idx + 1}</span>
                {badges.length > 0 && <span className="text-xs">{badges.join('')}</span>}
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                {revealHostSecrets && (
                  <RoleEmblem emblem={def.emblem} faction={def.faction} size={15} />
                )}
                <p
                  className={`text-xs font-medium truncate ${
                    p.alive ? 'text-[#F3DDBB]' : 'line-through text-[#A88B64]'
                  }`}
                >
                  {p.name}
                </p>
              </div>
              <p className="text-[10px] text-[#A88B64] truncate">
                {revealHostSecrets
                  ? def.name
                  : p.revealedRole
                  ? getRoleDef(p.revealedRole).name
                  : p.cleanedByJanitor
                  ? 'Cleaned Scene'
                  : p.alive
                  ? 'Alive'
                  : 'Eliminated'}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
