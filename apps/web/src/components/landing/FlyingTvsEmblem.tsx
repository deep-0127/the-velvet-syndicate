'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { parlorAudio } from '@/lib/parlorAudio';
import {
  computeCrestTarget,
  easeInOutCubic,
  lerp,
  type DockKind,
  type DockSnapshot,
} from '@/lib/crestFlight';

interface FlyingTvsEmblemProps {
  onPlayNow: () => void;
}

interface FlightArcState {
  active: boolean;
  startTime: number;
  duration: number;
  fromX: number;
  fromY: number;
  fromScale: number;
  fromRotate: number;
  fromRotateY: number;
  fromGlow: number;
  arcX: number;
  arcY: number;
  popBoost: number;
}

/**
 * Single living 24k sculpted gold TVS crest (`/tvs-crest.png`).
 *
 * Lifecycle across the landing page:
 * 1. Begins seated in the top bar (`header-crest`) with the grand velvet curtain reveal.
 * 2. Pops off the top bar as soon as the user scrolls (`scrollY > 36`), allowing
 *    "The Velvet Syndicate" wordmark to slide smoothly left into its vacated space.
 * 3. Glides smoothly along curved golden arcs into ONLY authentic thematic crest homes:
 *    - Hero Role Card Crown (`hero-card-crown`)
 *    - Active 3D Dossier Hardcover Medallion (`book-town` / `book-syndicate` / `book-neutral`),
 *      locking 1:1 with the book's scroll parallax, scale, and hinged 3D `rotateY` angle
 *    - Moment II Molten Crimson Wax Seal on the Envelope (`envelope-seal`)
 *    - Moment IV Midnight Gazette Broadsheet Masthead (`gazette-masthead`)
 * 4. Cruises cleanly in the right-hand margin corridor during intervening sections
 *    (never covering photos, lamps, or cards) and finally settles permanently into
 *    the Footer brand emblem slot (`footer-crest`).
 */
