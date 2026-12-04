'use client';

import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { NOIR_ART_ASSETS } from '@/lib/landingData';
import { parlorAudio } from '@/lib/parlorAudio';

const ACTS = [
  {
    num: '01',
    short: 'Deal',
    label: 'ACT I · THE SECRET DEAL',
    title: 'The Secret Deal',
    copy: 'Every guest receives a classified identity in silence. Scripts auto-balance Town, Syndicate, and Neutrals for 4 to 20 seats, with zero peeking and zero host math.',
    detail: 'Private dossier delivery · Auto-balanced factions · 4 to 20 seats',
    image: NOIR_ART_ASSETS.actDeal,
    alt: 'Black linen dossier envelope sealed with melted oxblood wax beside a whiskey glass and brass signet ring',
    schematic: 'deal',
    accentHex: '#C42430',
    bloomGradient:
      'radial-gradient(circle at 70% 36%, rgba(196, 36, 48, 0.56), rgba(212, 180, 124, 0.2) 48%, transparent 78%)',
  },
  {
    num: '02',
    short: 'Midnight',
    label: 'ACT II · MIDNIGHT ACTIONS',
    title: 'Midnight Actions',
    copy: 'Lights drop and the room falls still. Killers strike, Doctors shield, Detectives probe, and Poisoners twist clues, all resolved automatically in strict six-stage priority.',
    detail: 'Silent night targets · Six-stage priority resolution · Zero host calculation',
    image: NOIR_ART_ASSETS.actMidnight,
    alt: 'Black leather gloves beside an antique brass skeleton key, pocket watch, and clothbound dossier in venetian shadows',
    schematic: 'midnight',
    accentHex: '#5D8FC4',
    bloomGradient:
      'radial-gradient(circle at 64% 34%, rgba(79, 121, 168, 0.6), rgba(212, 180, 124, 0.18) 50%, transparent 78%)',
  },
  {
    num: '03',
    short: 'Dawn',
    label: 'ACT III · DAWN & THE TRIAL',
    title: 'Dawn & The Trial',
    copy: 'Morning breaks in ink. The Midnight Gazette announces who fell overnight, opening ruthless debate, accusations, and a high-stakes vote before the Syndicate takes parity.',
    detail: 'Morning broadsheet reveals · Open accusations · Majority trial ballot',
    image: NOIR_ART_ASSETS.actDawn,
    alt: 'Folded crime broadsheet newspaper beside a tarnished brass judge gavel and smoking brass ashtray',
    schematic: 'dawn',
    accentHex: '#D4B47C',
    bloomGradient:
      'radial-gradient(circle at 56% 36%, rgba(212, 180, 124, 0.56), rgba(166, 28, 38, 0.22) 52%, transparent 80%)',
  },
] as const;

type ActDef = (typeof ACTS)[number];

function ActBrassSchematic({ kind }: { kind: 'deal' | 'midnight' | 'dawn' }) {
  if (kind === 'deal') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 320 200"
        className="w-full h-full stroke-[#D4B47C]/55 fill-none"
      >
        <circle cx="242" cy="84" r="46" strokeWidth="0.75" strokeDasharray="3 4" />
        <circle cx="242" cy="84" r="32" strokeWidth="0.75" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = Number((242 + Math.cos(rad) * 46).toFixed(2));
          const y = Number((84 + Math.sin(rad) * 46).toFixed(2));
          return <circle key={deg} cx={x} cy={y} r="2.2" fill="#D4B47C" />;
        })}
        <line x1="20" y1="22" x2="112" y2="22" strokeWidth="0.75" />
        <line x1="20" y1="22" x2="20" y2="44" strokeWidth="0.75" />
      </svg>
    );
  }
  if (kind === 'midnight') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 320 200"
        className="w-full h-full stroke-[#D4B47C]/55 fill-none"
      >
        <path d="M 36 140 Q 160 24 284 140" strokeWidth="0.75" strokeDasharray="4 4" />
        <line x1="36" y1="140" x2="284" y2="140" strokeWidth="0.75" />
        {[0, 1, 2, 3, 4, 5].map((step) => {
          const x = 44 + step * 46;
          return (
            <g key={step}>
              <line x1={x} y1="134" x2={x} y2="146" strokeWidth="0.9" />
              <circle cx={x} cy="140" r="2" fill="#D4B47C" />
            </g>
          );
        })}
        <rect x="234" y="20" width="66" height="36" strokeWidth="0.75" />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 200"
      className="w-full h-full stroke-[#D4B47C]/55 fill-none"
    >
      <line x1="28" y1="30" x2="292" y2="30" strokeWidth="0.75" />
      <line x1="28" y1="35" x2="292" y2="35" strokeWidth="0.75" />
      <line x1="160" y1="35" x2="160" y2="165" strokeWidth="0.75" strokeDasharray="2 4" />
      <circle cx="160" cy="100" r="34" strokeWidth="0.75" />
      <line x1="126" y1="100" x2="194" y2="100" strokeWidth="0.75" />
    </svg>
  );
}

