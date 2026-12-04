'use client';

import Image from 'next/image';
import { BookOpen, Eye, EyeOff, Lock, Skull } from 'lucide-react';
import { getRoleDef, type GameState, type RoleId } from '@velvet/engine';
import { VELVET_CREST_BLUR } from '@/lib/blurPlaceholders';
import { getFactionAccent, getRoleStillPlate } from '@/lib/landingData';

interface SeatingRingLedgerProps {
  game: GameState;
  rolesHidden: boolean;
  onToggleRolesHidden: () => void;
  onInspectRole: (roleId: RoleId) => void;
}

const FACTION_TEXT: Record<'town' | 'syndicate' | 'neutral', string> = {
  town: 'text-[#7AAED6]',
  syndicate: 'text-[#E25560]',
  neutral: 'text-[#E8C988]',
};

export function SeatingRingLedger({
  game,
  rolesHidden,
  onToggleRolesHidden,
  onInspectRole,
}: SeatingRingLedgerProps) {
  const orderedPlayers = [...game.players].sort((a, b) => a.seatIndex - b.seatIndex);
  const livingCount = orderedPlayers.filter((p) => p.alive).length;
  const totalCount = orderedPlayers.length;

  return (
    <section
      aria-label="Parlor seating ring and guest status ledger"
      className="bg-[#0F0F11] border border-[#F0ECE4]/12 divide-y divide-[#F0ECE4]/12"
    >
      {/* Header & Shoulder-Safe Privacy Curtain Toggle */}
      <div className="p-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#98938B] tabular-nums">
            <span className="text-[#D4B47C]">Parlor Ring</span>
            <span aria-hidden="true" className="text-[#4E4A45]">·</span>
            <span>
              {livingCount} of {totalCount} Alive
            </span>
          </div>
          <h2 className="mt-0.5 font-display text-xl text-[#F0ECE4]">
            Tabletop Seating &amp; Grimoire
          </h2>
        </div>

        <button
          type="button"
          onClick={onToggleRolesHidden}
          aria-pressed={rolesHidden}
          className={`h-10 px-3.5 rounded-[2px] border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            rolesHidden
              ? 'bg-[#D4B47C] border-[#D4B47C] text-[#070708] font-semibold'
              : 'bg-[#151419] border-[#F0ECE4]/18 text-[#F0ECE4] hover:border-[#D4B47C]/65'
          }`}
        >
          {rolesHidden ? (
            <>
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show Roles</span>
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5 text-[#D4B47C]" aria-hidden="true" />
              <span>Privacy Curtain</span>
            </>
          )}
        </button>
      </div>

      {/* Crimson Velvet Parlor Table Surface with Astrolabe Seating Ring */}
      <div className="p-4 sm:p-5 bg-[#09080A]">
        <div className="relative w-full h-[300px] sm:h-[320px] caseboard-velvet-surface border border-[#D4B47C]/30 overflow-hidden">
          {/* Brass Corner Fillets */}
          <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l border-[#D4B47C]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r border-[#D4B47C]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b border-l border-[#D4B47C]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b border-r border-[#D4B47C]/45" />

          {/* Concentric Engraved Brass Parlor Ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[15%] inset-y-[17%] rounded-full border border-dashed border-[#D4B47C]/22"
          />
          <div className="absolute inset-x-[27%] inset-y-[29%] rounded-full border border-[#D4B47C]/45 bg-[#0B0709]/90 shadow-[inset_0_0_24px_rgba(166,28,38,0.28)] flex flex-col items-center justify-center text-center px-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C] tabular-nums">
              Round {game.round}
            </span>
            <span className="mt-0.5 font-display text-lg text-[#F0ECE4]">
              {livingCount} Seated
            </span>
            <span className="text-[11px] text-[#98938B]">
              {rolesHidden ? 'Curtain Active' : 'Clockwise Order'}
            </span>
          </div>

          {/* Clockwise Guest Medallions */}
          {orderedPlayers.map((player, idx) => {
            const angle = (idx / totalCount) * Math.PI * 2 - Math.PI / 2;
            const xPct = 50 + Math.cos(angle) * 39;
            const yPct = 50 + Math.sin(angle) * 38;
            const roleDef = getRoleDef(player.role);
            const factionColor = getFactionAccent(roleDef.faction);

            return (
              <button
                key={player.id}
                type="button"
                disabled={rolesHidden}
                onClick={() => onInspectRole(player.role)}
                style={{ left: `${xPct}%`, top: `${yPct}%` }}
                className={`-translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1.5 border text-left transition-all duration-150 flex items-center gap-2 ${
                  player.alive
                    ? 'bg-[#100E12]/95 border-[#D4B47C]/40 hover:border-[#D4B47C] shadow-[0_6px_16px_rgba(0,0,0,0.65)] cursor-pointer disabled:cursor-default'
                    : 'bg-[#09080A]/85 border-[#F0ECE4]/12 opacity-55 cursor-default'
                }`}
              >
                {/* Mini Portrait or Locked Crest */}
                <div
                  className="relative w-6 h-6 shrink-0 rounded-full overflow-hidden border bg-[#070708] flex items-center justify-center"
                  style={{
                    borderColor: !player.alive
                      ? 'rgba(200,58,68,0.45)'
                      : rolesHidden
                      ? 'rgba(212,180,124,0.35)'
                      : factionColor,
                  }}
                >
                  {!player.alive ? (
                    <Skull className="w-3 h-3 text-[#C83A44]" aria-hidden="true" />
                  ) : rolesHidden ? (
                    <Lock className="w-2.5 h-2.5 text-[#98938B]" aria-hidden="true" />
                  ) : (
                    <Image
                      src={getRoleStillPlate(roleDef)}
                      alt=""
                      fill
                      sizes="24px"
                      placeholder="blur"
                      blurDataURL={VELVET_CREST_BLUR}
                      className="object-cover object-top"
                    />
                  )}
                </div>

                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1 font-mono text-[10px] tabular-nums">
                    <span className="text-[#98938B]">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="text-[#F0ECE4] font-medium truncate max-w-[96px]">
                      {player.name}
                    </span>
                  </div>
                  <div className="font-mono text-[9px] tracking-[0.06em] truncate max-w-[104px]">
                    {!player.alive ? (
                      <span className="text-[#DF656E]">
                        {player.revealedRole
                          ? getRoleDef(player.revealedRole).name
                          : 'Fallen'}
                      </span>
                    ) : rolesHidden ? (
                      <span className="text-[#7A756D]">Hidden</span>
                    ) : (
                      <span className={FACTION_TEXT[roleDef.faction]}>{roleDef.name}</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Clockwise Seat Ledger Rows with Mini Role Portraits */}
      <div className="divide-y divide-[#F0ECE4]/10 max-h-[440px] overflow-y-auto">
        {orderedPlayers.map((player, idx) => {
          const roleDef = getRoleDef(player.role);
          const perceivedDef = getRoleDef(player.perceivedRole);
          const isSilencedToday = player.silencedUntilRound === game.round;

          const statusNotes: string[] = [];
          if (!player.alive) {
            statusNotes.push(
              player.cleanedByJanitor
                ? `Fallen R${player.deathRound ?? '?'} (Scrubbed)`
                : `Fallen R${player.deathRound ?? '?'}`
            );
            if (game.settings.dayVotingAndWin.ghostBallots && !player.ghostVoteUsed) {
              statusNotes.push('1 Ghost Ballot');
            }
          } else {
            if (player.role === 'vigilante') statusNotes.push(`${player.bulletsRemaining} Bullets`);
            if (player.role === 'veteran') statusNotes.push(`${player.alertsRemaining} Alerts`);
            if (player.role === 'survivor') statusNotes.push(`${player.vestsRemaining} Vests`);
            if (player.magistrateRevealed) {
              statusNotes.push(player.magistrateVetoUsed ? '2x Vote (Veto Used)' : '2x Vote + Veto');
            }
            if (isSilencedToday) statusNotes.push('Silenced');
            if (player.doused && !rolesHidden) statusNotes.push('Doused');
            if (player.sleeperAwakened && !rolesHidden) statusNotes.push('Awakened');
            if (player.jesterHauntPending) statusNotes.push('Haunt Pending');
          }

          return (
            <div
              key={player.id}
              className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                player.alive
                  ? 'bg-[#0F0F11] hover:bg-[#141318]'
                  : 'bg-[#0B0B0D] opacity-65'
              }`}
            >
              <div className="min-w-0 flex items-center gap-3">
                <span className="font-mono text-xs text-[#98938B] tabular-nums w-5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>

                {/* Mini Role Cinema Plate Avatar */}
                <div className="relative w-9 h-9 shrink-0 border border-[#F0ECE4]/16 bg-[#070708] overflow-hidden flex items-center justify-center">
                  {!player.alive ? (
                    <Skull className="w-4 h-4 text-[#DF656E]" aria-hidden="true" />
                  ) : rolesHidden ? (
                    <Lock className="w-3.5 h-3.5 text-[#7A756D]" aria-hidden="true" />
                  ) : (
                    <Image
                      src={getRoleStillPlate(roleDef)}
                      alt={roleDef.name}
                      fill
                      sizes="36px"
                      placeholder="blur"
                      blurDataURL={VELVET_CREST_BLUR}
                      className="object-cover object-top"
                    />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-medium truncate ${
                        player.alive ? 'text-[#F0ECE4]' : 'line-through text-[#98938B]'
                      }`}
                    >
                      {player.name}
                    </span>
                  </div>

                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
                    {rolesHidden ? (
                      <span className="text-[#7A756D]">
                        {player.revealedRole
                          ? `Revealed: ${getRoleDef(player.revealedRole).name}`
                          : 'Identity Hidden'}
                      </span>
                    ) : (
                      <>
                        <span className={`font-medium ${FACTION_TEXT[roleDef.faction]}`}>
                          {roleDef.name}
                        </span>
                        {player.role === 'deluded' && (
                          <span className="text-[#98938B]">
                            (Mask: {perceivedDef.name})
                          </span>
                        )}
                      </>
                    )}
                    {statusNotes.length > 0 && (
                      <>
                        <span aria-hidden="true" className="text-[#4E4A45]">·</span>
                        <span className="text-[#98938B]">{statusNotes.join(' · ')}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {!rolesHidden && (
                <button
                  type="button"
                  onClick={() => onInspectRole(player.role)}
                  aria-label={`Inspect ${roleDef.name} dossier`}
                  className="w-9 h-9 shrink-0 border border-[#F0ECE4]/14 hover:border-[#D4B47C]/60 bg-[#141318] text-[#98938B] hover:text-[#D4B47C] inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
