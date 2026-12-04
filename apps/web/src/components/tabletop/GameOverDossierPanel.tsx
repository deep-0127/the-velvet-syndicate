'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  Award,
  History,
  LogOut,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { getRoleDef, type GameState, type ScriptVibe } from '@velvet/engine';
import { VELVET_CREST_BLUR } from '@/lib/blurPlaceholders';
import { getFactionAccent, getRoleStillPlate } from '@/lib/landingData';
import { saveMatchToHistory } from '@/lib/tabletopSync';
import { parlorAudio } from '@/lib/parlorAudio';

interface GameOverDossierPanelProps {
  game: GameState;
  hostName: string;
  selectedVibe: ScriptVibe;
  onRematch: () => void;
  onNewScriptRestart: () => void;
  onRestartSameRoles: () => void;
  onRewindNight: () => void;
  onUndo: () => void;
  onCloseToLobby: () => void;
}

const WINNER_HEADLINE: Record<string, { title: string; accent: string }> = {
  town: { title: 'The Town Prevails', accent: 'text-[#7AAED6]' },
  syndicate: { title: 'The Velvet Syndicate Reigns', accent: 'text-[#E25560]' },
  jester: { title: 'The Jester’s Curtain Call', accent: 'text-[#E8C988]' },
  serial_killer: { title: 'The Serial Killer Claims the Parlor', accent: 'text-[#E25560]' },
  arsonist: { title: 'The Arsonist Reduces the Lounge to Ash', accent: 'text-[#E8C988]' },
  executioner: { title: 'The Executioner Collects Their Bounty', accent: 'text-[#E8C988]' },
  draw: { title: 'Stalemate After Dark', accent: 'text-[#98938B]' },
};

