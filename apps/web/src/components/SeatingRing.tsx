'use client';

import { getRoleDef, type PlayerState, type RoleId } from '@velvet/engine';
import { RoleEmblem } from './RoleEmblem';

interface SeatingRingProps {
  players: PlayerState[];
  round: number;
  revealHostSecrets: boolean;
  onSelectRole: (roleId: RoleId) => void;
}

export function SeatingRing({
  players,
  round,
  revealHostSecrets,
  onSelectRole,
}: SeatingRingProps) {
  const ordered = [...players].sort((a, b) => a.seatIndex - b.seatIndex);
  const count = ordered.length;

  return (
    <div className="velvet-card rounded-xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#A88B64]">
            INTERACTIVE SEATING RING
          </p>
          <h3 className="font-display text-sm tracking-wider text-[#E0C097]">
            TABLE TOPOLOGY ({ordered.filter((p) => p.alive).length} ALIVE / {count} TOTAL)
          </h3>
        </div>
        <span className="text-[11px] text-[#A88B64]">
          🛡️ Shield · ☠️ Poison · ⛽ Doused · 🤐 Silenced · 🎭 Framed · 👻 Ghost
        </span>
      </div>

      {/* Circular SVG/Absolute Ring on sm+, compact grid on xs */}
      <div className="hidden sm:block relative w-full h-[360px] rounded-xl bg-[#0E0D0B] border velvet-hairline overflow-hidden">
        {/* Center oval table */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[52%] h-[46%] rounded-full border border-[#A88B64]/25 bg-[#141210]/70 flex flex-col items-center justify-center text-center px-4">
          <p className="text-[9px] uppercase tracking-[0.3em] text-[#A88B64]">THE VELVET TABLE</p>
          <p className="font-display text-sm tracking-widest text-[#E0C097] mt-0.5">
            ROUND {round}
          </p>
        </div>

        {ordered.map((p, idx) => {
          const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
          const x = 50 + 39 * Math.cos(angle);
          const y = 50 + 39 * Math.sin(angle);
          const def = getRoleDef(p.role);
          const badges: string[] = [];
          if (p.jailedThisNight) badges.push('🛡️');
          if (p.poisonedThisNight) badges.push('☠️');
          if (p.doused) badges.push('⛽');
          if (p.silencedUntilRound !== null && p.silencedUntilRound >= round) badges.push('🤐');
          if (p.framedThisNight) badges.push('🎭');
          if (!p.alive && !p.ghostVoteUsed) badges.push('👻');

          const factionBorder = !p.alive
            ? 'border-zinc-700/70 opacity-60'
            : revealHostSecrets
            ? def.faction === 'syndicate'
              ? 'border-[#8F2426]'
              : def.faction === 'town'
              ? 'border-[#3D6085]'
              : 'border-[#A88B64]'
            : 'border-[#A88B64]/45';

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => revealHostSecrets && onSelectRole(p.role)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-[#141210] border ${factionBorder} min-w-[96px] max-w-[126px] text-center hover:border-[#E0C097] transition`}
            >
              {badges.length > 0 && (
                <div className="absolute -top-2.5 right-0 flex gap-0.5 text-[11px] bg-[#0E0D0B] px-1 rounded-full border velvet-hairline">
                  {badges.join('')}
                </div>
              )}
              <div className="flex items-center justify-center gap-1.5">
                {revealHostSecrets && (
                  <RoleEmblem emblem={def.emblem} faction={def.faction} size={13} />
                )}
                <span
                  className={`text-xs font-medium truncate ${
                    p.alive ? 'text-[#E0C097]' : 'line-through text-[#A88B64]'
                  }`}
                >
                  {p.name}
                </span>
              </div>
              <p className="text-[10px] text-[#A88B64] truncate">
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

      {/* Mobile compact grid */}
      <div className="grid grid-cols-2 gap-2 sm:hidden">
        {ordered.map((p, idx) => {
          const def = getRoleDef(p.role);
          return (
            <div
              key={p.id}
              className={`p-2.5 rounded-lg bg-[#0E0D0B] border velvet-hairline ${
                p.alive ? '' : 'opacity-60'
              }`}
            >
              <p className="text-xs font-medium text-[#E0C097] truncate">
                {idx + 1}. {p.name}
              </p>
              <p className="text-[10px] text-[#A88B64]">
                {revealHostSecrets ? def.name : p.alive ? 'Alive' : 'Eliminated'}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