/**
 * GPU-compositor-only scroll-scrubbed Act Layer.
 * Uses only transform + opacity (including a pre-filtered static darkroom plate
 * fading opacity over the color plate instead of per-frame CSS filter churn).
 */
function ScrubbedActLayer({
  act,
  idx,
  progress,
  isCurrent,
}: {
  act: ActDef;
  idx: number;
  progress: MotionValue<number>;
  isCurrent: boolean;
}) {
  const y = useTransform(
    progress,
    idx === 0
      ? [0, 0.26, 0.46, 1]
      : idx === 1
      ? [0, 0.24, 0.44, 0.62, 0.82, 1]
      : [0, 0.6, 0.8, 1],
    idx === 0
      ? [0, 0, -48, -64]
      : idx === 1
      ? [72, 72, 0, 0, -48, -64]
      : [76, 76, 0, 0]
  );

  const scale = useTransform(
    progress,
    idx === 0
      ? [0, 0.26, 0.46, 1]
      : idx === 1
      ? [0, 0.24, 0.44, 0.62, 0.82, 1]
      : [0, 0.6, 0.8, 1],
    idx === 0
      ? [1, 1, 0.92, 0.88]
      : idx === 1
      ? [0.92, 0.92, 1, 1, 0.92, 0.88]
      : [0.92, 0.92, 1, 1]
  );

  const rotateX = useTransform(
    progress,
    idx === 0
      ? [0, 0.26, 0.46, 1]
      : idx === 1
      ? [0, 0.24, 0.44, 0.62, 0.82, 1]
      : [0, 0.6, 0.8, 1],
    idx === 0
      ? [0, 0, 8, 12]
      : idx === 1
      ? [-10, -10, 0, 0, 8, 12]
      : [-10, -10, 0, 0]
  );

  const opacity = useTransform(
    progress,
    idx === 0
      ? [0, 0.28, 0.42, 1]
      : idx === 1
      ? [0, 0.26, 0.4, 0.64, 0.78, 1]
      : [0, 0.62, 0.78, 1],
    idx === 0
      ? [1, 1, 0, 0]
      : idx === 1
      ? [0, 0, 1, 1, 0, 0]
      : [0, 0, 1, 1]
  );

  // Counter-velocity artwork pan inside the cinematic frame
  const imgY = useTransform(
    progress,
    idx === 0 ? [0, 0.45] : idx === 1 ? [0.25, 0.8] : [0.58, 1],
    [-22, 22]
  );

  // Compositor-only darkroom-to-color bloom: fade monochrome top layer opacity from 1 -> 0
  const monochromeOpacity = useTransform(
    progress,
    idx === 0
      ? [0, 0.14, 0.34]
      : idx === 1
      ? [0.26, 0.44, 0.68]
      : [0.6, 0.8, 1],
    [0.92, 0, 0]
  );

  const bloomOpacity = useTransform(
    progress,
    idx === 0
      ? [0, 0.14, 0.36]
      : idx === 1
      ? [0.26, 0.44, 0.72]
      : [0.6, 0.8, 1],
    [0.14, 0.92, 0.72]
  );

  const barScaleX = useTransform(
    progress,
    idx === 0 ? [0, 0.24] : idx === 1 ? [0.28, 0.56] : [0.62, 0.9],
    [0.15, 1]
  );

  const numeralY = useTransform(
    progress,
    idx === 0 ? [0, 0.48] : idx === 1 ? [0.24, 0.82] : [0.58, 1],
    [28, -28]
  );

  return (
    <motion.article
      style={{
        y,
        scale,
        rotateX,
        opacity,
        zIndex: isCurrent ? 20 : 10 - idx,
        pointerEvents: isCurrent ? 'auto' : 'none',
        transformStyle: 'preserve-3d',
      }}
      className="absolute inset-0 bg-[#08080B] border border-[#F0ECE4]/14 shadow-[0_28px_72px_rgba(0,0,0,0.82)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 will-change-transform"
    >
      {/* Top Illuminated Accent Line */}
      <motion.div
        aria-hidden="true"
        style={{
          scaleX: barScaleX,
          backgroundColor: act.accentHex,
          transformOrigin: 'left',
        }}
        className="absolute top-0 inset-x-0 h-[3px] z-20 will-change-transform"
      />

      {/* Left (7 cols): Cinematic Parallax Plate with GPU-Composited Color Bloom */}
      <div className="lg:col-span-7 relative h-[175px] sm:h-[260px] lg:h-full overflow-hidden border-b lg:border-b-0 lg:border-r border-[#F0ECE4]/12 bg-[#0C0C0F]">
        <motion.div
          style={{ y: imgY }}
          className="relative w-full h-[126%] -mt-[13%] will-change-transform"
        >
          {/* Full-color base artwork */}
          <img
            src={act.image}
            alt={act.alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover brightness-[0.98] contrast-[1.08]"
          />
          {/* Pre-filtered darkroom monochrome twin — fades smoothly via GPU opacity */}
          <motion.img
            src={act.image}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            style={{ opacity: monochromeOpacity }}
            className="pointer-events-none absolute inset-0 w-full h-full object-cover grayscale brightness-[0.46] contrast-[1.22] will-change-transform"
          />
        </motion.div>

        <motion.div
          aria-hidden="true"
          style={{
            opacity: bloomOpacity,
            background: act.bloomGradient,
          }}
          className="pointer-events-none absolute inset-0 mix-blend-screen"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#070708]/92 via-[#070708]/22 to-[#070708]/36"
        />

        <div className="pointer-events-none absolute inset-0 p-4 sm:p-5">
          <ActBrassSchematic kind={act.schematic} />
        </div>

        <span
          style={{ color: act.accentHex }}
          className="absolute bottom-3 left-4 sm:left-6 font-mono text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.22em]"
        >
          {act.label}
        </span>
      </div>

      {/* Right (5 cols): Editorial Act Narrative with Drifting Background Numeral */}
      <div className="lg:col-span-5 relative p-5 sm:p-8 lg:p-10 flex flex-col justify-between bg-[#09090C] overflow-hidden">
        <motion.span
          aria-hidden="true"
          style={{ y: numeralY, color: `${act.accentHex}18` }}
          className="pointer-events-none select-none absolute -right-2 -top-4 sm:-right-3 sm:-top-6 font-display text-[110px] sm:text-[175px] leading-none tracking-[-0.04em] will-change-transform"
        >
          {act.num}
        </motion.span>

        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-2 h-2 rotate-45"
              style={{ backgroundColor: act.accentHex }}
            />
            <span
              style={{ color: act.accentHex }}
              className="font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.22em] tabular-nums"
            >
              Act {act.num} of 03
            </span>
          </div>

          <h3 className="mt-2.5 sm:mt-4 font-display text-[clamp(1.55rem,3vw,2.75rem)] leading-[1.02] tracking-[-0.02em] text-[#F0ECE4]">
            {act.title}
          </h3>

          <div
            aria-hidden="true"
            className="mt-3 sm:mt-4 w-12 h-[2px]"
            style={{ backgroundColor: act.accentHex }}
          />

          <p className="mt-3 sm:mt-5 text-[13.5px] sm:text-[15.5px] leading-[1.6] sm:leading-[1.7] text-[#B8B2A8] max-w-[40ch]">
            {act.copy}
          </p>
        </div>

        <div className="relative z-10 pt-3.5 sm:pt-5 mt-3.5 sm:mt-6 border-t border-[#F0ECE4]/12">
          <p className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.16em] sm:tracking-[0.18em] text-[#D4B47C]">
            {act.detail}
          </p>
        </div>
      </div>
    </motion.article>
  );
}

export function HowItPlaysSection() {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });

  // Damped spring eliminates wheel-notch stutter across all 3 Acts
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.25,
    restDelta: 0.0005,
  });

  const [activeActIdx, setActiveActIdx] = useState(0);

  const syncActFromProgress = (latest: number) => {
    const next = latest < 0.36 ? 0 : latest < 0.7 ? 1 : 2;
    setActiveActIdx((prev) => (prev === next ? prev : next));
  };

  useMotionValueEvent(scrollYProgress, 'change', syncActFromProgress);

  useEffect(() => {
    const syncFromDom = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));
      syncActFromProgress(raw);
    };
    syncFromDom();
    window.addEventListener('scroll', syncFromDom, { passive: true });
    window.addEventListener('resize', syncFromDom, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncFromDom);
      window.removeEventListener('resize', syncFromDom);
    };
  }, []);

  // Compositor-only headline illumination & scaleX progress bar
  const headlineGlowOpacity = useTransform(smoothProgress, [0, 0.55], [0, 1]);
  const scrubScaleX = useTransform(smoothProgress, [0, 1], [0.1, 1]);

  const jumpToAct = (idx: number) => {
    parlorAudio.playFoley('paper');
    const runway = runwayRef.current;
    if (!runway) return;
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(0, runway.offsetHeight - window.innerHeight);
    const targetFraction = idx === 0 ? 0.08 : idx === 1 ? 0.54 : 0.92;
    window.scrollTo({
      top: runwayTop + scrollable * targetFraction,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="how-it-plays"
      className="bg-[#070708] border-b border-[#F0ECE4]/12 overflow-x-clip scroll-mt-[80px] md:scroll-mt-[96px]"
    >
      <div className="max-w-[1440px] mx-auto border-x border-[#F0ECE4]/10">
        {/* Continuously Scrubbed In-Place 3-Act Parallax Chronicle (Playing modes live strictly in Play Now modal) */}
        <div ref={runwayRef} className="relative min-h-[260vh]">
          <div className="sticky top-[74px] sm:top-[88px] md:top-[96px] min-h-[calc(100vh-84px)] md:min-h-[calc(100vh-96px)] flex flex-col justify-start lg:justify-center overflow-hidden pb-14 lg:pb-6">
            {/* Header Row + Interactive Act Tabs */}
            <div className="px-5 sm:px-10 lg:px-14 py-4 sm:py-6 lg:py-6 border-b border-[#F0ECE4]/12 flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-5">
              <div className="max-w-[680px]">
                <h2 className="relative font-display text-[clamp(1.85rem,3.8vw,3.5rem)] font-medium leading-[1.02] tracking-[-0.02em] [text-wrap:balance]">
                  <span className="text-[#F5F0E6]">How Midnight Unfolds</span>
                  <motion.span
                    aria-hidden="true"
                    style={{ opacity: headlineGlowOpacity }}
                    className="pointer-events-none absolute inset-0 select-none bg-gradient-to-r from-[#F2D28E] via-[#E0525E] to-[#D4B47C] bg-clip-text text-transparent"
                  >
                    How Midnight Unfolds
                  </motion.span>
                </h2>
              </div>

              <div className="flex items-center justify-between lg:justify-end gap-3 sm:gap-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {ACTS.map((act, idx) => {
                    const isCurrent = activeActIdx === idx;
                    return (
                      <button
                        key={act.num}
                        type="button"
                        onClick={() => jumpToAct(idx)}
                        className={`px-2.5 sm:px-3 py-1.5 font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.16em] border transition-colors cursor-pointer whitespace-nowrap ${
                          isCurrent
                            ? 'border-[#D4B47C] bg-[#D4B47C] text-[#070708] font-semibold'
                            : 'border-[#F0ECE4]/16 bg-[#0B0B0E] text-[#98938B] hover:text-[#F0ECE4]'
                        }`}
                      >
                        {act.num} · {act.short}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* In-Place Stacked Act Stage */}
            <div className="px-5 sm:px-10 lg:px-14 py-4 sm:py-7 lg:py-9 bg-[radial-gradient(ellipse_75%_55%_at_50%_42%,rgba(212,180,124,0.06),transparent_72%)]">
              <div
                className="relative w-full h-[415px] sm:h-[510px] lg:h-[430px]"
                style={{ perspective: '1600px' }}
              >
                {ACTS.map((act, idx) => (
                  <ScrubbedActLayer
                    key={act.num}
                    act={act}
                    idx={idx}
                    progress={smoothProgress}
                    isCurrent={activeActIdx === idx}
                  />
                ))}
              </div>

              {/* Compositor-Only Illuminated Scroll Progress Bar */}
              <div className="mt-4 sm:mt-6 flex items-center gap-4 sm:gap-5">
                <span className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.18em] text-[#98938B] whitespace-nowrap shrink-0">
                  Scroll Through All 3 Acts
                </span>
                <div className="h-[2px] flex-1 bg-[#F0ECE4]/12 overflow-hidden">
                  <motion.div
                    style={{ scaleX: scrubScaleX, transformOrigin: 'left' }}
                    className="h-full w-full bg-gradient-to-r from-[#C42430] via-[#5D8FC4] to-[#D4B47C] will-change-transform"
                  />
                </div>
                <span className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.2em] text-[#D4B47C] tabular-nums shrink-0">
                  0{activeActIdx + 1} / 03
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
