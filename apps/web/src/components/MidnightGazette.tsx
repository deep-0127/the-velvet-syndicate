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
    <div className="space-y-5 animate-reveal-pop">
      {/* Authentic Cream-Paper Broadsheet Newspaper */}
      <div className="gazette-sheet rounded-xl overflow-hidden text-[#1A1513]">
        <div className="px-5 sm:px-8 pt-6 pb-5 border-b-2 border-[#1A1513]/20 text-center space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#4A3B34] border-y border-[#1A1513]/20 py-1.5 tabular-nums">
            <span>VOL. I · ISSUE {String(round).padStart(2, '0')}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#7E191B]">
              <Newspaper className="w-3 h-3" /> EXTRA EDITION
            </span>
            <span>DAWN OF DAY {round}</span>
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#1A1513] pt-1">
            THE MIDNIGHT GAZETTE
          </h2>
          <p className="font-serif-quote italic text-sm sm:text-base text-[#4A3B34]">
            “The unvarnished truth printed under candlelight.”
          </p>
        </div>

        <div className="p-5 sm:p-8 space-y-5">
          {lastNightDeaths.length === 0 && publicEvents.length === 0 ? (
            <div className="p-6 rounded-lg bg-[#E4D8C0] border border-[#1A1513]/15 text-center space-y-2">
              <span className="inline-block px-3 py-0.5 rounded bg-[#1A1513] text-[#EFE5D2] text-[10px] font-mono-code uppercase tracking-[0.22em]">
                UNBROKEN SILENCE
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1513]">
                NO BODIES AT SUNRISE
              </h3>
              <p className="font-serif-quote italic text-base sm:text-lg text-[#3A2E28] max-w-md mx-auto">
                Every guest returns to the table alive—leaving the room to wonder whether a
                midnight save succeeded or a quieter trap was laid.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {publicEvents.map((evt) => (
                <article
                  key={evt.id}
                  className="p-5 rounded-lg bg-[#E4D8C0]/75 border-l-4 border-[#7E191B] space-y-2"
                >
                  <div className="flex items-center gap-2 text-[#7E191B]">
                    <Skull className="w-4 h-4 shrink-0" />
                    <span className="text-[10px] font-mono-code font-semibold uppercase tracking-[0.22em]">
                      MORNING DISPATCH
                    </span>
                  </div>
                  <h3 className="font-display text-xl sm:text-3xl font-bold uppercase tracking-tight text-[#1A1513] leading-tight">
                    {evt.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#2A221F] leading-relaxed">
                    {evt.message}
                  </p>
                </article>
              ))}
            </div>
          )}

          <div className="p-3.5 rounded bg-[#E4D8C0] font-mono-code text-[11px] text-[#3A2E28] uppercase tracking-wider text-center">
            • OFFICIAL TRIBUNAL NOTICE: ALL LIVING GUESTS REPORT TO THE TABLE FOR DAY {round} DEBATE •
          </div>
        </div>
      </div>

      {/* Classified Host-Only Private Dossier Cues (Dark Obsidian Separation) */}
      {privateEvents.length > 0 && (
        <div className="velvet-card-crimson rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b velvet-hairline pb-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono-code uppercase tracking-[0.24em] text-[#FFB3AE]">
              <EyeOff className="w-3.5 h-3.5" /> CLASSIFIED · HOST EYES ONLY
            </span>
            <span className="text-[10px] text-[#A68A88]">Whisper privately</span>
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
                  className="p-3.5 rounded-lg bg-[#110D0D] text-xs space-y-1"
                >
                  <p className="text-[#EAE0E0] font-semibold">
                    {evt.title}{' '}
                    {recipients && <span className="text-[#E8C08C]">→ {recipients}</span>}
                  </p>
                  <p className="text-[#DEBFBD] leading-relaxed">{evt.message}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onContinueToDay}
        className="w-full py-4 min-h-[54px] rounded-xl bg-[#7E191B] hover:bg-[#961F22] text-[#FFDDB3] font-display text-sm sm:text-base font-semibold tracking-[0.18em] uppercase flex items-center justify-center gap-2 shadow-[0_12px_34px_rgba(126,25,27,0.5)] active:scale-[0.98] transition"
      >
        Open Day {round} Debate <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
