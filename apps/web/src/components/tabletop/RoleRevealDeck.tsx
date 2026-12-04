'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FastForward,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import {
  getRoleCoordinationTier,
  getRoleDef,
  type GameState,
  type PlayerState,
  type RoleId,
} from '@velvet/engine';
import {
  formatTierRoman,
  getFactionAccent,
  getFactionLabel,
  getNoirEnvelopeDossier,
  getRoleStillPlate,
  NOIR_ART_ASSETS,
} from '@/lib/landingData';
import { RoleIcon } from '@/components/landing/RoleIcon';
import { parlorAudio } from '@/lib/parlorAudio';

interface RoleRevealDeckProps {
  game: GameState;
  onBeginNightOne: () => void;
  isOverlay?: boolean;
  onCloseOverlay?: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function round2(n: number): number {
  const r = Number(n.toFixed(2));
  return Object.is(r, -0) ? 0 : r;
}

export function RoleRevealDeck({
  game,
  onBeginNightOne,
  isOverlay = false,
  onCloseOverlay,
}: RoleRevealDeckProps) {
  const orderedPlayers = [...game.players].sort((a, b) => a.seatIndex - b.seatIndex);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [openProgress, setOpenProgress] = useState(0);
  const [completedSeats, setCompletedSeats] = useState<boolean[]>(() =>
    new Array(orderedPlayers.length).fill(false)
  );
  const [pointerTilt, setPointerTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const animRafRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const dragStartYRef = useRef<number>(0);
  const dragStartProgressRef = useRef<number>(0);
  const openProgressRef = useRef(0);
  openProgressRef.current = openProgress;

  const currentPlayer: PlayerState | undefined = orderedPlayers[currentIndex];
  const allRoles = orderedPlayers.map((p) => p.role);
  const allRevealed = completedSeats.every(Boolean);

  useEffect(() => {
    return () => {
      if (animRafRef.current !== null) {
        cancelAnimationFrame(animRafRef.current);
      }
    };
  }, []);

  if (!currentPlayer) {
    return null;
  }

  // CRITICAL ZERO-SPOILER RULE: Show `perceivedRole` so a Deluded player sees their Detective/Doctor/Tracker mask!
  const visibleRoleId: RoleId = currentPlayer.perceivedRole;
  const roleDef = getRoleDef(visibleRoleId);
  const factionAccent = getFactionAccent(roleDef.faction);
  const noirDossier = getNoirEnvelopeDossier(roleDef);

  const executionerTarget =
    currentPlayer.role === 'executioner' && currentPlayer.executionerTargetId
      ? orderedPlayers.find((p) => p.id === currentPlayer.executionerTargetId)
      : null;

  const playerTier = getRoleCoordinationTier(currentPlayer.role, allRoles, game.settings);
  const knowsSyndicateAllies =
    roleDef.faction === 'syndicate' &&
    currentPlayer.role !== 'sleeper_agent' &&
    playerTier !== 'blind';

  const knownSyndicateTeammates = knowsSyndicateAllies
    ? orderedPlayers.filter((p) => {
        if (p.id === currentPlayer.id) return false;
        if (getRoleDef(p.role).faction !== 'syndicate') return false;
        if (p.role === 'sleeper_agent' && !p.sleeperAwakened) return false;
        const tTier = getRoleCoordinationTier(p.role, allRoles, game.settings);
        return tTier !== 'blind';
      })
    : [];

  const stopAnim = () => {
    if (animRafRef.current !== null) {
      cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  };

  const animateEnvelopeTo = (target: number, durationMs = 260, onDone?: () => void) => {
    stopAnim();
    const fromVal = openProgressRef.current;
    if (Math.abs(target - fromVal) <= 0.01) {
      setOpenProgress(target);
      onDone?.();
      return;
    }
    const startTime = performance.now();
    const tick = (now: number) => {
      const t = clamp01((now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = clamp01(fromVal + (target - fromVal) * eased);
      setOpenProgress(next);
      if (t < 1) {
        animRafRef.current = requestAnimationFrame(tick);
      } else {
        animRafRef.current = null;
        setOpenProgress(target);
        onDone?.();
      }
    };
    animRafRef.current = requestAnimationFrame(tick);
  };

  const handleReveal = () => {
    parlorAudio.playFoley('wax');
    setIsRevealed(true);
    animateEnvelopeTo(1, 320);
  };

  const handleHideAndNext = () => {
    parlorAudio.playFoley('flip');
    setIsRevealed(false);
    animateEnvelopeTo(0, 200, () => {
      const nextCompleted = [...completedSeats];
      nextCompleted[currentIndex] = true;
      setCompletedSeats(nextCompleted);
      if (currentIndex + 1 < orderedPlayers.length) {
        setCurrentIndex(currentIndex + 1);
      }
    });
  };

  const updatePointerTilt = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = clamp01((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = clamp01((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setPointerTilt({ x: round2(nx), y: round2(ny) });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    stopAnim();
    isDraggingRef.current = true;
    dragStartYRef.current = e.clientY;
    dragStartProgressRef.current = openProgressRef.current;
    updatePointerTilt(e.clientX, e.clientY);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events in headless environments
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updatePointerTilt(e.clientX, e.clientY);
    if (!isDraggingRef.current) return;
    const el = stageRef.current;
    const dragRangePx = el ? Math.max(115, el.getBoundingClientRect().height * 0.52) : 155;
    const deltaY = dragStartYRef.current - e.clientY;
    const next = clamp01(dragStartProgressRef.current + deltaY / dragRangePx);
    setOpenProgress(next);
    if (next >= 0.72 && !isRevealed) {
      parlorAudio.playFoley('wax');
      setIsRevealed(true);
    }
  };

  const handlePointerRelease = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (openProgressRef.current >= 0.55 || isRevealed) {
      setIsRevealed(true);
      animateEnvelopeTo(1, 220);
    } else {
      animateEnvelopeTo(0, 180);
    }
  };

  // Continuous 3D choreography derived from openProgress (0 -> 1)
  const effectiveProgress = isRevealed ? Math.max(openProgress, 1) : openProgress;
  const flapProgress = clamp01(effectiveProgress / 0.66);
  const cardProgress = clamp01((effectiveProgress - 0.2) / 0.8);
  const isFlapPastVertical = effectiveProgress >= 0.52;
  const flapRotateX = round2(-172 * flapProgress);
  const cardTranslateY = round2((1 - cardProgress) * 30 - cardProgress * 44);
  const cardScale = round2(0.92 + cardProgress * 0.085);
  const cardOpacity = round2(clamp01(effectiveProgress * 3.2));
  const tiltRotateX = round2(-pointerTilt.y * 4.5);
  const tiltRotateY = round2(pointerTilt.x * 6);

  return (
    <div className="space-y-6">
      {/* Top Status & Host Express Skip Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#F0ECE4]/10">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#98938B] tabular-nums">
            <span className="text-[#D4B47C]">Shoulder-Safe Pass &amp; Play</span>
            <span aria-hidden="true" className="text-[#4E4A45]">·</span>
            <span>
              Seat {String(currentIndex + 1).padStart(2, '0')} of{' '}
              {String(orderedPlayers.length).padStart(2, '0')}
            </span>
            <span aria-hidden="true" className="text-[#4E4A45]">·</span>
            <span>
              {completedSeats.filter(Boolean).length} of {orderedPlayers.length} Checked In
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl text-[#F0ECE4] [text-wrap:balance]">
            Secret Dossier Distribution
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            parlorAudio.playFoley('brass');
            if (isOverlay && onCloseOverlay) {
              onCloseOverlay();
            } else {
              onBeginNightOne();
            }
          }}
          className="h-10 px-4 bg-[#121116] hover:bg-[#1A1820] border border-[#D4B47C]/35 hover:border-[#D4B47C]/70 text-xs font-medium text-[#E4DFD6] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <FastForward className="w-3.5 h-3.5 text-[#D4B47C]" aria-hidden="true" />
          <span>
            {isOverlay
              ? 'Return to Host Grimoire'
              : 'Skip Pass-and-Play & Open Grimoire'}
          </span>
        </button>
      </div>

      {/* Seat Selector Check-In Strip */}
      <div
        role="tablist"
        aria-label="Seated guests role reveal progress"
        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-px bg-[#F0ECE4]/12 border border-[#F0ECE4]/12"
      >
        {orderedPlayers.map((player, idx) => {
          const isCurrent = idx === currentIndex;
          const isDone = completedSeats[idx];
          return (
            <button
              key={player.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => {
                stopAnim();
                setIsRevealed(false);
                setOpenProgress(0);
                setCurrentIndex(idx);
              }}
              className={`relative p-3.5 text-left transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-[#19161D]'
                  : isDone
                  ? 'bg-[#0C0B0E] hover:bg-[#131217]'
                  : 'bg-[#0F0F11] hover:bg-[#151419]'
              }`}
            >
              {isCurrent && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] bg-[#D4B47C]"
                />
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] tracking-[0.14em] text-[#98938B] tabular-nums">
                  Seat {String(idx + 1).padStart(2, '0')}
                </span>
                {isDone && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#D4B47C]" aria-hidden="true" />
                )}
              </div>
              <p
                className={`mt-1 text-sm font-medium truncate ${
                  isCurrent ? 'text-[#E8C988]' : isDone ? 'text-[#98938B]' : 'text-[#F0ECE4]'
                }`}
              >
                {player.name}
              </p>
            </button>
          );
        })}
      </div>

      {/* All Checked-In Ready Banner */}
      {allRevealed && !isRevealed && (
        <div className="relative bg-[#131116] border border-[#D4B47C]/65 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <p className="text-xs text-[#D4B47C] tabular-nums">
              All {orderedPlayers.length} guests have reviewed their dossier
            </p>
            <h3 className="font-display text-2xl sm:text-3xl text-[#F0ECE4]">
              Return the Device to the Host Chair
            </h3>
            <p className="text-sm text-[#98938B]">
              Every seat is briefed. Lock the parlor doors and begin Night 1.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              parlorAudio.playFoley('brass');
              if (isOverlay && onCloseOverlay) {
                onCloseOverlay();
              } else {
                onBeginNightOne();
              }
            }}
            className="h-12 px-7 bg-[#A61C26] hover:bg-[#C42430] border border-[#E6A98A]/35 text-[#F7F2E8] font-mono text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_28px_rgba(166,28,38,0.42)]"
          >
            <span>
              {isOverlay ? 'Return to Host Grimoire' : 'Begin Night 1 & Open Host Grimoire'}
            </span>
            <ArrowRight className="w-4 h-4 text-[#F4D594]" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 3D Weathered Black-Linen Wax-Sealed Envelope Stage + Revealed Operational Dossier */}
      <div className="relative bg-[#08070A] border border-[#D4B47C]/45 overflow-hidden shadow-[0_28px_64px_rgba(0,0,0,0.75)]">
        {/* Background Desk Chiaroscuro + Venetian Blind Beam */}
        <img
          src={NOIR_ART_ASSETS.actDeal}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 desk-venetian-beam opacity-75"
        />

        {/* Architectural Brass Corner Brackets */}
        <span aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3.5 w-4 h-4 border-t border-l border-[#D4B47C]/60 z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3.5 right-3.5 w-4 h-4 border-t border-r border-[#D4B47C]/60 z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-3.5 w-4 h-4 border-b border-l border-[#D4B47C]/60 z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3.5 right-3.5 w-4 h-4 border-b border-r border-[#D4B47C]/60 z-20" />

        <div
          className={`relative z-10 grid grid-cols-1 ${
            isRevealed ? 'lg:grid-cols-12' : ''
          } items-center`}
        >
          {/* 5-PLANE 3D WEATHERED BLACK-LINEN ENVELOPE WITH CRACKED BLOOD-WAX SEAL */}
          <div
            className={`${
              isRevealed
                ? 'lg:col-span-6 border-b lg:border-b-0 lg:border-r border-[#D4B47C]/25 pt-16 pb-8 px-5 sm:px-8'
                : 'max-w-[780px] mx-auto w-full px-5 sm:px-8 py-6 sm:py-7'
            } flex flex-col items-center text-center space-y-3.5`}
          >
            {/* Guest Prompt Header (Shown while sealed so lifted 3D flap has 100% clear headroom when unsealed) */}
            {!isRevealed && (
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#D4B47C] tabular-nums">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Seat {String(currentIndex + 1).padStart(2, '0')} · Confidential Eyes Only
                  </span>
                </div>
                <h3 className="font-display text-3xl sm:text-4xl text-[#F0ECE4] [text-wrap:balance]">
                  Hand the Envelope to{' '}
                  <span className="italic text-[#E8C988]">{currentPlayer.name}</span>
                </h3>
                <p className="text-xs sm:text-sm text-[#B6B0A6] max-w-[46ch] mx-auto leading-relaxed">
                  Lift the black-linen envelope flap or break the crimson wax seal below once neighboring seats are looking away.
                </p>
              </div>
            )}

            {/* Interactive 5-Plane 3D Black-Linen Envelope Stage */}
            <div
              className={`w-full flex flex-col items-center justify-center ${
                isRevealed ? 'pt-6 pb-2' : 'pt-1 pb-1'
              } [perspective:1600px]`}
            >
              <div
                ref={stageRef}
                data-testid="tabletop-3d-envelope"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerRelease}
                onPointerCancel={handlePointerRelease}
                onPointerLeave={() => {
                  if (!isDraggingRef.current) {
                    setPointerTilt({ x: 0, y: 0 });
                  }
                }}
                onClick={() => {
                  if (!isRevealed && openProgressRef.current < 0.25) {
                    handleReveal();
                  }
                }}
                className="group relative w-full max-w-[360px] sm:max-w-[490px] h-[236px] sm:h-[310px] cursor-pointer select-none touch-none [transform-style:preserve-3d] transition-transform duration-150 ease-out"
                style={{
                  transform: `rotateX(${tiltRotateX}deg) rotateY(${tiltRotateY}deg)`,
                }}
              >
                {/* SHARED SVG TEXTURE PATTERNS, GOLD BEVEL & VOLUMETRIC CREASE SHADOWS */}
                <svg
                  width="0"
                  height="0"
                  aria-hidden="true"
                  className="pointer-events-none absolute"
                >
                  <defs>
                    <pattern
                      id="tabletopLinenBody"
                      patternUnits="userSpaceOnUse"
                      width="520"
                      height="300"
                    >
                      <image
                        href={NOIR_ART_ASSETS.blackLinenTexture}
                        x="0"
                        y="0"
                        width="520"
                        height="300"
                        preserveAspectRatio="xMidYMid slice"
                      />
                    </pattern>

                    <pattern
                      id="tabletopLinenFlap"
                      patternUnits="userSpaceOnUse"
                      width="520"
                      height="300"
                      patternTransform="rotate(180 260 150)"
                    >
                      <image
                        href={NOIR_ART_ASSETS.blackLinenTexture}
                        x="0"
                        y="0"
                        width="520"
                        height="300"
                        preserveAspectRatio="xMidYMid slice"
                      />
                    </pattern>

                    <linearGradient id="tabletopGoldBevel" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#6E532B" stopOpacity="0.6" />
                      <stop offset="35%" stopColor="#C9A86A" stopOpacity="0.78" />
                      <stop offset="52%" stopColor="#EED49B" stopOpacity="0.9" />
                      <stop offset="75%" stopColor="#8F6E3B" stopOpacity="0.65" />
                      <stop offset="100%" stopColor="#463318" stopOpacity="0.5" />
                    </linearGradient>

                    <filter
                      id="tabletopFoldShadow"
                      x="-25%"
                      y="-25%"
                      width="150%"
                      height="150%"
                    >
                      <feDropShadow
                        dx="0"
                        dy="-8"
                        stdDeviation="10"
                        floodColor="#000000"
                        floodOpacity="0.96"
                      />
                      <feDropShadow
                        dx="0"
                        dy="-2"
                        stdDeviation="2.5"
                        floodColor="#000000"
                        floodOpacity="0.9"
                      />
                    </filter>

                    <filter
                      id="tabletopTopFlapShadow"
                      x="-25%"
                      y="-20%"
                      width="150%"
                      height="160%"
                    >
                      <feDropShadow
                        dx="0"
                        dy="14"
                        stdDeviation="13"
                        floodColor="#000000"
                        floodOpacity="0.97"
                      />
                      <feDropShadow
                        dx="0"
                        dy="3"
                        stdDeviation="3"
                        floodColor="#000000"
                        floodOpacity="0.92"
                      />
                    </filter>
                  </defs>
                </svg>

                {/* PLANE 1: DEEP CHARCOAL-VELVET ENVELOPE INTERIOR CAVITY */}
                <svg
                  viewBox="0 0 520 300"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[206px] sm:h-[272px] drop-shadow-[0_36px_72px_rgba(0,0,0,0.98)] z-0 overflow-visible"
                >
                  <defs>
                    <linearGradient id="tabletopCavityGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#1B0509" />
                      <stop offset="50%" stopColor="#0C0305" />
                      <stop offset="100%" stopColor="#040203" />
                    </linearGradient>
                  </defs>
                  <rect
                    x="20"
                    y="16"
                    width="480"
                    height="270"
                    rx="3"
                    fill="url(#tabletopCavityGrad)"
                    stroke="url(#tabletopGoldBevel)"
                    strokeWidth="1.2"
                  />
                  <rect
                    x="24"
                    y="20"
                    width="472"
                    height="262"
                    rx="2"
                    fill="rgba(0,0,0,0.68)"
                  />
                </svg>

                {/* PLANE 2: FULL-BLEED 1930s NOIR CHARACTER PORTRAIT CARD SLIDING OUT OF THE POCKET */}
                <div
                  data-testid="tabletop-envelope-card"
                  className="pointer-events-none absolute inset-x-4 sm:inset-x-8 top-1 sm:top-1.5 h-[208px] sm:h-[268px]"
                  style={{
                    transform: `translateY(${cardTranslateY}px) scale(${cardScale})`,
                    opacity: cardOpacity,
                    filter:
                      effectiveProgress > 0.55
                        ? `drop-shadow(0 32px 52px rgba(0,0,0,0.98)) drop-shadow(0 0 24px ${factionAccent}48)`
                        : 'drop-shadow(0 16px 32px rgba(0,0,0,0.95))',
                    zIndex: isFlapPastVertical ? 34 : 12,
                  }}
                >
                  <div className="relative w-full h-full rounded-[2px] bg-[#060507] border border-[#D4B47C]/75 overflow-hidden shadow-[inset_0_0_32px_rgba(0,0,0,0.96)]">
                    <img
                      src={getRoleStillPlate(roleDef)}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover object-[center_22%] scale-110 blur-[14px] brightness-[0.38] contrast-125"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-[84%] flex items-start justify-center overflow-hidden">
                      <img
                        src={getRoleStillPlate(roleDef)}
                        alt={`${roleDef.name} 1930s noir character portrait`}
                        draggable={false}
                        style={{
                          WebkitMaskImage:
                            'radial-gradient(ellipse 78% 92% at 50% 42%, #000 62%, rgba(0,0,0,0.65) 80%, transparent 99%)',
                          maskImage:
                            'radial-gradient(ellipse 78% 92% at 50% 42%, #000 62%, rgba(0,0,0,0.65) 80%, transparent 99%)',
                        }}
                        className="w-[76%] h-full object-cover object-[center_18%] contrast-[1.18] brightness-105"
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(4,3,5,0.98) 0%, rgba(5,4,7,0.92) 28%, rgba(6,5,8,0.46) 52%, rgba(4,3,5,0.06) 76%, rgba(4,3,5,0.42) 100%)',
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1.5 sm:inset-2 border border-[#D4B47C]/55 z-20"
                    />
                    <div className="relative z-20 w-full h-full flex flex-col justify-end items-center text-center px-3.5 sm:px-6 pb-2.5 sm:pb-3.5">
                      <div className="inline-flex items-center justify-center gap-1.5 font-mono text-[8px] sm:text-[9px] font-semibold uppercase tracking-[0.22em] text-[#D4B47C]">
                        <RoleIcon emblem={roleDef.emblem} className="w-3 h-3 shrink-0" />
                        <span>
                          {getFactionLabel(roleDef.faction)} · Tier {formatTierRoman(roleDef.tier)}
                        </span>
                      </div>
                      <h4 className="mt-0.5 w-full font-display text-2xl sm:text-3xl font-bold leading-tight bg-gradient-to-b from-[#FFF5CF] via-[#E7C684] to-[#A88242] bg-clip-text text-transparent">
                        {roleDef.name}
                      </h4>
                      <p className="mt-0.5 max-w-[36ch] font-serif italic text-[11px] sm:text-xs text-[#EDE3D2]">
                        “{noirDossier.cynicalMaxims[0]}”
                      </p>
                    </div>
                  </div>
                </div>

                {/* PLANE 3: HYPERREALISTIC WEATHERED BLACK-LINEN POCKET FOLDS */}
                <svg
                  viewBox="0 0 520 300"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[206px] sm:h-[272px] z-20 overflow-visible"
                >
                  <defs>
                    <linearGradient id="tabletopLeftWing" x1="0%" y1="10%" x2="100%" y2="85%">
                      <stop offset="0%" stopColor="#1B171A" stopOpacity="0.42" />
                      <stop offset="55%" stopColor="#0C0A0C" stopOpacity="0.68" />
                      <stop offset="100%" stopColor="#040305" stopOpacity="0.88" />
                    </linearGradient>
                    <linearGradient id="tabletopRightWing" x1="100%" y1="10%" x2="0%" y2="85%">
                      <stop offset="0%" stopColor="#1F1A1D" stopOpacity="0.38" />
                      <stop offset="55%" stopColor="#0E0B0E" stopOpacity="0.66" />
                      <stop offset="100%" stopColor="#040305" stopOpacity="0.88" />
                    </linearGradient>
                    <linearGradient id="tabletopBottomFold" x1="50%" y1="0%" x2="50%" y2="100%">
                      <stop offset="0%" stopColor="#262024" stopOpacity="0.28" />
                      <stop offset="35%" stopColor="#120E11" stopOpacity="0.62" />
                      <stop offset="100%" stopColor="#050406" stopOpacity="0.9" />
                    </linearGradient>
                  </defs>

                  <g filter="url(#tabletopFoldShadow)">
                    <polygon points="20,16 234,158 20,286" fill="url(#tabletopLinenBody)" />
                    <polygon points="20,16 234,158 20,286" fill="url(#tabletopLeftWing)" />
                    <polyline
                      points="20,16 234,158 20,286"
                      fill="none"
                      stroke="url(#tabletopGoldBevel)"
                      strokeWidth="1.2"
                    />
                  </g>

                  <g filter="url(#tabletopFoldShadow)">
                    <polygon points="500,16 286,158 500,286" fill="url(#tabletopLinenBody)" />
                    <polygon points="500,16 286,158 500,286" fill="url(#tabletopRightWing)" />
                    <polyline
                      points="500,16 286,158 500,286"
                      fill="none"
                      stroke="url(#tabletopGoldBevel)"
                      strokeWidth="1.2"
                    />
                  </g>

                  <g filter="url(#tabletopFoldShadow)">
                    <path
                      d="M 20 286 L 204 146 Q 260 132 316 146 L 500 286 Z"
                      fill="url(#tabletopLinenBody)"
                    />
                    <path
                      d="M 20 286 L 204 146 Q 260 132 316 146 L 500 286 Z"
                      fill="url(#tabletopBottomFold)"
                    />
                    <path
                      d="M 20 286 L 204 146 Q 260 132 316 146 L 500 286 Z"
                      fill="none"
                      stroke="url(#tabletopGoldBevel)"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M 34 278 L 210 154 Q 260 142 310 154 L 486 278"
                      fill="none"
                      stroke="url(#tabletopGoldBevel)"
                      strokeOpacity="0.32"
                      strokeWidth="0.8"
                    />
                  </g>
                </svg>

                {/* PLANE 4: 3D HINGED TOP WEATHERED BLACK-LINEN FLAP */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[206px] sm:h-[272px] origin-top [transform-style:preserve-3d]"
                  style={{
                    transform: `rotateX(${flapRotateX}deg)`,
                    zIndex: isFlapPastVertical ? 10 : 38,
                  }}
                >
                  <svg viewBox="0 0 520 300" className="w-full h-full overflow-visible">
                    <defs>
                      <linearGradient id="tabletopTopFlapShade" x1="50%" y1="0%" x2="50%" y2="100%">
                        <stop offset="0%" stopColor="#282226" stopOpacity="0.24" />
                        <stop offset="50%" stopColor="#120F12" stopOpacity="0.56" />
                        <stop offset="100%" stopColor="#060406" stopOpacity="0.82" />
                      </linearGradient>
                      <linearGradient
                        id="tabletopTopFlapVelvet"
                        x1="50%"
                        y1="0%"
                        x2="50%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor="#26060B" />
                        <stop offset="55%" stopColor="#160306" />
                        <stop offset="100%" stopColor="#0B0203" />
                      </linearGradient>
                    </defs>

                    <g filter="url(#tabletopTopFlapShadow)">
                      <path
                        d="M 20 16 L 500 16 L 288 164 Q 260 184 232 164 Z"
                        fill={
                          isFlapPastVertical
                            ? 'url(#tabletopTopFlapVelvet)'
                            : 'url(#tabletopLinenFlap)'
                        }
                      />
                      {!isFlapPastVertical && (
                        <path
                          d="M 20 16 L 500 16 L 288 164 Q 260 184 232 164 Z"
                          fill="url(#tabletopTopFlapShade)"
                        />
                      )}
                      <path
                        d="M 20 16 L 500 16 L 288 164 Q 260 184 232 164 Z"
                        fill="none"
                        stroke="url(#tabletopGoldBevel)"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M 36 24 L 484 24 L 282 155 Q 260 171 238 155 Z"
                        fill="none"
                        stroke="url(#tabletopGoldBevel)"
                        strokeOpacity="0.32"
                        strokeWidth="0.85"
                      />
                    </g>
                  </svg>
                </div>

                {/* PLANE 5: HYPERREALISTIC CRACKED BLOOD-WAX SEAL WITH EMBOSSED 24K GOLD TVS CREST */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-[53%] w-[78px] h-[78px] sm:w-[90px] sm:h-[90px] flex items-center justify-center z-50"
                  style={{
                    transform: `translate(-50%, calc(-50% - ${round2(
                      effectiveProgress * 212
                    )}px)) scale(${round2(1 - effectiveProgress * 0.2)})`,
                  }}
                >
                  <div className="relative w-full h-full rounded-full overflow-hidden shadow-[0_18px_32px_rgba(0,0,0,0.96),0_4px_10px_rgba(0,0,0,0.9)]">
                    <img
                      src={NOIR_ART_ASSETS.crackedBloodWaxSeal}
                      alt=""
                      draggable={false}
                      className="w-full h-full object-cover scale-[1.12] contrast-125 brightness-95"
                    />
                    <div
                      className="absolute inset-[23%] rounded-full border border-[#D4B47C]/55 flex items-center justify-center shadow-[inset_0_4px_12px_rgba(0,0,0,0.95)]"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(36,5,9,0.94) 0%, rgba(56,8,14,0.86) 68%, rgba(18,2,4,0.96) 100%)',
                      }}
                    >
                      <span className="font-display text-xs sm:text-sm font-semibold tracking-[0.12em] text-[#E8C988]">
                        TVS
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Wax Seal CTA when Sealed */}
            {!isRevealed && (
              <div className="pt-2 flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleReveal}
                  className="min-h-[50px] px-8 py-3 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] border border-[#E6A98A]/40 text-[#F7F2E8] font-mono text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-3 transition-all duration-150 cursor-pointer whitespace-nowrap shadow-[0_14px_34px_rgba(166,28,38,0.52)]"
                >
                  <Eye className="w-4 h-4 text-[#F4D594]" aria-hidden="true" />
                  <span>Reveal {currentPlayer.name}’s Secret Role</span>
                </button>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8980]">
                  Tap Wax Seal or Drag Envelope Flap Upward
                </span>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (WHEN UNSEALED): CLASSIFIED OPERATIONAL BRIEFING */}
          {isRevealed && (
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[#100F13]/95">
              <div className="space-y-5">
                <div className="pb-4 border-b border-[#F0ECE4]/12 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                      Personal Dossier · {currentPlayer.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#98938B]">
                      {getFactionLabel(roleDef.faction)} · Tier {formatTierRoman(roleDef.tier)} ·{' '}
                      {roleDef.name}
                    </p>
                  </div>
                </div>

                {/* Ability */}
                <div className="space-y-1.5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4B47C]">
                    01. Night &amp; Day Mandate
                  </p>
                  <p className="text-[15px] text-[#F0ECE4] leading-relaxed">{roleDef.ability}</p>
                </div>

                {/* Bluffing Tip */}
                <div className="space-y-1.5 pt-3 border-t border-[#F0ECE4]/10">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#98938B]">
                    02. Parlor Strategy
                  </p>
                  <p className="text-sm text-[#CFC8BC] leading-relaxed">{roleDef.howToBluff}</p>
                </div>

                {/* Executioner Secret Target */}
                {executionerTarget && (
                  <div className="bg-[#1A1013] border border-[#C83A44]/55 p-4 space-y-1">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#DF656E]">
                      Confidential Executioner Contract
                    </p>
                    <p className="text-sm text-[#F0ECE4] leading-relaxed">
                      Your target is{' '}
                      <strong className="text-[#E8C988] font-semibold">
                        {executionerTarget.name} (Seat{' '}
                        {String(executionerTarget.seatIndex + 1).padStart(2, '0')})
                      </strong>
                      . Convince the tribunal to execute them during the Day to claim victory.
                    </p>
                  </div>
                )}

                {/* Known Syndicate Allies */}
                {knowsSyndicateAllies && (
                  <div className="bg-[#1A1013] border border-[#C83A44]/55 p-4 space-y-1">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#DF656E]">
                      Syndicate Protocol ·{' '}
                      {playerTier === 'full_syndicate' ? 'Shared Night Channel' : 'Acquainted Allies'}
                    </p>
                    {knownSyndicateTeammates.length > 0 ? (
                      <p className="text-sm text-[#F0ECE4] leading-relaxed">
                        Known comrades:{' '}
                        <span className="text-[#E8C988]">
                          {knownSyndicateTeammates
                            .map(
                              (ally) =>
                                `${ally.name} (${
                                  playerTier === 'full_syndicate'
                                    ? getRoleDef(ally.role).name
                                    : 'Syndicate Ally'
                                })`
                            )
                            .join(' · ')}
                        </span>
                      </p>
                    ) : (
                      <p className="text-sm text-[#F0ECE4]">
                        You operate without other known comrades on the open Syndicate channel tonight.
                      </p>
                    )}
                  </div>
                )}

                {/* Blind Cell Warning */}
                {roleDef.faction === 'syndicate' && !knowsSyndicateAllies && (
                  <div className="bg-[#15141A] border border-[#34303A] p-4 flex items-start gap-2.5">
                    <ShieldAlert
                      className="w-4 h-4 text-[#D4B47C] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-xs text-[#B6B0A6] leading-relaxed">
                      Blind Cell Protocol: You do not begin knowing the identities of your fellow Syndicate operatives. Read the room carefully.
                    </p>
                  </div>
                )}
              </div>

              {/* Reseal & Pass Footer */}
              <div className="pt-5 border-t border-[#F0ECE4]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-[#98938B]">
                  Memorize your mandate and snap the envelope shut before passing.
                </p>
                <button
                  type="button"
                  onClick={handleHideAndNext}
                  className="h-11 px-6 bg-[#A61C26] hover:bg-[#C42430] border border-[#E6A98A]/35 text-[#F7F2E8] font-mono text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <EyeOff className="w-4 h-4 text-[#F4D594]" aria-hidden="true" />
                  <span>
                    {currentIndex + 1 < orderedPlayers.length
                      ? `Hide & Pass to ${orderedPlayers[currentIndex + 1]?.name}`
                      : 'Hide Dossier & Finish Check-In'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
