'use client';

import { useEffect, useRef, useState } from 'react';
import {
  getRoleCoordinationTier,
  getRoleDef,
  type GameSettings,
  type PlayerState,
  type SyndicateCoordinationTier,
} from '@velvet/engine';
import { RoleEmblem } from './RoleEmblem';
import { Check, ChevronLeft, ChevronRight, Fingerprint } from 'lucide-react';

interface HoldToPeekModalProps {
  players: PlayerState[];
  coordinationTier?: SyndicateCoordinationTier;
  settings?: GameSettings;
  onCompleteReveal: () => void;
  completeLabel?: string;
}

const HOLD_MS = 550;

export function HoldToPeekModal({
  players,
  coordinationTier = 'full_syndicate',
  settings,
  onCompleteReveal,
  completeLabel = 'Begin Night 1',
}: HoldToPeekModalProps) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [peekedIds, setPeekedIds] = useState<Set<string>>(new Set());

  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);

  const current = players[index];
  // Always display perceivedRole so Deluded players stay seamlessly immersed!
  const def = current ? getRoleDef(current.perceivedRole) : null;

  const allRoles = players.map((p) => p.role);
  const currentTier = current
    ? settings
      ? getRoleCoordinationTier(current.role, allRoles, settings)
      : coordinationTier
    : coordinationTier;

  // Show Syndicate teammates ONLY if both current player and teammate are non-Blind (or awakened Sleeper)
  const currentKnowsAllies =
    current &&
    getRoleDef(current.role).faction === 'syndicate' &&
    (current.role === 'sleeper_agent' ? current.sleeperAwakened : currentTier !== 'blind');

  const visibleTeammates = currentKnowsAllies
    ? players.filter((p) => {
        if (p.id === current.id || getRoleDef(p.role).faction !== 'syndicate') return false;
        const pTier = settings ? getRoleCoordinationTier(p.role, allRoles, settings) : coordinationTier;
        return p.role === 'sleeper_agent' ? p.sleeperAwakened : pTier !== 'blind';
      })
    : [];

  const stopHold = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    startRef.current = null;
    setProgress(0);
    setRevealed(false);
  };

  const startHold = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    startRef.current = performance.now();

    const tick = (now: number) => {
      if (startRef.current === null) return;
      const elapsed = now - startRef.current;
      const pct = Math.min(100, (elapsed / HOLD_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        setRevealed(true);
        if (current) {
          setPeekedIds((prev) => new Set(prev).add(current.id));
        }
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate(25);
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (!current || !def) return null;

  const isFirst = index === 0;
  const isLast = index === players.length - 1;
  const hasPeekedCurrent = peekedIds.has(current.id);

  const goToIndex = (nextIdx: number) => {
    stopHold();
    setIndex(Math.max(0, Math.min(players.length - 1, nextIdx)));
  };

  return (
    <div className="velvet-card rounded-2xl p-5 sm:p-8 max-w-lg mx-auto text-center space-y-5 select-none">
      <div className="space-y-1">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#A88B64] tabular-nums">
          PASS &amp; PLAY ROLE REVEAL · SEAT {index + 1} OF {players.length}
        </p>
        <h2 className="font-display text-2xl sm:text-3xl tracking-wider text-[#E0C097]">
          {current.name}
        </h2>
        <p className="text-xs text-[#A88B64]">
          Pass the device to <strong className="text-[#E0C097]">{current.name}</strong>. Press and
          hold the wax seal to peek. Release to hide.
        </p>
      </div>

      {/* Quick Guest Selector Pills (jump back to anyone who was skipped) */}
      <div className="flex flex-wrap justify-center gap-1.5">
        {players.map((p, idx) => {
          const active = idx === index;
          const seen = peekedIds.has(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => goToIndex(idx)}
              className={`px-2 py-1 rounded-md text-[11px] border transition inline-flex items-center gap-1 ${
                active
                  ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#E0C097]'
                  : seen
                  ? 'border-[#2D6A4F]/60 bg-[#2D6A4F]/15 text-[#86D3AE]'
                  : 'velvet-hairline bg-[#0E0D0B] text-[#A88B64] hover:text-[#E0C097]'
              }`}
            >
              <span>{p.name}</span>
              {seen && <Check className="w-3 h-3" />}
            </button>
          );
        })}
      </div>

      {/* Wax Seal / Role Card Surface */}
      <div
        onPointerDown={startHold}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        className={`relative rounded-2xl border p-6 sm:p-8 min-h-[280px] flex flex-col items-center justify-center cursor-pointer transition-all touch-none ${
          revealed
            ? def.faction === 'syndicate'
              ? 'border-[#b83235] bg-gradient-to-b from-[#2a1213] to-[#120c0c] shadow-[0_0_50px_rgba(143,36,38,0.35)]'
              : def.faction === 'town'
              ? 'border-[#5b86b5] bg-gradient-to-b from-[#131d29] to-[#0f1114] shadow-[0_0_50px_rgba(61,96,133,0.28)]'
              : 'border-[#E0C097] bg-gradient-to-b from-[#241d15] to-[#120f0c] shadow-[0_0_50px_rgba(224,192,151,0.24)]'
            : 'border-[#A88B64]/35 bg-[#0b0a09] hover:border-[#E0C097]/60'
        }`}
      >
        {revealed ? (
          <div className="space-y-3 animate-reveal-pop">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#0b0a09] border border-[#E0C097]/55 flex items-center justify-center shadow-lg">
              <RoleEmblem emblem={def.emblem} faction={def.faction} size={36} />
            </div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#A88B64]">
              {def.faction === 'syndicate' ? 'THE VELVET SYNDICATE' : def.faction.toUpperCase()}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl tracking-wider text-[#F2DAB5]">
              {def.name}
            </h3>
            <p className="font-serif-quote italic text-sm sm:text-base text-[#A88B64]">
              “{def.tagline}”
            </p>
            <p className="text-xs sm:text-sm text-[#E0C097]/90 leading-relaxed max-w-sm mx-auto">
              {def.ability}
            </p>
            {visibleTeammates.length > 0 && (
              <div className="mt-2 p-3 rounded-xl bg-[#8F2426]/25 border border-[#8F2426]/60 text-xs">
                <p className="text-[10px] uppercase tracking-widest text-[#F09A9B] mb-0.5">
                  SYNDICATE ALLIES
                </p>
                <p className="text-[#F2DAB5] font-medium">
                  {visibleTeammates
                    .map((t) => `${t.name} (${getRoleDef(t.role).name})`)
                    .join(' · ')}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="rgba(168,139,100,0.22)"
                  strokeWidth="4"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="#E0C097"
                  strokeWidth="4"
                  strokeDasharray={276.46}
                  strokeDashoffset={276.46 * (1 - progress / 100)}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-3.5 rounded-full bg-gradient-to-br from-[#a82b2e] to-[#681417] border border-[#E0C097]/60 flex items-center justify-center shadow-inner animate-seal-pulse">
                <Fingerprint className="w-9 h-9 text-[#F2DAB5]" />
              </div>
            </div>
            <p className="font-display text-xs sm:text-sm tracking-[0.25em] uppercase text-[#F2DAB5]">
              HOLD WAX SEAL TO PEEK
            </p>
            <p className="text-[11px] text-[#A88B64]">
              Veiled against shoulder-surfing · Snaps shut on release
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          disabled={isFirst}
          onClick={() => goToIndex(index - 1)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border velvet-hairline text-xs text-[#A88B64] hover:text-[#E0C097] disabled:opacity-30"
        >
          <ChevronLeft className="w-4 h-4" /> Back
        </button>

        <button
          type="button"
          onClick={onCompleteReveal}
          className="text-xs text-[#A88B64] hover:text-[#E0C097] underline underline-offset-4"
        >
          {completeLabel === 'Begin Night 1' ? 'Skip Reveal' : 'Done'}
        </button>

        <button
          type="button"
          onClick={() => {
            if (isLast) {
              stopHold();
              onCompleteReveal();
            } else {
              goToIndex(index + 1);
            }
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-widest transition ${
            hasPeekedCurrent
              ? 'bg-[#E0C097] text-[#0E0D0B] hover:bg-[#ebd1ad]'
              : 'border velvet-hairline text-[#A88B64] hover:text-[#E0C097]'
          }`}
        >
          {isLast ? (
            <>
              {completeLabel} <Check className="w-4 h-4" />
            </>
          ) : (
            <>
              Next Guest <ChevronRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