export function FlyingTvsEmblem({ onPlayNow }: FlyingTvsEmblemProps) {
  const prefersReduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [passthrough, setPassthrough] = useState(false);
  const [activeDockId, setActiveDockId] = useState('header-crest');
  const [mode, setMode] = useState<'docked' | 'cruising'>('docked');
  const [showInitialCurtain, setShowInitialCurtain] = useState(true);

  const lastDockIdRef = useRef<string>('');
  const initializedRef = useRef(false);
  const flightRef = useRef<FlightArcState>({
    active: false,
    startTime: 0,
    duration: 420,
    fromX: 0,
    fromY: 0,
    fromScale: 1,
    fromRotate: 0,
    fromRotateY: 0,
    fromGlow: 0.5,
    arcX: 0,
    arcY: 0,
    popBoost: 0.2,
  });

  // Raw MotionValues give zero-lag 1:1 synchronized parallax when seated on
  // moving elements (Hero card, hinged 3D Dossier casebooks, Envelope wax seal)
  // while our rAF interpolator sculpts silky curved arcs between distinct docks.
  const x = useMotionValue(-120);
  const y = useMotionValue(-120);
  const scale = useMotionValue(1);
  const rotate = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const glow = useMotionValue(0.5);
  const opacity = useMotionValue(0);

  useEffect(() => {
    setMounted(true);
    const hideTimer = window.setTimeout(() => {
      setShowInitialCurtain(false);
    }, 1500);
    return () => window.clearTimeout(hideTimer);
  }, []);

  useEffect(() => {
    if (!mounted || prefersReduced) return;

    let rafId = 0;

    const readActiveDocks = (): DockSnapshot[] => {
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>('[data-tvs-dock]')
      );
      const snapshots: DockSnapshot[] = [];

      for (const el of nodes) {
        if (el.getAttribute('data-tvs-active') === 'false') continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;

        const id = el.getAttribute('data-tvs-dock') || 'dock';
        const kindAttr = el.getAttribute('data-tvs-kind') as DockKind | null;
        const kind: DockKind =
          kindAttr ??
          (id === 'header-crest'
            ? 'header'
            : id === 'footer-crest'
            ? 'footer'
            : id.startsWith('book-')
            ? 'book'
            : id === 'hero-card-crown'
            ? 'hero'
            : 'artifact');

        const scaleAttr = el.getAttribute('data-tvs-scale');
        const parsedScale = scaleAttr ? Number(scaleAttr) : undefined;
        const ryAttr = el.getAttribute('data-tvs-ry');
        const rotAttr = el.getAttribute('data-tvs-rotate');
        const opAttr = el.getAttribute('data-tvs-opacity');

        snapshots.push({
          id,
          kind,
          cx: rect.left + rect.width / 2,
          cy: rect.top + rect.height / 2,
          width: rect.width,
          height: rect.height,
          scale: parsedScale && Number.isFinite(parsedScale) ? parsedScale : undefined,
          rotate: rotAttr ? Number(rotAttr) || 0 : 0,
          rotateY: ryAttr ? Number(ryAttr) || 0 : 0,
          passthrough: el.getAttribute('data-tvs-passthrough') === 'true',
          opacity: opAttr ? Number(opAttr) : 1,
        });
      }

      return snapshots;
    };

    const syncFrame = (now: number): boolean => {
      const vh = window.innerHeight || 800;
      const vw = window.innerWidth || 1280;
      const headerEl = document.querySelector('header');
      const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 88;
      const maxScrollY = Math.max(
        0,
        document.documentElement.scrollHeight - vh
      );

      const docks = readActiveDocks();
      const target = computeCrestTarget({
        scrollY: window.scrollY,
        maxScrollY,
        vw,
        vh,
        headerHeight,
        docks,
      });

      // Instant placement on very first mount frame (no awkward fly-in from offscreen)
      if (!initializedRef.current) {
        initializedRef.current = true;
        lastDockIdRef.current = target.id;
        x.set(target.x);
        y.set(target.y);
        scale.set(target.scale);
        rotate.set(target.rotate);
        rotateY.set(target.rotateY);
        glow.set(target.glow);
        opacity.set(target.opacity);
        setPassthrough(target.passthrough);
        setActiveDockId(target.id);
        setMode(target.mode);
        return false;
      }

      const prevId = lastDockIdRef.current;
      const dockChanged = prevId !== target.id;

      if (dockChanged) {
        lastDockIdRef.current = target.id;
        setPassthrough((prev) =>
          prev === target.passthrough ? prev : target.passthrough
        );
        setActiveDockId((prev) => (prev === target.id ? prev : target.id));
        setMode((prev) => (prev === target.mode ? prev : target.mode));

        const fromX = x.get();
        const fromY = y.get();
        const dx = target.x - fromX;
        const dy = target.y - fromY;
        const dist = Math.hypot(dx, dy);

        const isBookHandoff =
          prevId.startsWith('book-') && target.id.startsWith('book-');
        const isHeaderPop =
          prevId === 'header-crest' || target.id === 'header-crest';
        const isFooterSettle = target.id === 'footer-crest';

        const duration = isBookHandoff
          ? 280
          : isHeaderPop || isFooterSettle
          ? 520
          : Math.max(320, Math.min(500, 260 + dist * 0.24));

        const dir = dx >= 0 ? 1 : -1;
        const arcMag = isBookHandoff
          ? 18
          : vw < 640
          ? Math.min(34, dist * 0.12)
          : Math.min(72, dist * 0.14);

        flightRef.current = {
          active: dist > 4,
          startTime: now,
          duration,
          fromX,
          fromY,
          fromScale: scale.get(),
          fromRotate: rotate.get(),
          fromRotateY: rotateY.get(),
          fromGlow: glow.get(),
          arcX: isHeaderPop ? dir * (vw < 640 ? 22 : 44) : -dir * arcMag * 0.55,
          arcY: isHeaderPop ? -28 : -Math.min(26, arcMag * 0.4),
          popBoost: isHeaderPop ? 0.28 : isBookHandoff ? 0.12 : 0.18,
        };
      } else {
        setPassthrough((prev) =>
          prev === target.passthrough ? prev : target.passthrough
        );
      }

      const fl = flightRef.current;
      if (fl.active) {
        const rawT = (now - fl.startTime) / Math.max(1, fl.duration);
        if (rawT >= 1) {
          fl.active = false;
          x.set(target.x);
          y.set(target.y);
          scale.set(target.scale);
          rotate.set(target.rotate);
          rotateY.set(target.rotateY);
          glow.set(target.glow);
          opacity.set(target.opacity);
          return false;
        }

        const u = easeInOutCubic(rawT);
        const arc = Math.sin(u * Math.PI);
        const dir = target.x >= fl.fromX ? 1 : -1;

        x.set(lerp(fl.fromX, target.x, u) + fl.arcX * arc);
        y.set(lerp(fl.fromY, target.y, u) + fl.arcY * arc);
        scale.set(lerp(fl.fromScale, target.scale, u) + fl.popBoost * arc);
        rotate.set(lerp(fl.fromRotate, target.rotate, u) + 12 * dir * arc);
        rotateY.set(lerp(fl.fromRotateY, target.rotateY, u) + 28 * dir * arc);
        glow.set(lerp(fl.fromGlow, target.glow, u) + 0.42 * arc);
        opacity.set(Math.max(0.92, target.opacity));
        return true;
      }

      // Direct 1:1 locked synchronization with live dock coordinates & 3D tilt
      x.set(target.x);
      y.set(target.y);
      scale.set(target.scale);
      rotate.set(target.rotate);
      rotateY.set(target.rotateY);
      glow.set(target.glow);
      opacity.set(target.opacity);
      return false;
    };

    let settleUntil = performance.now() + 900;

    const tick = (now: number) => {
      const flightActive = syncFrame(now);
      if (flightActive || now < settleUntil) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const scheduleSync = (durationMs = 850) => {
      settleUntil = Math.max(settleUntil, performance.now() + durationMs);
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onScrollOrResize = () => scheduleSync(1200);
    const onDockChange = () => scheduleSync(1200);

    scheduleSync(1200);

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    window.addEventListener('tvs-dock-change', onDockChange);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('tvs-dock-change', onDockChange);
    };
  }, [mounted, prefersReduced, x, y, scale, rotate, rotateY, glow, opacity]);

  if (!mounted || prefersReduced) return null;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    parlorAudio.playFoley('brass');
    onPlayNow();
  };

  return (
    <div
      data-testid="flying-tvs-emblem"
      data-active-dock={activeDockId}
      data-crest-mode={mode}
      className="pointer-events-none fixed inset-0 z-[45] overflow-hidden"
      style={{ perspective: '1600px' }}
    >
      <motion.button
        type="button"
        onClick={handleClick}
        data-testid="flying-tvs-emblem-btn"
        aria-label="Play Now · Choose Live Room or Tabletop Mode"
        title="Play Now"
        tabIndex={passthrough ? -1 : 0}
        style={{
          x,
          y,
          scale,
          rotate,
          rotateY,
          opacity,
        }}
        className={`group relative w-[66px] h-[66px] -ml-[33px] -mt-[33px] will-change-transform flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4B47C] ${
          passthrough ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
        }`}
      >
        {/* Warm golden candlelight flight halo */}
        <motion.span
          aria-hidden="true"
          style={{ opacity: glow }}
          className="pointer-events-none absolute -inset-3 rounded-full bg-[radial-gradient(circle,rgba(247,214,132,0.52)_0%,rgba(196,36,48,0.22)_48%,transparent_72%)] blur-[7px] transition-transform duration-200 group-hover:scale-125"
        />

        {/* Initial grand velvet curtain reveal on first arrival in the Top Bar */}
        {showInitialCurtain && activeDockId === 'header-crest' && (
          <>
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0.95, scale: 0.55 }}
              animate={{ opacity: 0, scale: 1.85 }}
              transition={{ duration: 1.25, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-0 rounded-full border border-[#FFE5A3] shadow-[0_0_32px_rgba(255,220,130,0.8)]"
            />
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 1, opacity: 1 }}
              animate={{ scaleX: 0, opacity: 0 }}
              transition={{ duration: 0.85, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 bg-gradient-to-r from-[#45070D] via-[#8F1520] to-[#A61C26]"
            />
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 1, opacity: 1 }}
              animate={{ scaleX: 0, opacity: 0 }}
              transition={{ duration: 0.85, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'right center' }}
              className="pointer-events-none absolute inset-y-0 right-0 w-1/2 z-20 bg-gradient-to-l from-[#45070D] via-[#8F1520] to-[#A61C26]"
            />
          </>
        )}

        {/* Pure sculpted 24k gold TVS crest with zero background box or text over it */}
        <img
          src="/tvs-crest.png"
          alt=""
          referrerPolicy="no-referrer"
          className="relative w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.88)] brightness-110 contrast-110 transition-transform duration-200 group-hover:scale-110 group-active:scale-95"
        />
      </motion.button>
    </div>
  );
}
