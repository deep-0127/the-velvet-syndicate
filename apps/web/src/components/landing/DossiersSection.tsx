'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { ROLE_LIST, type Faction } from '@velvet/engine';
import {
  getFactionBriefs,
  NOIR_ART_ASSETS,
  type FactionBrief,
} from '@/lib/landingData';
import { parlorAudio } from '@/lib/parlorAudio';

interface DossiersSectionProps {
  onOpenArchive: (faction: Faction | 'all') => void;
}

/**
 * Continuously scroll-scrubbed 3D hardcover volume stacked in place.
 * Uses clean non-overlapping opacity envelopes (fading completely to 0),
 * single-level perspective with explicit Z separation on the hinged front
 * cover to eliminate 3D z-fighting, and spring-damped scroll-synchronized swing.
 */
function ScrubbedCasebookLayer({
  brief,
  idx,
  progress,
  isCurrent,
  onSelect,
}: {
  brief: FactionBrief;
  idx: number;
  progress: MotionValue<number>;
  isCurrent: boolean;
  onSelect: (faction: Faction) => void;
}) {
  const dockRef = useRef<HTMLSpanElement | null>(null);

  const y = useTransform(
    progress,
    idx === 0
      ? [0, 0.27, 0.39, 1]
      : idx === 1
      ? [0, 0.27, 0.39, 0.61, 0.73, 1]
      : [0, 0.61, 0.73, 1],
    idx === 0
      ? [0, 0, -48, -64]
      : idx === 1
      ? [56, 56, 0, 0, -48, -64]
      : [56, 56, 0, 0]
  );

  const scale = useTransform(
    progress,
    idx === 0
      ? [0, 0.27, 0.39, 1]
      : idx === 1
      ? [0, 0.27, 0.39, 0.61, 0.73, 1]
      : [0, 0.61, 0.73, 1],
    idx === 0
      ? [1, 1, 0.92, 0.88]
      : idx === 1
      ? [0.92, 0.92, 1, 1, 0.92, 0.88]
      : [0.92, 0.92, 1, 1]
  );

  const opacity = useTransform(
    progress,
    idx === 0
      ? [0, 0.28, 0.38, 1]
      : idx === 1
      ? [0, 0.3, 0.4, 0.62, 0.72, 1]
      : [0, 0.64, 0.74, 1],
    idx === 0
      ? [1, 1, 0, 0]
      : idx === 1
      ? [0, 0, 1, 1, 0, 0]
      : [0, 0, 1, 1]
  );

  const coverRotateY = useTransform(
    progress,
    idx === 0
      ? [0, 0.14, 0.28, 0.38]
      : idx === 1
      ? [0.3, 0.44, 0.62, 0.72]
      : [0.64, 0.78, 1],
    idx === 0
      ? [-10, -24, -24, -4]
      : idx === 1
      ? [-4, -24, -24, -4]
      : [-4, -24, -24]
  );

  useMotionValueEvent(coverRotateY, 'change', (ry) => {
    const el = dockRef.current;
    if (el) el.setAttribute('data-tvs-ry', ry.toFixed(2));
  });

  useMotionValueEvent(opacity, 'change', (op) => {
    const el = dockRef.current;
    if (el) el.setAttribute('data-tvs-opacity', op.toFixed(2));
  });

  useEffect(() => {
    const el = dockRef.current;
    if (!el) return;
    el.setAttribute('data-tvs-ry', coverRotateY.get().toFixed(2));
    el.setAttribute('data-tvs-opacity', opacity.get().toFixed(2));
  }, [coverRotateY, opacity]);

  return (
    <motion.div
      style={{
        y,
        scale,
        opacity,
        zIndex: isCurrent ? 20 : 10 - idx,
        pointerEvents: isCurrent ? 'auto' : 'none',
      }}
      className="absolute inset-0 will-change-transform"
    >
      <div className="h-full w-full" style={{ perspective: '1600px' }}>
        <button
          type="button"
          onClick={() => onSelect(brief.id)}
          tabIndex={isCurrent ? 0 : -1}
          aria-hidden={!isCurrent}
          className="group relative w-full h-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Inner Revealed Faction Plate */}
          <span
            className="absolute inset-0 right-[14px] bg-[#131214] border border-[#D4B47C]/35 overflow-hidden flex flex-col justify-between p-5 sm:p-6"
            style={{ transform: 'translateZ(0px)' }}
          >
            <img
              src={brief.plateSrc}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover scale-[1.06] opacity-65"
            />
            <span
              aria-hidden="true"
              className="block absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/50 to-[#09090B]/35"
            />
            <span className="relative z-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
              <span>{brief.title}</span>
              <span>{brief.count} FILES</span>
            </span>
            <span className="block relative z-10">
              <span className="block font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#D4B47C]/85">
                Classified Dossiers · Click Volume to Open
              </span>
            </span>
          </span>

          {/* Layered Deckle Paper Edge Block */}
          <span
            aria-hidden="true"
            className="block casebook-pages absolute top-[6px] bottom-[6px] right-0 w-[14px] border-y border-r border-[#D4B47C]/35 shadow-inner"
            style={{ transform: 'translateZ(1px)' }}
          />

          {/* Scroll-Swinging Hardcover Front Plate with Rich Archival Still Texture */}
          <motion.span
            style={{
              rotateY: coverRotateY,
              z: 6,
              transformOrigin: 'left center',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="absolute inset-0 right-[14px] bg-[#0D0D11] border border-[#D4B47C]/70 overflow-hidden flex flex-col justify-between p-5 sm:p-7 shadow-[18px_24px_44px_rgba(0,0,0,0.88)] will-change-transform"
          >
            {/* Embossed Archival Cover Still Plate */}
            <img
              src={brief.plateSrc}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.34] scale-[1.03] contrast-110 transition-transform duration-500 group-hover:scale-[1.07]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none block absolute inset-0 bg-gradient-to-t from-[#08080B]/95 via-[#0B0A0E]/72 to-[#09080C]/84"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none block absolute inset-0"
              style={{
                background: `radial-gradient(circle at 78% 28%, ${brief.accentHex}33, transparent 62%)`,
              }}
            />
            {/* Inner Gold Foil Embossed Cover Rule */}
            <span
              aria-hidden="true"
              className="pointer-events-none block absolute inset-2.5 border border-[#D4B47C]/25"
            />

            <span
              aria-hidden="true"
              className="block pointer-events-none absolute inset-y-0 left-0 w-4 sm:w-5 bg-gradient-to-r from-black/80 via-white/[0.05] to-transparent border-r border-[#D4B47C]/25"
            />

            <span className="relative z-10 pl-2.5 sm:pl-3 flex items-center justify-between">
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#D4B47C]">
                {brief.volumeLabel}
              </span>
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#C8C2B8] tabular-nums">
                {brief.count} Dossiers
              </span>
            </span>

            {/* Embossed Gold Cover Medallion Dock on the Hardcover Front Plate */}
            <span
              ref={dockRef}
              data-tvs-dock={`book-${brief.id}`}
              data-tvs-kind="book"
              data-tvs-active={String(isCurrent)}
              data-tvs-passthrough="true"
              aria-hidden="true"
              className="pointer-events-none absolute right-5 sm:right-7 top-12 sm:top-14 z-10 w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-[#D4B47C]/50 bg-[#09080C]/90 flex items-center justify-center shadow-[0_0_18px_rgba(212,180,124,0.22)]"
            >
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-dashed border-[#D4B47C]/40" />
            </span>

            <span className="relative z-10 block pl-2.5 sm:pl-3 my-auto pr-12 sm:pr-14">
              <span
                aria-hidden="true"
                className="block w-12 sm:w-14 h-[2.5px] mb-3.5 sm:mb-5"
                style={{ backgroundColor: brief.accentHex }}
              />
              <span className="block font-display text-2xl sm:text-[36px] leading-[1.0] text-[#F0ECE4] drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]">
                {brief.title}
              </span>
              <span className="block mt-2 sm:mt-3 text-[12px] sm:text-[13.5px] leading-[1.52] sm:leading-[1.58] text-[#CBC5BB] max-w-[26ch]">
                {brief.creed}
              </span>
            </span>

            <span className="relative z-10 pl-2.5 sm:pl-3 pt-3 sm:pt-4 border-t border-[#F0ECE4]/16 flex items-center justify-between font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.18em]">
              <span className="text-[#B8B2A8]">The Velvet Syndicate</span>
              <span className="text-[#D4B47C]">Open Volume →</span>
            </span>
          </motion.span>
        </button>
      </div>
    </motion.div>
  );
}

export function DossiersSection({ onOpenArchive }: DossiersSectionProps) {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [activeBookIdx, setActiveBookIdx] = useState(0);

  const factionBriefs = useMemo(() => getFactionBriefs(ROLE_LIST), []);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });

  // Crisp damped spring turns stepped mouse-wheel scroll into velvety motion without lag
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 210,
    damping: 30,
    mass: 0.18,
    restDelta: 0.0005,
  });

  const syncBookFromProgress = (latest: number) => {
    const next = latest < 0.34 ? 0 : latest < 0.68 ? 1 : 2;
    setActiveBookIdx((prev) => (prev === next ? prev : next));
  };

  // Drive both activeBookIdx AND live crest-sync from smoothProgress so
  // the golden crest turns and tilts 100% hand-in-hand with each 3D hardcover!
  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    syncBookFromProgress(latest);
    window.dispatchEvent(new Event('tvs-dock-change'));
  });

  useEffect(() => {
    const syncInitial = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));
      syncBookFromProgress(raw);
    };
    syncInitial();
    window.addEventListener('resize', syncInitial, { passive: true });
    return () => {
      window.removeEventListener('resize', syncInitial);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(new Event('tvs-dock-change'));
  }, [activeBookIdx]);

  const progressScaleX = useTransform(smoothProgress, [0, 1], [0.1, 1]);
  const activeBrief = factionBriefs[activeBookIdx] ?? factionBriefs[0]!;

  const jumpToBook = (idx: number) => {
    parlorAudio.playFoley('paper');
    const runway = runwayRef.current;
    if (!runway) return;
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(0, runway.offsetHeight - window.innerHeight);
    const targetFraction = idx === 0 ? 0.08 : idx === 1 ? 0.52 : 0.92;
    window.scrollTo({
      top: runwayTop + scrollable * targetFraction,
      behavior: 'smooth',
    });
  };

  const handleOpenVolumeArchive = (faction: Faction | 'all') => {
    parlorAudio.playFoley('paper');
    onOpenArchive(faction);
  };

  return (
    <section
      id="dossiers"
      className="bg-[#060607] border-b border-[#F0ECE4]/12 overflow-x-clip scroll-mt-[80px] md:scroll-mt-[96px]"
    >
      <div className="max-w-[1440px] mx-auto border-x border-[#F0ECE4]/10">
        {/* Continuously Scrubbed In-Place 3D Casebook Stack */}
        <div ref={runwayRef} className="relative min-h-[260vh]">
          <div
            ref={stageRef}
            onPointerMove={(e) => {
              const el = stageRef.current;
              if (!el) return;
              const rect = el.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              el.style.setProperty('--spot-x', `${x.toFixed(1)}%`);
              el.style.setProperty('--spot-y', `${y.toFixed(1)}%`);
              el.style.setProperty('--spot-o', '0.16');
            }}
            onPointerLeave={() => {
              stageRef.current?.style.setProperty('--spot-o', '0.09');
            }}
            style={
              {
                '--spot-x': '50%',
                '--spot-y': '45%',
                '--spot-o': '0.09',
              } as React.CSSProperties
            }
            className="sticky top-[74px] sm:top-[88px] md:top-[96px] min-h-[calc(100vh-84px)] md:min-h-[calc(100vh-96px)] flex flex-col justify-start lg:justify-center px-5 sm:px-10 lg:px-14 py-4 sm:py-8 lg:py-10 pb-16 lg:pb-10 overflow-hidden"
          >
            {/* Atmospheric Noir Archive Background Photography Cross-Fading by Active Faction */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <img
                src={NOIR_ART_ASSETS.actMidnight}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-[0.22] scale-[1.03] grayscale"
              />
              {factionBriefs.map((brief, idx) => (
                <img
                  key={brief.id}
                  src={brief.plateSrc}
                  alt=""
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ease-out ${
                    activeBookIdx === idx
                      ? 'opacity-[0.38] scale-[1.02]'
                      : 'opacity-0 scale-[1.08]'
                  }`}
                />
              ))}
              {/* Sculpted Darkroom Scrim & Faction Candlelight Bloom */}
              <div className="absolute inset-0 bg-gradient-to-b from-[#060607]/90 via-[#060607]/58 to-[#060607]/94" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#060607]/88 via-transparent to-[#060607]/88" />
              <div
                className="absolute inset-0 transition-all duration-700"
                style={{
                  background: `radial-gradient(ellipse 58% 54% at 50% 48%, ${activeBrief.accentHex}34, rgba(212, 180, 124, 0.10) 48%, transparent 76%)`,
                }}
              />
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(560px circle at var(--spot-x) var(--spot-y), rgba(212, 180, 124, var(--spot-o)), rgba(166, 28, 38, 0.06) 45%, transparent 74%)',
              }}
            />

            {/* Header Row + Synchronized Faction Tabs Using Real Faction Names */}
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-5">
              <div>
                <h2 className="font-display text-[clamp(1.85rem,4.3vw,4rem)] font-medium leading-[0.98] tracking-[-0.03em] text-[#F0ECE4] [text-wrap:balance] drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
                  The Suspect <span className="italic text-[#D4B47C]">Dossiers</span>
                </h2>
              </div>

              <div className="flex items-center justify-between lg:justify-end gap-3 sm:gap-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {factionBriefs.map((brief, idx) => {
                    const isCurrent = activeBookIdx === idx;
                    return (
                      <button
                        key={brief.id}
                        type="button"
                        onClick={() => jumpToBook(idx)}
                        className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.16em] border transition-colors cursor-pointer whitespace-nowrap ${
                          isCurrent
                            ? 'border-[#D4B47C] bg-[#D4B47C] text-[#070708] font-semibold shadow-[0_6px_20px_rgba(212,180,124,0.28)]'
                            : 'border-[#F0ECE4]/20 bg-[#0B0B0E]/85 text-[#B8B2A8] hover:text-[#F0ECE4] hover:border-[#D4B47C]/50'
                        }`}
                      >
                        {brief.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Centered Continuous 3D Stacked Casebook Stage */}
            <div className="relative z-10 mt-5 sm:mt-8 lg:mt-10 flex flex-col items-center justify-center">
              <div className="relative w-full max-w-[340px] sm:max-w-[430px] h-[250px] sm:h-[360px] lg:h-[405px]">
                {factionBriefs.map((brief, idx) => (
                  <ScrubbedCasebookLayer
                    key={brief.id}
                    brief={brief}
                    idx={idx}
                    progress={smoothProgress}
                    isCurrent={activeBookIdx === idx}
                    onSelect={handleOpenVolumeArchive}
                  />
                ))}
              </div>

              {/* Clean Dual Action Bar (Open Active Volume + View All 39 Roles) & Scroll Progress */}
              <div className="mt-5 sm:mt-7 w-full max-w-[460px] space-y-3.5">
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    data-testid="dossiers-open-volume-btn"
                    onClick={() => handleOpenVolumeArchive(activeBrief.id)}
                    className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-[2px] border border-[#D4B47C]/65 bg-[#09090C]/85 hover:bg-[#D4B47C] text-[#F0ECE4] hover:text-[#070708] font-mono text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>
                      Open {activeBrief.title} ({activeBrief.count})
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    data-testid="dossiers-view-all-stage-btn"
                    onClick={() => handleOpenVolumeArchive('all')}
                    className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-[2px] bg-[#D4B47C] hover:bg-[#E4C994] text-[#070708] font-mono text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>View All {ROLE_LIST.length} Roles</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="pt-2.5 border-t border-[#F0ECE4]/14 space-y-2">
                  <div className="flex items-center justify-between font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.18em] text-[#B4AEA4]">
                    <span>Scroll Through All 3 Volumes</span>
                    <span className="text-[#D4B47C] tabular-nums">
                      0{activeBookIdx + 1} / 03
                    </span>
                  </div>
                  <div className="h-[2px] w-full bg-[#F0ECE4]/15 overflow-hidden">
                    <motion.div
                      style={{ scaleX: progressScaleX, transformOrigin: 'left' }}
                      className="h-full w-full bg-[#D4B47C] will-change-transform"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
