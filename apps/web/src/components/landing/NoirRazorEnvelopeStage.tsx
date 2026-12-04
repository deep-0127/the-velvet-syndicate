'use client';

import { useEffect, useRef, useState } from 'react';
import { type RoleDefinition } from '@velvet/engine';
import {
  getFactionAccent,
  getFactionLabel,
  getNoirEnvelopeDossier,
  getRoleStillPlate,
  NOIR_ART_ASSETS,
} from '@/lib/landingData';
import { parlorAudio } from '@/lib/parlorAudio';
import { RoleIcon } from './RoleIcon';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function round2(n: number): number {
  const r = Number(n.toFixed(2));
  return Object.is(r, -0) ? 0 : r;
}

export function NoirRazorEnvelopeStage({
  role,
  isActiveMoment,
  onSwapRole,
  onOpenStateChange,
}: {
  role: RoleDefinition;
  isActiveMoment: boolean;
  onSwapRole: () => void;
  onOpenStateChange?: (isOpen: boolean) => void;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const snapRafRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const dragStartYRef = useRef<number>(0);
  const dragStartProgressRef = useRef<number>(0);
  const waxSoundPlayedRef = useRef(false);

  const [openProgress, setOpenProgress] = useState(0);
  const [pointerTilt, setPointerTilt] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const accent = getFactionAccent(role.faction);
  const noirDossier = getNoirEnvelopeDossier(role);

  const isFlapPastVertical = openProgress >= 0.52;

  useEffect(() => {
    onOpenStateChange?.(openProgress >= 0.35);
    window.dispatchEvent(new Event('tvs-dock-change'));
  }, [openProgress, isActiveMoment, onOpenStateChange]);

  useEffect(() => {
    return () => {
      if (snapRafRef.current !== null) {
        cancelAnimationFrame(snapRafRef.current);
      }
    };
  }, []);

  const stopSnapAnim = () => {
    if (snapRafRef.current !== null) {
      cancelAnimationFrame(snapRafRef.current);
      snapRafRef.current = null;
    }
  };

  // Deadman snap-shut physics: immediately slams the card and 3D flap shut to 0 on release
  const animateSnapShut = (fromVal: number) => {
    stopSnapAnim();
    isDraggingRef.current = false;
    waxSoundPlayedRef.current = false;

    if (fromVal <= 0.01) {
      setOpenProgress(0);
      return;
    }

    parlorAudio.playFoley('flip');
    const startTime = performance.now();
    const duration = 190;

    const tick = (now: number) => {
      const t = clamp01((now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = clamp01(fromVal * (1 - eased));
      setOpenProgress(next);

      if (t < 1) {
        snapRafRef.current = requestAnimationFrame(tick);
      } else {
        snapRafRef.current = null;
        setOpenProgress(0);
      }
    };

    snapRafRef.current = requestAnimationFrame(tick);
  };

  const updatePointerTilt = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = clamp01((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = clamp01((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setPointerTilt({ x: round2(nx), y: round2(ny) });
  };

  // Strictly Grab & Lift: pressing down only grabs the flap; dragging upward opens it
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    stopSnapAnim();
    isDraggingRef.current = true;
    dragStartYRef.current = e.clientY;
    dragStartProgressRef.current = openProgress;
    updatePointerTilt(e.clientX, e.clientY);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events in headless environments without pointerId capture
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updatePointerTilt(e.clientX, e.clientY);
    if (!isDraggingRef.current) return;

    const el = stageRef.current;
    const dragRangePx = el
      ? Math.max(115, el.getBoundingClientRect().height * 0.52)
      : 155;
    // Dragging UP (negative clientY delta) lifts the 3D envelope flap open (0 -> 1)
    const deltaY = dragStartYRef.current - e.clientY;
    const next = clamp01(dragStartProgressRef.current + deltaY / dragRangePx);

    if (next >= 0.08 && !waxSoundPlayedRef.current) {
      waxSoundPlayedRef.current = true;
      parlorAudio.playFoley('wax');
    }

    setOpenProgress(next);
  };

  // As soon as released anywhere in the window, immediately snap shut (zero click-to-open)
  const openProgressRef = useRef(0);
  openProgressRef.current = openProgress;

  const handlePointerRelease = () => {
    if (!isDraggingRef.current && openProgressRef.current <= 0) return;
    isDraggingRef.current = false;
    animateSnapShut(openProgressRef.current);
  };

  useEffect(() => {
    const onGlobalUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        animateSnapShut(openProgressRef.current);
      }
    };
    window.addEventListener('pointerup', onGlobalUp);
    window.addEventListener('pointercancel', onGlobalUp);
    window.addEventListener('blur', onGlobalUp);
    return () => {
      window.removeEventListener('pointerup', onGlobalUp);
      window.removeEventListener('pointercancel', onGlobalUp);
      window.removeEventListener('blur', onGlobalUp);
    };
  }, []);

  // Continuous 3D choreography derived from openProgress (0 -> 1)
  const flapProgress = clamp01(openProgress / 0.66);
  const cardProgress = clamp01((openProgress - 0.22) / 0.78);
  // 0deg sealed -> -172deg lifted open along top hinge
  const flapRotateX = round2(-172 * flapProgress);
  // Full-bleed portrait plate stays tucked inside when closed (+30px) and rises high (-46px) when lifted
  const cardTranslateY = round2((1 - cardProgress) * 30 - cardProgress * 46);
  const cardScale = round2(0.92 + cardProgress * 0.085);
  const cardOpacity = round2(clamp01(openProgress * 3.2));

  const specularCx = round2(50 + pointerTilt.x * 22);
  const specularCy = round2(42 + pointerTilt.y * 18);
  const tiltRotateX = round2(-pointerTilt.y * 5.5);
  const tiltRotateY = round2(pointerTilt.x * 7);

  return (
    <div className="relative flex-1 overflow-hidden flex flex-col justify-between p-3 sm:p-5 lg:p-6 bg-[#040305]">
      {/* Dark Chiaroscuro Desk & Cursor-Reactive Overhead Lamp Cone */}
      <img
        src={NOIR_ART_ASSETS.actDeal}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-all duration-300 ${
          openProgress > 0.45
            ? 'opacity-36 scale-100 contrast-125'
            : 'opacity-18 scale-[1.03] grayscale-[65%]'
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 desk-venetian-beam opacity-90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-200"
        style={{
          background:
            openProgress > 0.45
              ? `radial-gradient(540px circle at ${specularCx}% ${specularCy}%, ${accent}66, rgba(212,180,124,0.18) 44%, rgba(3,2,4,0.97) 80%)`
              : `radial-gradient(440px circle at ${specularCx}% ${specularCy}%, rgba(212,180,124,0.16), rgba(120,16,24,0.15) 44%, rgba(3,2,4,0.98) 78%)`,
        }}
      />

      {/* Minimal Top Bar: Quiet Action Only */}
      <div className="relative z-20 flex items-center justify-between gap-2">
        <span className="font-mono text-[8.5px] sm:text-[9.5px] uppercase tracking-[0.2em] text-[#9A9286]">
          {openProgress > 0.15 ? 'RELEASE TO SNAP SHUT' : 'GRAB & LIFT FLAP'}
        </span>

        <button
          type="button"
          onClick={() => {
            stopSnapAnim();
            isDraggingRef.current = false;
            waxSoundPlayedRef.current = false;
            parlorAudio.playFoley('flip');
            setOpenProgress(0);
            onSwapRole();
          }}
          className="px-2.5 sm:px-3 py-1 border border-[#D4B47C]/45 bg-[#0E0A0C]/90 hover:border-[#D4B47C] text-[#E5DEC9] font-mono text-[8px] sm:text-[9px] uppercase tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap"
        >
          Deal New ↻
        </button>
      </div>

      {/* Center Stage: Hyperrealistic Weathered Black-Linen 3D Noir Envelope */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center py-1 [perspective:1600px]">
        <div
          ref={stageRef}
          role="slider"
          tabIndex={0}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(openProgress * 100)}
          data-testid="secret-envelope-hold"
          data-peeking={String(openProgress >= 0.75)}
          data-slice-progress={round2(openProgress)}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerRelease}
          onPointerCancel={handlePointerRelease}
          onLostPointerCapture={handlePointerRelease}
          onPointerLeave={() => {
            if (!isDraggingRef.current) {
              setPointerTilt({ x: 0, y: 0 });
            }
          }}
          aria-label="Grab and drag upward to lift the 3D black-linen envelope flap; release to snap shut"
          className="group relative w-full max-w-[366px] sm:max-w-[536px] h-[246px] sm:h-[334px] cursor-grab active:cursor-grabbing select-none touch-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]/60 [transform-style:preserve-3d] transition-transform duration-150 ease-out"
          style={{
            transform: `rotateX(${tiltRotateX}deg) rotateY(${tiltRotateY}deg)`,
          }}
        >
          {/* SHARED SVG TEXTURE PATTERNS, DECKLE PAPER FILTER & VOLUMETRIC CREASE SHADOWS */}
          <svg
            width="0"
            height="0"
            aria-hidden="true"
            className="pointer-events-none absolute"
          >
            <defs>
              {/* Real Photographic Weathered Black-Linen Paper Texture Patterns */}
              <pattern
                id="linenTexBody"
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
                id="linenTexFlap"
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

              {/* Worn Antique Brass-Gold Bevel Edge */}
              <linearGradient id="wornGoldBevel" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6E532B" stopOpacity="0.55" />
                <stop offset="35%" stopColor="#C9A86A" stopOpacity="0.72" />
                <stop offset="52%" stopColor="#EED49B" stopOpacity="0.85" />
                <stop offset="75%" stopColor="#8F6E3B" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#463318" stopOpacity="0.45" />
              </linearGradient>

              {/* Authentic Hand-Torn Deckle Paper Edge Displacement Filter for the 1930s Silver-Gelatin Print */}
              <filter id="silverDeckleEdge" x="-4%" y="-4%" width="108%" height="108%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.065"
                  numOctaves="3"
                  seed="19"
                  result="deckleNoise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="deckleNoise"
                  scale="4.5"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>

              {/* Deep Volumetric Crease Shadow Under Each Overlapping Paper Fold */}
              <filter
                id="hyperFoldShadow"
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

              {/* Heavy Cast Shadow Under the Top Triangular Flap */}
              <filter
                id="hyperTopFlapShadow"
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
            className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[214px] sm:h-[288px] drop-shadow-[0_42px_90px_rgba(0,0,0,1)] z-0 overflow-visible"
          >
            <defs>
              <linearGradient id="cavityDepthGrad" x1="0%" y1="0%" x2="100%" y2="100%">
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
              fill="url(#cavityDepthGrad)"
              stroke="url(#wornGoldBevel)"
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

          {/* PLANE 2: FULL-BLEED 1930s NOIR CHARACTER PORTRAIT CARD WITH CHIAROSCURO VIGNETTE & EMBOSSED GOLD-FOIL TITLE */}
          <div
            data-testid="noir-inner-dossier"
            className="pointer-events-none absolute inset-x-4 sm:inset-x-9 top-1 sm:top-1.5 h-[218px] sm:h-[282px]"
            style={{
              transform: `translateY(${cardTranslateY}px) scale(${cardScale})`,
              opacity: cardOpacity,
              filter:
                openProgress > 0.55
                  ? `drop-shadow(0 36px 56px rgba(0,0,0,0.98)) drop-shadow(0 0 28px ${accent}48)`
                  : 'drop-shadow(0 16px 32px rgba(0,0,0,0.95))',
              zIndex: isFlapPastVertical ? 34 : 12,
            }}
          >
            {/* Outer Metallic 24k Gold-Foil Bevel Frame & Obsidian Card Base */}
            <div className="relative w-full h-full rounded-[2px] bg-[#060507] border border-[#D4B47C]/75 overflow-hidden shadow-[inset_0_0_32px_rgba(0,0,0,0.96)]">
              {/* Layer A: Edge-to-Edge Full-Bleed Chiaroscuro Ambient Portrait Extension */}
              <img
                src={getRoleStillPlate(role)}
                alt=""
                aria-hidden="true"
                draggable={false}
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover object-[center_22%] scale-110 blur-[14px] brightness-[0.38] contrast-125"
              />

              {/* Layer B: Seamless Full-Bleed Noir Character Portrait (Framed so Head, Eyes & Signature Prop Sit in the Upper/Center Window) */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[84%] flex items-start justify-center overflow-hidden">
                <img
                  src={getRoleStillPlate(role)}
                  alt={`${role.name} 1930s noir character portrait`}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  style={{
                    WebkitMaskImage:
                      'radial-gradient(ellipse 78% 92% at 50% 42%, #000 62%, rgba(0,0,0,0.65) 80%, transparent 99%)',
                    maskImage:
                      'radial-gradient(ellipse 78% 92% at 50% 42%, #000 62%, rgba(0,0,0,0.65) 80%, transparent 99%)',
                  }}
                  className={`w-[78%] sm:w-[72%] h-full object-cover object-[center_18%] transition-all duration-300 ${
                    openProgress > 0.45
                      ? 'scale-100 contrast-[1.18] brightness-105'
                      : 'scale-105 grayscale brightness-50 blur-[1.5px]'
                  }`}
                />
              </div>

              {/* Chiaroscuro Top, Side & Bottom Cinema Vignette for High-Contrast Bottom Overlay Readability */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to top, rgba(4,3,5,0.98) 0%, rgba(5,4,7,0.92) 28%, rgba(6,5,8,0.46) 52%, rgba(4,3,5,0.06) 76%, rgba(4,3,5,0.42) 100%), radial-gradient(ellipse at 50% 34%, transparent 48%, rgba(4,3,6,0.72) 100%)',
                }}
              />

              {/* Architectural Double-Rule 24k Gold-Foil Inset Border Etched Over the Full-Bleed Portrait */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-1.5 sm:inset-2 border border-[#D4B47C]/55 z-20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[9px] sm:inset-[11px] border border-[#D4B47C]/22 z-20"
              />

              {/* 4 Subtle Engraved 24k Gold Corner Accents */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 left-1.5 sm:top-2 sm:left-2 w-2.5 h-2.5 border-t-2 border-l-2 border-[#F2D598]/85 z-20"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 right-1.5 sm:top-2 sm:right-2 w-2.5 h-2.5 border-t-2 border-r-2 border-[#F2D598]/85 z-20"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 w-2.5 h-2.5 border-b-2 border-l-2 border-[#F2D598]/85 z-20"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 w-2.5 h-2.5 border-b-2 border-r-2 border-[#F2D598]/85 z-20"
              />

              {/* Full-Width Bottom Overlay: Faction Mark, Embossed Gold-Foil Role Title & Single Cynical Line */}
              <div className="relative z-20 w-full h-full flex flex-col justify-end items-center text-center px-3.5 sm:px-6 pb-2.5 sm:pb-3.5">
                {/* Faction Crest & Label */}
                <div className="inline-flex items-center justify-center gap-1.5 font-mono text-[7.5px] sm:text-[9px] font-semibold uppercase tracking-[0.22em] text-[#D4B47C] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                  <span
                    className="w-1.5 h-1.5 rotate-45 shrink-0"
                    style={{ backgroundColor: accent }}
                  />
                  <RoleIcon
                    emblem={role.emblem}
                    className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0"
                  />
                  <span>{getFactionLabel(role.faction)}</span>
                  <span
                    className="w-1.5 h-1.5 rotate-45 shrink-0"
                    style={{ backgroundColor: accent }}
                  />
                </div>

                {/* Full-Width Embossed 24k Metallic Gold-Foil Role Title (Never Clips Long Role Names Like Bodyguard) */}
                <h4 className="mt-0.5 w-full font-display text-[clamp(1.25rem,4.8vw,2.1rem)] font-bold leading-[1.04] tracking-[-0.01em] bg-gradient-to-b from-[#FFF5CF] via-[#E7C684] to-[#A88242] bg-clip-text text-transparent drop-shadow-[0_3px_12px_rgba(0,0,0,0.98)]">
                  {role.name}
                </h4>

                {/* Single Cynical Line Overlaid Across the Full Width at the Bottom */}
                <p className="mt-1 max-w-[38ch] font-serif italic text-[10px] sm:text-[13px] leading-[1.32] sm:leading-[1.38] text-[#EDE3D2] drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)]">
                  “{noirDossier.cynicalMaxims[0]}”
                </p>
              </div>
            </div>
          </div>

          {/* PLANE 3: HYPERREALISTIC WEATHERED BLACK-LINEN POCKET FOLDS (Zero Exterior Text) */}
          <svg
            viewBox="0 0 520 300"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[214px] sm:h-[288px] z-20 overflow-visible"
          >
            <defs>
              <linearGradient id="leftWingShade" x1="0%" y1="10%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#1B171A" stopOpacity="0.42" />
                <stop offset="55%" stopColor="#0C0A0C" stopOpacity="0.68" />
                <stop offset="100%" stopColor="#040305" stopOpacity="0.88" />
              </linearGradient>

              <linearGradient id="rightWingShade" x1="100%" y1="10%" x2="0%" y2="85%">
                <stop offset="0%" stopColor="#1F1A1D" stopOpacity="0.38" />
                <stop offset="55%" stopColor="#0E0B0E" stopOpacity="0.66" />
                <stop offset="100%" stopColor="#040305" stopOpacity="0.88" />
              </linearGradient>

              <linearGradient id="bottomFoldShade" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#262024" stopOpacity="0.28" />
                <stop offset="35%" stopColor="#120E11" stopOpacity="0.62" />
                <stop offset="100%" stopColor="#050406" stopOpacity="0.9" />
              </linearGradient>
            </defs>

            {/* Left Weathered Black-Linen Wing */}
            <g filter="url(#hyperFoldShadow)">
              <polygon
                points="20,16 234,158 20,286"
                fill="url(#linenTexBody)"
              />
              <polygon
                points="20,16 234,158 20,286"
                fill="url(#leftWingShade)"
              />
              <polyline
                points="20,16 234,158 20,286"
                fill="none"
                stroke="url(#wornGoldBevel)"
                strokeWidth="1.15"
              />
            </g>

            {/* Right Weathered Black-Linen Wing */}
            <g filter="url(#hyperFoldShadow)">
              <polygon
                points="500,16 286,158 500,286"
                fill="url(#linenTexBody)"
              />
              <polygon
                points="500,16 286,158 500,286"
                fill="url(#rightWingShade)"
              />
              <polyline
                points="500,16 286,158 500,286"
                fill="none"
                stroke="url(#wornGoldBevel)"
                strokeWidth="1.15"
              />
            </g>

            {/* Bottom Overlapping Black-Linen Pocket Fold (Bare Exterior — Zero Clutter) */}
            <g filter="url(#hyperFoldShadow)">
              <path
                d="M 20 286 L 204 146 Q 260 132 316 146 L 500 286 Z"
                fill="url(#linenTexBody)"
              />
              <path
                d="M 20 286 L 204 146 Q 260 132 316 146 L 500 286 Z"
                fill="url(#bottomFoldShade)"
              />
              <path
                d="M 20 286 L 204 146 Q 260 132 316 146 L 500 286 Z"
                fill="none"
                stroke="url(#wornGoldBevel)"
                strokeWidth="1.35"
              />
              <path
                d="M 34 278 L 210 154 Q 260 142 310 154 L 486 278"
                fill="none"
                stroke="url(#wornGoldBevel)"
                strokeOpacity="0.28"
                strokeWidth="0.75"
              />
            </g>
          </svg>

          {/* PLANE 4: 3D HINGED TOP WEATHERED BLACK-LINEN FLAP (Bare Exterior + Crimson-Velvet Underside) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[214px] sm:h-[288px] origin-top [transform-style:preserve-3d]"
            style={{
              transform: `rotateX(${flapRotateX}deg)`,
              zIndex: isFlapPastVertical ? 10 : 38,
            }}
          >
            <svg
              viewBox="0 0 520 300"
              className="w-full h-full overflow-visible"
            >
              <defs>
                <linearGradient id="topFlapShade" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#282226" stopOpacity="0.24" />
                  <stop offset="50%" stopColor="#120F12" stopOpacity="0.56" />
                  <stop offset="100%" stopColor="#060406" stopOpacity="0.82" />
                </linearGradient>

                <linearGradient id="topFlapVelvetUnderside" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#26060B" />
                  <stop offset="55%" stopColor="#160306" />
                  <stop offset="100%" stopColor="#0B0203" />
                </linearGradient>
              </defs>

              <g filter="url(#hyperTopFlapShadow)">
                <path
                  d="M 20 16 L 500 16 L 288 164 Q 260 184 232 164 Z"
                  fill={
                    isFlapPastVertical
                      ? 'url(#topFlapVelvetUnderside)'
                      : 'url(#linenTexFlap)'
                  }
                />
                {!isFlapPastVertical && (
                  <path
                    d="M 20 16 L 500 16 L 288 164 Q 260 184 232 164 Z"
                    fill="url(#topFlapShade)"
                  />
                )}
                <path
                  d="M 20 16 L 500 16 L 288 164 Q 260 184 232 164 Z"
                  fill="none"
                  stroke="url(#wornGoldBevel)"
                  strokeWidth="1.45"
                />
                <path
                  d="M 36 24 L 484 24 L 282 155 Q 260 171 238 155 Z"
                  fill="none"
                  stroke="url(#wornGoldBevel)"
                  strokeOpacity="0.3"
                  strokeWidth="0.8"
                />
              </g>
            </svg>
          </div>

          {/* PLANE 5: HYPERREALISTIC CRACKED BLOOD-WAX SEAL & LIVE FLYING TVS GOLD CREST DOCK */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[53%] w-[78px] h-[78px] sm:w-[92px] sm:h-[92px] flex items-center justify-center z-50"
            style={{
              transform: `translate(-50%, calc(-50% - ${round2(
                openProgress * 224
              )}px)) scale(${round2(1 - openProgress * 0.2)})`,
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
                className="absolute inset-[24%] rounded-full border border-[#D4B47C]/45 shadow-[inset_0_4px_12px_rgba(0,0,0,0.95)]"
                style={{
                  background:
                    'radial-gradient(circle, rgba(24,3,6,0.92) 0%, rgba(44,6,10,0.82) 68%, rgba(18,2,4,0.95) 100%)',
                }}
              />
            </div>

            <span
              data-tvs-dock="envelope-seal"
              data-tvs-kind="artifact"
              data-tvs-active={String(isActiveMoment)}
              data-tvs-scale={round2(0.62 - openProgress * 0.12)}
              data-tvs-rotate="0"
              data-tvs-passthrough="true"
              className="pointer-events-none absolute inset-0 rounded-full flex items-center justify-center"
            />
          </div>
        </div>
      </div>

      {/* Ultra-Minimal Bottom Line */}
      <div className="relative z-20 flex items-center justify-between gap-3 font-mono text-[8px] sm:text-[9px] uppercase tracking-[0.16em] text-[#7E776D]">
        <span>HOLD & DRAG UPWARD TO PEEK</span>
        <span className="text-[#C9A86A]">SNAPS SHUT ON RELEASE</span>
      </div>
    </div>
  );
}
