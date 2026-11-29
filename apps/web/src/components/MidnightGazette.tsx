'use client';

import type { GameEvent, PlayerState } from '@velvet/engine';
import { getRoleDef } from '@velvet/engine';
import { ArrowRight, EyeOff, Newspaper, Skull } from 'lucide-react';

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
    <div className="gazette-sheet rounded-2xl overflow-hidden animate-reveal-pop">
      {/* Broadsheet Newspaper Masthead */}
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[#E0C097]/30 bg-gradient-to-b from-[#1f1914] to-[#14100d] text-center space-y-2">
        <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-mono-code uppercase tracking-[0.26em] text-[#A88B64] border-y border-[#A88B64]/25 py-1.5">
          <span>VOL. I · ISSUE {String(round).padStart(2, '0')}</span>
          <span className="inline-flex items-center gap-1.5 text-[#E0C097]">
            <Newspaper className="w-3 h-3" /> EXTRA EDITION
          </span>
          <span>DAWN OF DAY {round}</span>
        </div>
        <h2 className="font-display text-2xl sm:text-4xl tracking-[0.16em] text-[#F3DDBB] pt-1">
          THE MIDNIGHT GAZETTE
        </h2>
        <p className="font-serif-quote italic text-sm sm:text-base text-[#A88B64]">
          “All the whispers fit to print before the blood dries.”
        </p>
      </div>

      <div className="p-5 sm:p-7 space-y-6">
        {/* Public Broadsheet Headlines */}
        {lastNightDeaths.length === 0 && publicEvents.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#0b0a09]/90 border border-[#2D6A4F]/55 text-center space-y-2">
            <span className="inline-block px-3 py-0.5 rounded-full bg-[#2D6A4F]/20 border border-[#2D6A4F]/60 text-[10px] font-mono-code uppercase tracking-[0.24em] text-[#86D3AE]">
              UNBROKEN SILENCE
            </span>
            <h3 className="font-display text-xl sm:text-2xl tracking-wider text-[#F3DDBB]">
              NO BODIES AT SUNRISE
            </h3>
            <p className="font-serif-quote italic text-base text-[#A88B64] max-w-md mx-auto">
              Every guest returns to the parlor alive—leaving the table to wonder whether a
              midnight save succeeded or a quieter trap was laid.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {publicEvents.map((evt) => (
              <article
                key={evt.id}
                className="p-5 rounded-xl bg-gradient-to-br from-[#231011] to-[#0d0909] border border-[#b52d30]/55 space-y-2 shadow-lg"
              >
                <div className="flex items-center gap-2 text-[#F09A9B]">
                  <Skull className="w-4 h-4 shrink-0" />
                  <span className="text-[10px] font-mono-code uppercase tracking-[0.26em]">
                    MORNING DISPATCH
                  </span>
                </div>
                <h3 className="font-display text-lg sm:text-2xl tracking-wider text-[#F3DDBB] leading-snug">
                  {evt.title}
                </h3>
                <p className="font-serif-quote italic text-base sm:text-lg text-[#E0C097]/90 leading-relaxed">
                  {evt.message}
                </p>
              </article>
            ))}
          </div>
        )}

        {/* Classified Host-Only Private Dossier Cues */}
        {privateEvents.length > 0 && (
          <div className="p-4 sm:p-5 rounded-xl bg-[#0b0a09]/90 border border-[#E0C097]/25 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b velvet-hairline pb-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono-code uppercase tracking-[0.24em] text-[#F09A9B]">
                <EyeOff className="w-3.5 h-3.5" /> CLASSIFIED · HOST EYES ONLY
              </span>
              <span className="text-[10px] text-[#A88B64]">Whisper privately</span>
            </div>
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
                    className="p-3.5 rounded-xl bg-[#14110f] border velvet-hairline text-xs space-y-1"
                  >
                    <p className="text-[#F3DDBB] font-semibold">
                      {evt.title}{' '}
                      {recipients && <span className="text-[#E0C097]/75">→ {recipients}</span>}
                    </p>
                    <p className="text-[#A88B64] leading-relaxed">{evt.message}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onContinueToDay}
          className="w-full py-4 min-h-[52px] rounded-xl bg-[#E0C097] hover:bg-[#f3ddbb] text-[#070606] font-display text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(224,192,151,0.22)] active:scale-[0.98] transition"
        >
          Open Day {round} Debate <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