export function GameOverDossierPanel({
  game,
  hostName,
  selectedVibe,
  onRematch,
  onNewScriptRestart,
  onRestartSameRoles,
  onRewindNight,
  onUndo,
  onCloseToLobby,
}: GameOverDossierPanelProps) {
  const archivedSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    if (!game.winResult) return;
    const sig = `${game.seed}-${game.round}-${game.winResult.winner}-${game.events.length}`;
    if (archivedSignatureRef.current === sig) return;
    archivedSignatureRef.current = sig;
    void saveMatchToHistory(game, hostName, selectedVibe);
  }, [game, hostName, selectedVibe]);

  const win = game.winResult;
  const headline = WINNER_HEADLINE[win?.winner ?? 'draw'] ?? WINNER_HEADLINE.draw!;
  const orderedPlayers = [...game.players].sort((a, b) => a.seatIndex - b.seatIndex);

  const coWinnerNames = (win?.coWinnerIds ?? [])
    .map((id) => game.players.find((p) => p.id === id)?.name)
    .filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Victory Headline Banner with Architectural Brass Framing */}
      <section
        aria-label="Match conclusion and victory summary"
        className="relative bg-[#0F0F11] border border-[#D4B47C]/55 p-6 sm:p-8 space-y-6 overflow-hidden shadow-[0_24px_56px_rgba(0,0,0,0.68)]"
      >
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t border-l border-[#D4B47C]/55" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t border-r border-[#D4B47C]/55" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b border-l border-[#D4B47C]/55" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[#D4B47C]/55" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#98938B] tabular-nums">
              <span className="text-[#D4B47C]">Final Dossier</span>
              <span aria-hidden="true" className="text-[#4E4A45]">·</span>
              <span>{game.round} Rounds</span>
              <span aria-hidden="true" className="text-[#4E4A45]">·</span>
              <span>Archived for 72 Hours</span>
            </div>
            <h2 className={`font-display text-3xl sm:text-5xl ${headline.accent}`}>
              {headline.title}
            </h2>
            <p className="text-sm sm:text-base text-[#F0ECE4] max-w-[64ch] leading-relaxed">
              {win?.reason ?? 'The match has concluded.'}
            </p>
            {coWinnerNames.length > 0 && (
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#D4B47C] flex items-center gap-1.5 pt-1">
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Co-Victors: {coWinnerNames.join(' · ')}</span>
              </p>
            )}
          </div>

          {/* Primary Rematch Actions */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('brass');
                onRematch();
              }}
              className="h-12 px-6 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] border border-[#E6A98A]/35 text-[#F7F2E8] font-mono text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-[0_10px_28px_rgba(166,28,38,0.42)]"
            >
              <Shuffle className="w-4 h-4 text-[#F4D594]" aria-hidden="true" />
              <span>Rematch (Reshuffle Cast)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('brass');
                onNewScriptRestart();
              }}
              className="h-12 px-5 rounded-[2px] bg-[#17161B] hover:bg-[#1E1C24] border border-[#D4B47C]/55 text-[#D4B47C] font-mono text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>New Balanced Script</span>
            </button>
          </div>
        </div>

        {/* 5 Recovery & Restart Mode Bar */}
        <div className="border-t border-[#F0ECE4]/12 pt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('paper');
                onRestartSameRoles();
              }}
              className="h-9 px-3.5 bg-[#141318] hover:bg-[#1B1921] border border-[#F0ECE4]/18 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#D4B47C]" aria-hidden="true" />
              <span>Restart Same Roles</span>
            </button>

            <button
              type="button"
              disabled={game.history.length === 0}
              onClick={() => {
                parlorAudio.playFoley('paper');
                onRewindNight();
              }}
              className="h-9 px-3.5 bg-[#141318] hover:bg-[#1B1921] disabled:opacity-35 border border-[#F0ECE4]/18 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#D4B47C]" aria-hidden="true" />
              <span>Rewind Last Night</span>
            </button>

            <button
              type="button"
              disabled={game.history.length === 0}
              onClick={() => {
                parlorAudio.playFoley('paper');
                onUndo();
              }}
              className="h-9 px-3.5 bg-[#141318] hover:bg-[#1B1921] disabled:opacity-35 border border-[#F0ECE4]/18 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5 text-[#D4B47C]" aria-hidden="true" />
              <span>Undo Final Action</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onCloseToLobby}
            className="h-9 px-3.5 bg-[#0A0A0C] hover:bg-[#141318] border border-[#F0ECE4]/18 font-mono text-[11px] uppercase tracking-[0.14em] text-[#98938B] hover:text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Return to Tabletop Lobby</span>
          </button>
        </div>
      </section>

      {/* Unredacted Cast & Fate Ledger with Cinema Portraits */}
      <section
        aria-label="Unredacted player roles and match outcomes"
        className="bg-[#0F0F11] border border-[#F0ECE4]/12 divide-y divide-[#F0ECE4]/12"
      >
        <div className="p-5 sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4B47C]">
            Unredacted Parlor Ledger
          </p>
          <h3 className="mt-0.5 font-display text-2xl text-[#F0ECE4]">
            Secret Identities Revealed
          </h3>
        </div>

        <div className="divide-y divide-[#F0ECE4]/10">
          {orderedPlayers.map((player, idx) => {
            const origDef = getRoleDef(player.originalRole);
            const finalDef = getRoleDef(player.role);
            const wasPromotedOrConverted = player.originalRole !== player.role;
            const factionAccent = getFactionAccent(origDef.faction);

            return (
              <div
                key={player.id}
                className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#141318] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="font-mono text-xs text-[#98938B] tabular-nums w-6 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div
                    className="relative w-10 h-11 shrink-0 border bg-[#070708] overflow-hidden"
                    style={{ borderColor: factionAccent }}
                  >
                    <Image
                      src={getRoleStillPlate(origDef)}
                      alt={origDef.name}
                      fill
                      sizes="40px"
                      placeholder="blur"
                      blurDataURL={VELVET_CREST_BLUR}
                      className="object-cover object-top"
                    />
                  </div>

                  <div className="min-w-0">
                    <span className="text-sm font-medium text-[#F0ECE4]">{player.name}</span>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                      <span
                        className="font-medium"
                        style={{ color: factionAccent }}
                      >
                        {origDef.name}
                      </span>
                      {wasPromotedOrConverted && (
                        <span className="text-[#98938B]">→ {finalDef.name}</span>
                      )}
                      {player.originalRole === 'deluded' && (
                        <span className="text-[#98938B]">
                          (Perceived {getRoleDef(player.perceivedRole).name})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="font-mono text-xs tabular-nums">
                  {player.alive ? (
                    <span className="text-[#D4B47C]">Survived</span>
                  ) : (
                    <span className="text-[#98938B]">
                      Fallen R{player.deathRound ?? '?'} · {player.deathCause ?? 'Eliminated'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Forensic Vote Matrix History */}
      {game.voteHistory.length > 0 && (
        <section
          aria-label="Forensic Vote Matrix history"
          className="bg-[#0F0F11] border border-[#F0ECE4]/12 divide-y divide-[#F0ECE4]/12"
        >
          <div className="p-5 sm:p-6 flex items-center gap-2.5">
            <History className="w-4 h-4 text-[#D4B47C]" aria-hidden="true" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4B47C]">
                Forensic Tribunal Archive
              </p>
              <h3 className="font-display text-xl text-[#F0ECE4]">
                Day Ballot Records
              </h3>
            </div>
          </div>

          <div className="divide-y divide-[#F0ECE4]/10">
            {game.voteHistory.map((rec, i) => {
              const nominee = game.players.find((p) => p.id === rec.nomineeId);
              const nominator = rec.nominatorId
                ? game.players.find((p) => p.id === rec.nominatorId)
                : null;

              return (
                <div key={`${rec.round}-${i}`} className="p-5 sm:p-6 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono text-xs uppercase tracking-[0.14em] text-[#F0ECE4] tabular-nums">
                      <span>Day {rec.round}</span>
                      <span aria-hidden="true" className="mx-2 text-[#4E4A45]">·</span>
                      <span className="text-[#D4B47C]">Nominee: {nominee?.name ?? rec.nomineeId}</span>
                      {nominator && (
                        <>
                          <span aria-hidden="true" className="mx-2 text-[#4E4A45]">·</span>
                          <span className="text-[#98938B]">Accused by {nominator.name}</span>
                        </>
                      )}
                    </div>

                    <div className="font-mono text-xs uppercase tracking-[0.14em] tabular-nums">
                      <span className="text-[#DF656E]">{rec.guiltyCount} Guilty</span>
                      <span aria-hidden="true" className="mx-1.5 text-[#4E4A45]">·</span>
                      <span className="text-[#7AAED6]">{rec.innocentCount} Innocent</span>
                      <span aria-hidden="true" className="mx-1.5 text-[#4E4A45]">·</span>
                      <span className="text-[#98938B]">{rec.abstainCount} Abstain</span>
                      <span aria-hidden="true" className="mx-1.5 text-[#4E4A45]">·</span>
                      <span className="text-[#D4B47C]">{rec.outcome.replace(/_/g, ' ')}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
