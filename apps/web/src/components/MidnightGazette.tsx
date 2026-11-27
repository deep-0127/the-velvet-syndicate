'use client';

import type { GameEvent, PlayerState } from '@velvet/engine';
import { getRoleDef } from '@velvet/engine';
import { Newspaper, ArrowRight } from 'lucide-react';

interface MidnightGazetteProps {
  round: number;
  events: GameEvent[];
  players: PlayerState[];
  lastNightDeaths: string[];
  onContinueToDay: () => void;
}

export function MidnightGazette({
  round,
  events,
  players,
  lastNightDeaths,
  onContinueToDay,
}: MidnightGazetteProps) {
  const roundEvents = events.filter((e) => e.round === round && e.phase === 'night');
  const publicEvents = roundEvents.filter((e) => e.visibility === 'public');
  const privateEvents = roundEvents.filter((e) => e.visibility !== 'public');
  const byId = new Map(players.map((p) => [p.id, p]));

  return (
    <div className="velvet-card rounded-2xl overflow-hidden border border-[#E0C097]/35">
      {/* Masthead */}
      <div className="px-6 py-5 border-b velvet-hairline bg-[#141210] text-center space-y-1">
        <div className="flex items-center justify-center gap-2 text-[#A88B64] text-[10px] uppercase tracking-[0.32em]">
          <Newspaper className="w-3.5 h-3.5" />
          <span>EXTRA EDITION · MORNING OF DAY {round}</span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl tracking-[0.16em] text-[#E0C097]">
          THE MIDNIGHT GAZETTE
        </h2>
        <p className="font-serif-quote italic text-sm text-[#A88B64]">
          “All the secrets fit to print before sunrise.”
        </p>
      </div>

      <div className="p-6 space-y-5">
        {/* Public Headlines */}
        {lastNightDeaths.length === 0 && publicEvents.length === 0 ? (
          <div className="p-5 rounded-xl bg-[#0E0D0B] border velvet-hairline text-center space-y-1">
            <h3 className="font-display text-lg tracking-wider text-[#86D3AE]">
              A QUIET NIGHT IN THE LOUNGE
            </h3>
            <p className="text-xs text-[#A88B64]">
              No bodies were discovered at dawn. Every guest returns to the parlor alive.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {publicEvents.map((evt) => (
              <div
                key={evt.id}
                className="p-4 rounded-xl bg-[#0E0D0B] border border-[#8F2426]/50 space-y-1"
              >
                <h3 className="font-display text-base tracking-wider text-[#F09A9B]">
                  {evt.title}
                </h3>
                <p className="text-sm text-[#E0C097]/90">{evt.message}</p>
              </div>
            ))}
          </div>
        )}

        {/* Host Private Dossier Cues */}
        {privateEvents.length > 0 && (
          <div className="p-4 rounded-xl bg-[#141210] border velvet-hairline space-y-2.5">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#A88B64]">
              HOST EYES ONLY — PRIVATE DOSSIER DELIVERIES
            </p>
            <div className="space-y-2">
              {privateEvents.map((evt) => {
                const recipients = (evt.recipientIds ?? [])
                  .map((id) => {
                    const p = byId.get(id);
                    return p ? `${p.name} (${getRoleDef(p.role).name})` : id;
                  })
                  .join(', ');
                return (
                  <div
                    key={evt.id}
                    className="p-3 rounded-lg bg-[#0E0D0B] border velvet-hairline text-xs space-y-0.5"
                  >
                    <p className="text-[#E0C097] font-medium">
                      {evt.title} {recipients ? `→ ${recipients}` : ''}
                    </p>
                    <p className="text-[#A88B64]">{evt.message}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onContinueToDay}
          className="w-full py-3.5 rounded-xl bg-[#E0C097] text-[#0E0D0B] font-display text-sm font-semibold tracking-[0.18em] uppercase hover:bg-[#ebd1ad] flex items-center justify-center gap-2"
        >
          Open Day {round} Discussion <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
