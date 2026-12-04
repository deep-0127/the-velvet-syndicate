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
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { getRoleDef, ROLE_LIST, type RoleId, type ScriptVibe } from '@velvet/engine';
import {
  buildSampleGazetteEditions,
  composeLandingPreviewScript,
  drawNextRandomRole,
  formatTierRoman,
  getFactionAccent,
  getFactionLabel,
  getRoleStillPlate,
  getScriptVibeMeta,
  NOIR_ART_ASSETS,
  SCRIPT_VIBE_META,
} from '@/lib/landingData';
import { parlorAudio } from '@/lib/parlorAudio';
import { NoirRazorEnvelopeStage } from './NoirRazorEnvelopeStage';
import { RoleIcon } from './RoleIcon';
import {
  PARLOR_PREVIEW_SEATS,
  VelvetParlorDiorama,
  type ParlorLightingMode,
} from './VelvetParlorDiorama';

function round2(n: number): number {
  const r = Number(n.toFixed(2));
  return Object.is(r, -0) ? 0 : r;
}

const MOMENTS = [
  {
    id: 'composer',
    roman: 'I',
    shortName: 'Cast',
    shortLabel: 'I · Cast',
    tag: 'MOMENT I · THE SCRIPT COMPOSER',
    title: 'Balanced Before the First Glass Is Poured',
    copy: 'Dial your headcount from 4 to 20 and choose a night’s mood. Spin or tap any brass seat medallion on the dealer’s wheel to inspect its dealt role dossier and covert Syndicate links.',
    accent: '#D4B47C',
  },
  {
    id: 'secret-deal',
    roman: 'II',
    shortName: 'Seal',
    shortLabel: 'II · Seal',
    tag: 'MOMENT II · THE SECRET DEAL',
    title: 'Grab and Lift to Peek. Let Go and It Snaps Shut.',
    copy: 'Weathered black linen and cracked blood wax. Drag the 3D flap upward to glimpse your role and one cynical truth. The instant you let go, it slams shut so the friend beside you sees nothing.',
    accent: '#C42430',
  },
  {
    id: 'velvet-table',
    roman: 'III',
    shortName: 'Table',
    shortLabel: 'III · Table',
    tag: 'MOMENT III · THE VELVET TABLE',
    title: 'A Candlelit Table Alive With Accusations',
    copy: 'Watch the grimoire shift between midnight conspiracies and dawn trials. Click any portrait medallion around the velvet baize to trace red accusation threads and inspect pinned manila case notes.',
    accent: '#5D8FC4',
  },
  {
    id: 'gazette',
    roman: 'IV',
    shortName: 'Press',
    shortLabel: 'IV · Press',
    tag: 'MOMENT IV · THE MIDNIGHT GAZETTE',
    title: 'Dawn Breaks in Fresh Ink and Crinkled Newsprint',
    copy: 'No awkward host recaps. Every night’s tangled protections, cleanups, and strikes print straight into a morning broadsheet that unfolds in your hands as dawn breaks.',
    accent: '#D4B47C',
  },
] as const;

type MomentDef = (typeof MOMENTS)[number];

const ROMAN_SEATS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
  'XVI',
  'XVII',
  'XVIII',
  'XIX',
  'XX',
] as const;

/**
 * Continuously scroll-scrubbed In-Place Moment Layer:
 * All 4 playable game moments occupy the exact same pinned stage slot.
 * Non-overlapping opacity envelopes fade cleanly all the way to 0 so zero
 * ghost artifacts or pointer collisions occur between moments.
 */
function ScrubbedMomentLayer({
  moment,
  idx,
  progress,
  isCurrent,
  children,
}: {
  moment: MomentDef;
  idx: number;
  progress: MotionValue<number>;
  isCurrent: boolean;
  children: React.ReactNode;
}) {
  const y = useTransform(
    progress,
    idx === 0
      ? [0, 0.17, 0.27, 1]
      : idx === 1
      ? [0, 0.19, 0.29, 0.43, 0.53, 1]
      : idx === 2
      ? [0, 0.45, 0.55, 0.67, 0.77, 1]
      : [0, 0.69, 0.79, 1],
    idx === 0
      ? [0, 0, -44, -60]
      : idx === 1
      ? [54, 54, 0, 0, -44, -60]
      : idx === 2
      ? [54, 54, 0, 0, -44, -60]
      : [54, 54, 0, 0]
  );

  const scale = useTransform(
    progress,
    idx === 0
      ? [0, 0.17, 0.27, 1]
      : idx === 1
      ? [0, 0.19, 0.29, 0.43, 0.53, 1]
      : idx === 2
      ? [0, 0.45, 0.55, 0.67, 0.77, 1]
      : [0, 0.69, 0.79, 1],
    idx === 0
      ? [1, 1, 0.94, 0.91]
      : idx === 1
      ? [0.94, 0.94, 1, 1, 0.94, 0.91]
      : idx === 2
      ? [0.94, 0.94, 1, 1, 0.94, 0.91]
      : [0.94, 0.94, 1, 1]
  );

  const opacity = useTransform(
    progress,
    idx === 0
      ? [0, 0.18, 0.25, 1]
      : idx === 1
      ? [0, 0.21, 0.29, 0.43, 0.51, 1]
      : idx === 2
      ? [0, 0.47, 0.55, 0.67, 0.75, 1]
      : [0, 0.71, 0.79, 1],
    idx === 0
      ? [1, 1, 0, 0]
      : idx === 1
      ? [0, 0, 1, 1, 0, 0]
      : idx === 2
      ? [0, 0, 1, 1, 0, 0]
      : [0, 0, 1, 1]
  );

  // Subtle counter-velocity drift on background architectural Roman numeral
  const romanY = useTransform(
    progress,
    idx === 0
      ? [0, 0.26]
      : idx === 1
      ? [0.22, 0.52]
      : idx === 2
      ? [0.48, 0.76]
      : [0.72, 1],
    [28, -28]
  );

  return (
    <motion.div
      id={`moment-${moment.id}`}
      data-moment-id={moment.id}
      style={{
        y,
        scale,
        opacity,
        zIndex: isCurrent ? 20 : 10 - idx,
        pointerEvents: isCurrent ? 'auto' : 'none',
      }}
      aria-hidden={!isCurrent}
      className="absolute inset-0 flex flex-col gap-1.5 sm:gap-3 lg:grid lg:grid-cols-12 lg:gap-10 items-stretch will-change-transform"
    >
      {/* Left Narrative Column (Compact Header Strip on Mobile & Tablet, Full Editorial Column on Desktop) */}
      <div className="shrink-0 lg:col-span-4 relative flex flex-col justify-center overflow-hidden">
        <motion.span
          aria-hidden="true"
          style={{ y: romanY }}
          className="hidden lg:block pointer-events-none select-none absolute -left-3 top-1/2 -translate-y-1/2 font-display text-[13rem] leading-none text-[#D4B47C]/[0.055] will-change-transform"
        >
          {moment.roman}
        </motion.span>

        <div className="relative z-10 space-y-0.5 sm:space-y-1.5 lg:space-y-4">
          <div className="flex items-center gap-2">
            <span
              className="w-1.5 h-1.5 sm:w-2 sm:h-2 rotate-45 shrink-0"
              style={{ backgroundColor: moment.accent }}
            />
            <span className="font-mono text-[8px] sm:text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.22em] text-[#D4B47C]">
              {moment.tag}
            </span>
          </div>

          <h3 className="font-display text-[1.05rem] sm:text-xl md:text-2xl lg:text-[2.45rem] leading-[1.08] tracking-[-0.02em] text-[#F0ECE4] [text-wrap:balance]">
            {moment.title}
          </h3>

          <p className="hidden lg:block text-[14.5px] leading-[1.68] text-[#ABA59C] max-w-[42ch]">
            {moment.copy}
          </p>
        </div>
      </div>

      {/* Right Interactive Artifact Stage (Zero Internal Scroll) */}
      <div className="flex-1 min-h-0 lg:col-span-8 flex flex-col border border-[#F0ECE4]/14 bg-[#09090B] shadow-[0_24px_64px_rgba(0,0,0,0.78)] overflow-hidden">
        {children}
      </div>
    </motion.div>
  );
}

export function ArtifactsSection() {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });

  // Crisp damped spring turns wheel notches into velvety smooth 4-moment parallax
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 210,
    damping: 30,
    mass: 0.18,
    restDelta: 0.0005,
  });

  const [activeMomentIdx, setActiveMomentIdx] = useState(0);

  // Moment I: Live Script Composer & Interactive Brass Dealer's Wheel state
  const [guestCount, setGuestCount] = useState(10);
  const [vibe, setVibe] = useState<ScriptVibe>('classic_noir');
  const [seed, setSeed] = useState(1408);
  const [inspectedSeatIdx, setInspectedSeatIdx] = useState(0);

  const previewScript = useMemo(
    () => composeLandingPreviewScript(guestCount, vibe, seed),
    [guestCount, vibe, seed]
  );
  const activeVibeMeta = useMemo(() => getScriptVibeMeta(vibe), [vibe]);

  const totalDealt = previewScript.script.roles.length;
  const activeInspectedSeatIdx = Math.min(
    inspectedSeatIdx,
    Math.max(0, totalDealt - 1)
  );
  const inspectedRoleId: RoleId =
    previewScript.script.roles[activeInspectedSeatIdx] ??
    previewScript.script.roles[0] ??
    'godfather';
  const inspectedRoleDef = getRoleDef(inspectedRoleId);
  const inspectedFactionAccent = getFactionAccent(inspectedRoleDef.faction);

  const syndicateSeatIndices = useMemo(
    () =>
      previewScript.script.roles.reduce<number[]>((acc, rId, idx) => {
        if (getRoleDef(rId).faction === 'syndicate') acc.push(idx);
        return acc;
      }, []),
    [previewScript.script.roles]
  );

  // Moment II: Custom-Sculpted SVG & 3D Noir Envelope with Interactive Stiletto Razor Slice
  const [envelopeRole, setEnvelopeRole] = useState(() => getRoleDef('poisoner'));
  const [peeking, setPeeking] = useState(false);

  // Moment III: 2.5D Candlelit Tabletop Grimoire state
  const [lightingMode, setLightingMode] = useState<ParlorLightingMode>('nightfall');
  const [selectedSeat, setSelectedSeat] = useState(2);

  // Moment IV: Crinkled Scroll-Unfolding Midnight Gazette state (driven by smoothProgress)
  const gazetteEditions = useMemo(() => buildSampleGazetteEditions(ROLE_LIST), []);
  const [editionIdx, setEditionIdx] = useState(0);
  const [scrollUnfolded, setScrollUnfolded] = useState(false);
  const [manualFoldOverride, setManualFoldOverride] = useState<boolean | null>(null);

  // Realistic two-sided 3D broadsheet unfolding physics (folded up at 148deg -> swings smoothly open to 0deg)
  const lowerLeafRotateX = useTransform(smoothProgress, [0.76, 0.93], [148, 0]);
  const upperSheetRotateX = useTransform(smoothProgress, [0.76, 0.93], [4.5, 0]);
  const foldShadowOpacity = useTransform(
    smoothProgress,
    [0.76, 0.85, 0.93],
    [0.72, 0.42, 0.04]
  );
  const paperSettleRotate = useTransform(smoothProgress, [0.76, 0.93], [-1.35, 0]);
  const paperSettleScale = useTransform(smoothProgress, [0.76, 0.93], [0.96, 1]);

  const scrubScaleX = useTransform(smoothProgress, [0, 1], [0.08, 1]);
  const headlineGlowOpacity = useTransform(smoothProgress, [0, 0.55], [0, 1]);

  const syncProgressState = (latest: number) => {
    const nextIdx =
      latest < 0.25 ? 0 : latest < 0.5 ? 1 : latest < 0.74 ? 2 : 3;
    setActiveMomentIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    const nextUnfolded = latest > 0.87;
    setScrollUnfolded((prev) => (prev === nextUnfolded ? prev : nextUnfolded));
  };

  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    syncProgressState(latest);
    window.dispatchEvent(new Event('tvs-dock-change'));
  });

  useEffect(() => {
    const syncInitial = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));
      syncProgressState(raw);
    };
    syncInitial();
    window.addEventListener('scroll', syncInitial, { passive: true });
    window.addEventListener('resize', syncInitial, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncInitial);
      window.removeEventListener('resize', syncInitial);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(new Event('tvs-dock-change'));
  }, [activeMomentIdx, peeking]);

  const isUnfolded = manualFoldOverride !== null ? manualFoldOverride : scrollUnfolded;

  const activeEdition = gazetteEditions[editionIdx] ?? gazetteEditions[0]!;

  // Unique dealt roles with their first seat index so clicking any role chip jumps the Brass Dealer's Wheel to that seat
  const uniqueRoleEntries = useMemo(() => {
    const map = new Map<
      RoleId,
      { roleId: RoleId; count: number; firstSeatIdx: number }
    >();
    previewScript.script.roles.forEach((rId, idx) => {
      const existing = map.get(rId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(rId, { roleId: rId, count: 1, firstSeatIdx: idx });
      }
    });
    return Array.from(map.values());
  }, [previewScript.script.roles]);

  const leadFirstChar = activeEdition.leadParagraph.charAt(0);
  const leadRest = activeEdition.leadParagraph.slice(1);

  const jumpToMoment = (idx: number) => {
    parlorAudio.playFoley('brass');
    const runway = runwayRef.current;
    if (!runway) return;
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(0, runway.offsetHeight - window.innerHeight);
    const stops = [0.06, 0.36, 0.61, 0.94];
    window.scrollTo({
      top: runwayTop + scrollable * (stops[idx] ?? 0.06),
      behavior: 'smooth',
    });
  };

  const stepInspectedSeat = (delta: number) => {
    parlorAudio.playFoley('brass');
    setInspectedSeatIdx(
      (prev) => (prev + delta + totalDealt) % Math.max(1, totalDealt)
    );
  };

  return (
    <section
      id="artifacts"
      className="bg-[#070708] border-b border-[#F0ECE4]/12 overflow-x-clip scroll-mt-[80px] md:scroll-mt-[96px]"
    >
      <div className="max-w-[1440px] mx-auto border-x border-[#F0ECE4]/10">
        {/* Continuously Scroll-Scrubbed In-Place 4-Moment Sticky Runway */}
        <div ref={runwayRef} className="relative min-h-[380vh]">
          <div className="sticky top-[78px] sm:top-[88px] md:top-[96px] h-[calc(100dvh-78px)] sm:h-[calc(100dvh-88px)] lg:h-auto lg:min-h-[calc(100vh-96px)] flex flex-col justify-between lg:justify-center overflow-hidden pb-2 sm:pb-3.5 lg:pb-10">
            {/* Header Row + Synchronized Moment Tabs (Compact I-IV on Mobile/Tablet, Roman + Name on Desktop) */}
            <div className="shrink-0 px-3 sm:px-8 lg:px-14 py-1.5 sm:py-3 lg:py-4 border-b border-[#F0ECE4]/12 flex items-center justify-between gap-2.5 sm:gap-4">
              <div className="min-w-0 flex-1 max-w-[680px]">
                <h2 className="relative font-display text-[clamp(1.08rem,3.3vw,3.15rem)] font-medium leading-[1.06] tracking-[-0.02em] [text-wrap:balance]">
                  <span className="text-[#F5F0E6]">
                    Four Moments That Hold the Room Breathless
                  </span>
                  <motion.span
                    aria-hidden="true"
                    style={{ opacity: headlineGlowOpacity }}
                    className="pointer-events-none absolute inset-0 select-none bg-gradient-to-r from-[#F2D28E] via-[#E0525E] to-[#D4B47C] bg-clip-text text-transparent"
                  >
                    Four Moments That Hold the Room Breathless
                  </motion.span>
                </h2>
              </div>

              <div
                data-testid="mobile-moment-rail"
                className="shrink-0 flex items-center justify-end gap-1 sm:gap-1.5"
              >
                {MOMENTS.map((m, idx) => {
                  const isCurrent = activeMomentIdx === idx;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => jumpToMoment(idx)}
                      aria-label={`Moment ${m.roman}: ${m.shortName}`}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`px-2 sm:px-2.5 lg:px-3 py-1 sm:py-1.5 font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.08em] lg:tracking-[0.16em] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isCurrent
                          ? 'border-[#D4B47C] bg-[#D4B47C] text-[#070708] font-semibold'
                          : 'border-[#F0ECE4]/16 bg-[#0B0B0E] text-[#98938B] hover:text-[#F0ECE4]'
                      }`}
                    >
                      <span className="lg:hidden">{m.roman}</span>
                      <span className="hidden lg:inline">
                        {m.roman} · {m.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* In-Place Stacked 4-Moment Stage (Full 100% Width on Mobile, Tablet & Desktop) */}
            <div className="flex-1 min-h-0 flex flex-col lg:block px-3 sm:px-8 lg:px-14 py-1.5 sm:py-3 lg:py-4 bg-[radial-gradient(ellipse_75%_55%_at_55%_45%,rgba(212,180,124,0.06),transparent_72%)]">
              <div className="flex-1 min-h-0 flex flex-col lg:block">
                <div className="relative flex-1 min-w-0 h-full lg:h-[560px]">
                {/* MOMENT I · THE SCRIPT COMPOSER (Interactive 24k Brass Dealer's Wheel & High-Contrast Manila Role Dossier) */}
                <ScrubbedMomentLayer
                  moment={MOMENTS[0]}
                  idx={0}
                  progress={smoothProgress}
                  isCurrent={activeMomentIdx === 0}
                >
                  <div className="relative flex-1 min-h-0 flex flex-col justify-start sm:justify-between gap-1.5 sm:gap-0 p-2 sm:p-4 lg:p-5 bg-[#0B090C] overflow-y-auto sm:overflow-hidden overscroll-contain">
                    {/* Ambient Oxblood & Brass Table Surface Wash */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_26%_58%,rgba(166,28,38,0.22),rgba(212,180,124,0.08)_46%,rgba(8,7,10,0.96)_86%)]"
                    />

                    {/* Top Controls Deck: Story Title, Shuffle Cast, Guest Dial & Vibe Selector */}
                    <div className="relative z-10 shrink-0 border-b border-[#F0ECE4]/14 pb-1.5 sm:pb-2.5 space-y-1 sm:space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-[8px] sm:text-[9.5px] uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[#D4B47C]">
                            <span className="hidden sm:inline">Dealer’s Wheel</span>
                            <span aria-hidden="true" className="hidden sm:inline">
                              ·
                            </span>
                            <span className="text-[#8AB4E1] tabular-nums">
                              Town {previewScript.counts.town}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#E06C73] tabular-nums">
                              Synd {previewScript.counts.syndicate}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#F2D28E] tabular-nums">
                              Neut {previewScript.counts.neutral}
                            </span>
                          </div>
                          <p className="font-display text-[11.5px] sm:text-lg lg:text-xl leading-tight text-[#F5EFE4]">
                            {previewScript.storyTitle}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            parlorAudio.playFoley('brass');
                            setSeed((s) => s + 173);
                          }}
                          className="shrink-0 inline-flex items-center gap-1 px-2 sm:px-3 py-1 border border-[#D4B47C]/60 bg-[#151114] hover:bg-[#D4B47C] text-[#F2D28E] hover:text-[#070708] font-mono text-[8px] sm:text-[9.5px] uppercase tracking-[0.13em] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RefreshCw className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
                          <span>Shuffle Cast</span>
                        </button>
                      </div>

                      {/* Guest Stepper + Slider & Mood Tabs */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2.5 items-center">
                        <div className="sm:col-span-5 flex items-center gap-2 bg-[#080709]/90 border border-[#F0ECE4]/14 px-2 py-0.5 sm:py-1">
                          <button
                            type="button"
                            onClick={() => {
                              parlorAudio.playFoley('brass');
                              setGuestCount((c) => Math.max(4, c - 1));
                            }}
                            aria-label="Decrease player count"
                            className="w-5 h-5 flex items-center justify-center border border-[#D4B47C]/40 text-[#D4B47C] hover:bg-[#D4B47C] hover:text-[#070708] cursor-pointer shrink-0"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between font-mono text-[7.5px] sm:text-[8.5px] uppercase tracking-[0.12em]">
                              <label htmlFor="composer-guest-slider" className="text-[#ABA59C]">
                                Guests
                              </label>
                              <span className="text-[#F5EFE4] font-bold tabular-nums">
                                {guestCount} Seated
                              </span>
                            </div>
                            <input
                              id="composer-guest-slider"
                              type="range"
                              min={4}
                              max={20}
                              value={guestCount}
                              suppressHydrationWarning
                              onChange={(e) => {
                                parlorAudio.playFoley('brass');
                                setGuestCount(Number(e.target.value));
                              }}
                              className="w-full h-1.5 accent-[#D4B47C] cursor-pointer block"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              parlorAudio.playFoley('brass');
                              setGuestCount((c) => Math.min(20, c + 1));
                            }}
                            aria-label="Increase player count"
                            className="w-5 h-5 flex items-center justify-center border border-[#D4B47C]/40 text-[#D4B47C] hover:bg-[#D4B47C] hover:text-[#070708] cursor-pointer shrink-0"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>

                        <div className="sm:col-span-7 flex flex-nowrap overflow-x-auto sm:overflow-visible sm:flex-wrap gap-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                          {SCRIPT_VIBE_META.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                parlorAudio.playFoley('brass');
                                setVibe(item.id);
                              }}
                              aria-pressed={vibe === item.id}
                              className={`shrink-0 px-2 py-1 font-mono text-[7.5px] sm:text-[8.5px] uppercase tracking-[0.06em] sm:tracking-[0.1em] border transition-colors cursor-pointer text-center leading-tight whitespace-nowrap ${
                                vibe === item.id
                                  ? 'border-[#D4B47C] bg-[#D4B47C] text-[#070708] font-bold'
                                  : 'border-[#F0ECE4]/16 bg-[#080709] text-[#A8A39B] hover:text-[#F0ECE4]'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Mode Dossier Strip: Player-Friendly Feel, Target Neutral Ratio & Live Engine Intensity */}
                      <div
                        data-testid="moment-one-mode-dossier"
                        className="bg-[#08070A]/92 border border-[#D4B47C]/28 px-2 sm:px-2.5 py-1 sm:py-1.5 space-y-0.5 sm:space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[7.5px] sm:text-[8.5px] uppercase tracking-[0.1em] sm:tracking-[0.12em]">
                            <span className="text-[#F2D28E] font-semibold tabular-nums">
                              Neutral {activeVibeMeta.neutralRatioPct}%
                            </span>
                            <span aria-hidden="true" className="text-[#D4B47C]/50">
                              ·
                            </span>
                            <span className="text-[#C9C1B4]">
                              {activeVibeMeta.bestFor}
                            </span>
                          </div>

                          <div className="hidden sm:flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-[#B8B1A5] tabular-nums">
                            <span>
                              Info{' '}
                              <strong className="text-[#8AB4E1] font-semibold">
                                {previewScript.script.statChips.infoDensity}
                              </strong>
                            </span>
                            <span>
                              Lethality{' '}
                              <strong className="text-[#E06C73] font-semibold">
                                {previewScript.script.statChips.lethality}
                              </strong>
                            </span>
                            <span>
                              Misinfo{' '}
                              <strong className="text-[#D4B47C] font-semibold">
                                {previewScript.script.statChips.misinfo}
                              </strong>
                            </span>
                            <span>
                              Chaos{' '}
                              <strong className="text-[#F2D28E] font-semibold">
                                {previewScript.script.statChips.chaos}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <p className="text-[9.5px] sm:text-[11px] leading-[1.3] sm:leading-[1.35] text-[#DDD5C7]">
                          {activeVibeMeta.shortDesc}
                        </p>
                      </div>
                    </div>

                    {/* Center Split Stage: Stacks vertically on Mobile (<640px) so neither wheel nor dossier is squished, side-by-side 6/6 on Tablet & Desktop (sm+) */}
                    <div className="relative z-10 shrink-0 sm:shrink sm:flex-1 sm:min-h-0 flex flex-col sm:grid sm:grid-cols-12 gap-1.5 sm:gap-3.5 items-stretch sm:pt-2 sm:overflow-hidden">
                      {/* TOP (Mobile) / LEFT (Tablet & Desktop): Tactile 24k Brass Dealer's Wheel + Dealt Role Chips */}
                      <div className="shrink-0 sm:shrink sm:min-h-0 sm:col-span-6 relative flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-2 sm:gap-1 rounded-[2px] border border-[#D4B47C]/35 caseboard-velvet-surface px-2.5 py-1.5 sm:p-2.5 shadow-[inset_0_0_28px_rgba(0,0,0,0.85)] overflow-hidden">
                        <div className="hidden sm:flex w-full items-center justify-between font-mono text-[8px] uppercase tracking-[0.16em] text-[#D4B47C]/85 mb-0.5">
                          <span>Tap Any Seat Medallion</span>
                          <span className="tabular-nums">
                            SEAT 0{activeInspectedSeatIdx + 1} / {guestCount}
                          </span>
                        </div>

                        <svg
                          viewBox="0 0 280 280"
                          className="w-[96px] h-[96px] sm:w-full sm:h-auto sm:max-w-[196px] lg:max-w-[218px] aspect-square shrink-0 overflow-visible drop-shadow-[0_12px_20px_rgba(0,0,0,0.88)]"
                          role="img"
                          aria-label={`Interactive brass dealer wheel for ${guestCount} guests`}
                        >
                          <defs>
                            <radialGradient id="dealerBaizeGrad" cx="50%" cy="50%" r="50%">
                              <stop offset="0%" stopColor="#4f131c" />
                              <stop offset="62%" stopColor="#22080d" />
                              <stop offset="100%" stopColor="#0d0507" />
                            </radialGradient>
                          </defs>

                          {/* Outer Engraved Brass Ring & Velvet Baize Platter */}
                          <circle
                            cx="140"
                            cy="140"
                            r="128"
                            fill="url(#dealerBaizeGrad)"
                            stroke="#D4B47C"
                            strokeOpacity="0.72"
                            strokeWidth="2.2"
                          />
                          <circle
                            cx="140"
                            cy="140"
                            r="121"
                            fill="none"
                            stroke="#D4B47C"
                            strokeOpacity="0.34"
                            strokeWidth="0.9"
                          />
                          <circle
                            cx="140"
                            cy="140"
                            r="96"
                            fill="none"
                            stroke="#D4B47C"
                            strokeOpacity="0.45"
                            strokeWidth="1.1"
                            strokeDasharray="3 4"
                          />

                          {/* 48 Astrolabe Brass Degree Ticks (Rounded to 2 decimals for 100% SSR hydration parity) */}
                          {Array.from({ length: 48 }).map((_, t) => {
                            const ta = (t / 48) * Math.PI * 2;
                            const isMajor = t % 6 === 0;
                            const rIn = isMajor ? 114 : 117.5;
                            const rOut = 121;
                            return (
                              <line
                                key={`wheel-tick-${t}`}
                                x1={round2(140 + Math.cos(ta) * rIn)}
                                y1={round2(140 + Math.sin(ta) * rIn)}
                                x2={round2(140 + Math.cos(ta) * rOut)}
                                y2={round2(140 + Math.sin(ta) * rOut)}
                                stroke="#D4B47C"
                                strokeOpacity={isMajor ? 0.8 : 0.32}
                                strokeWidth={isMajor ? 1.5 : 0.8}
                              />
                            );
                          })}

                          {/* Internal Crimson Syndicate Conspiracy Chords connecting Syndicate seats */}
                          {syndicateSeatIndices.map((sIdx, i) => {
                            const nextSIdx =
                              syndicateSeatIndices[(i + 1) % syndicateSeatIndices.length];
                            if (nextSIdx === undefined || nextSIdx === sIdx) return null;
                            const a1 = (sIdx / totalDealt) * Math.PI * 2 - Math.PI / 2;
                            const a2 = (nextSIdx / totalDealt) * Math.PI * 2 - Math.PI / 2;
                            const x1 = round2(140 + Math.cos(a1) * 96);
                            const y1 = round2(140 + Math.sin(a1) * 96);
                            const x2 = round2(140 + Math.cos(a2) * 96);
                            const y2 = round2(140 + Math.sin(a2) * 96);
                            return (
                              <line
                                key={`synd-chord-${sIdx}-${nextSIdx}`}
                                x1={x1}
                                y1={y1}
                                x2={x2}
                                y2={y2}
                                stroke="#E03E4B"
                                strokeOpacity="0.62"
                                strokeWidth="1.5"
                                strokeDasharray="4 3"
                              />
                            );
                          })}

                          {/* Rotating Brass Dealer Pointer Arm aimed at activeInspectedSeatIdx */}
                          {(() => {
                            const activeAngleDeg = round2(
                              (activeInspectedSeatIdx / Math.max(1, totalDealt)) * 360
                            );
                            return (
                              <g
                                transform={`translate(140, 140) rotate(${activeAngleDeg})`}
                                className="transition-transform duration-300 ease-out"
                              >
                                <line
                                  x1="0"
                                  y1="10"
                                  x2="0"
                                  y2="-78"
                                  stroke="#F2D28E"
                                  strokeWidth="2.2"
                                />
                                <polygon
                                  points="0,-84 -4.5,-70 4.5,-70"
                                  fill="#F2D28E"
                                  stroke="#090708"
                                  strokeWidth="0.7"
                                />
                              </g>
                            );
                          })()}

                          {/* Central Brass Turntable Hub */}
                          <circle
                            cx="140"
                            cy="140"
                            r="44"
                            fill="#0D0A0E"
                            stroke="#D4B47C"
                            strokeWidth="2"
                          />
                          <circle
                            cx="140"
                            cy="140"
                            r="38"
                            fill="none"
                            stroke="#D4B47C"
                            strokeOpacity="0.4"
                            strokeWidth="0.8"
                          />
                          <text
                            x="140"
                            y="131"
                            textAnchor="middle"
                            fill="#D4B47C"
                            fontSize="8"
                            fontFamily="monospace"
                            letterSpacing="1.6"
                          >
                            SEAT {ROMAN_SEATS[activeInspectedSeatIdx] ?? activeInspectedSeatIdx + 1}
                          </text>
                          <text
                            x="140"
                            y="149"
                            textAnchor="middle"
                            fill="#F5EFE4"
                            fontSize="13.5"
                            fontFamily="Georgia, serif"
                            fontWeight="bold"
                          >
                            {guestCount} CAST
                          </text>
                          <text
                            x="140"
                            y="162"
                            textAnchor="middle"
                            fill={inspectedFactionAccent}
                            fontSize="7.5"
                            fontFamily="monospace"
                            fontWeight="bold"
                            letterSpacing="1.2"
                          >
                            {inspectedRoleDef.faction.toUpperCase()}
                          </text>

                          {/* Clickable Radial Seat Medallions around the 96px orbit */}
                          {previewScript.script.roles.map((roleId, i) => {
                            const angle = (i / totalDealt) * Math.PI * 2 - Math.PI / 2;
                            const x = round2(140 + Math.cos(angle) * 96);
                            const y = round2(140 + Math.sin(angle) * 96);
                            const def = getRoleDef(roleId);
                            const color = getFactionAccent(def.faction);
                            const isSelected = i === activeInspectedSeatIdx;
                            const nodeR =
                              guestCount > 15 ? 9.5 : guestCount > 11 ? 11.5 : 13.5;

                            return (
                              <g
                                key={`${roleId}-${i}`}
                                onClick={() => {
                                  parlorAudio.playFoley('brass');
                                  setInspectedSeatIdx(i);
                                }}
                                className="cursor-pointer"
                                role="button"
                                tabIndex={0}
                                aria-label={`Inspect Seat ${i + 1}: ${def.name} (${def.faction})`}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    parlorAudio.playFoley('brass');
                                    setInspectedSeatIdx(i);
                                  }
                                }}
                              >
                                {isSelected && (
                                  <circle
                                    cx={x}
                                    cy={y}
                                    r={nodeR + 4.5}
                                    fill="none"
                                    stroke="#F2D28E"
                                    strokeWidth="1.8"
                                  />
                                )}
                                <circle
                                  cx={x}
                                  cy={y}
                                  r={nodeR}
                                  fill={isSelected ? color : '#120E13'}
                                  stroke={isSelected ? '#FFF4D8' : color}
                                  strokeWidth={isSelected ? 2.4 : 2}
                                />
                                <text
                                  x={x}
                                  y={round2(y + 3)}
                                  textAnchor="middle"
                                  fill={isSelected ? '#FFF9ED' : '#E8E2D8'}
                                  fontSize={guestCount > 14 ? '7' : '8'}
                                  fontFamily="monospace"
                                  fontWeight="bold"
                                >
                                  {i + 1}
                                </text>
                              </g>
                            );
                          })}
                        </svg>

                        {/* Dealt Role Roster Chips (On mobile sits beside the wheel; on tablet/desktop sits below the wheel) */}
                        <div className="flex-1 sm:flex-initial min-w-0 flex flex-col sm:items-center justify-center sm:mt-1 sm:pt-1.5 sm:border-t border-[#D4B47C]/25 w-full">
                          <span className="sm:hidden font-mono text-[7.5px] uppercase tracking-[0.14em] text-[#D4B47C] mb-1">
                            Tap Role or Seat Medallion:
                          </span>
                          <div className="flex flex-wrap items-center sm:justify-center gap-1">
                            {uniqueRoleEntries.slice(0, 6).map((entry) => {
                              const rDef = getRoleDef(entry.roleId);
                              const isFocused = rDef.id === inspectedRoleDef.id;
                              return (
                                <button
                                  key={entry.roleId}
                                  type="button"
                                  onClick={() => {
                                    parlorAudio.playFoley('brass');
                                    setInspectedSeatIdx(entry.firstSeatIdx);
                                  }}
                                  className={`px-1.5 py-0.5 font-mono text-[7.5px] sm:text-[8px] uppercase tracking-[0.06em] border transition-colors cursor-pointer whitespace-nowrap ${
                                    isFocused
                                      ? 'bg-[#D4B47C] text-[#070708] border-[#F2D28E] font-bold'
                                      : 'bg-[#090709]/85 text-[#D8D1C5] border-[#F0ECE4]/18 hover:border-[#D4B47C]'
                                  }`}
                                >
                                  {rDef.name} ×{entry.count}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* BOTTOM (Mobile) / RIGHT (Tablet & Desktop): High-Contrast Aged Manila & Foil Inspected Role Dossier Card */}
                      <div className="shrink-0 sm:col-span-6 flex flex-col">
                        <div className="noir-manila-slip relative flex-1 flex flex-col justify-between text-[#181411] border border-[#9E8D70] p-2 sm:p-3.5 lg:p-4 shadow-[0_16px_36px_rgba(0,0,0,0.88)] overflow-hidden">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_26px_rgba(62,42,20,0.34)]"
                          />

                          <div className="relative z-10">
                            {/* Dossier Header + Faction Rubber Stamp */}
                            <div className="flex items-start justify-between gap-2 border-b sm:border-b-2 border-[#181411]/75 pb-1 sm:pb-1.5">
                              <div className="min-w-0 flex-1">
                                <p className="font-mono text-[7px] sm:text-[8.5px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#5A4E3E]">
                                  SEAT 0{activeInspectedSeatIdx + 1} · TIER{' '}
                                  {formatTierRoman(inspectedRoleDef.tier)}
                                </p>
                                <h4 className="font-display text-[15px] sm:text-2xl font-bold leading-tight text-[#14110E] mt-0.5 break-words">
                                  {inspectedRoleDef.name}
                                </h4>
                              </div>

                              <span
                                className={`shrink-0 mt-0.5 px-1.5 py-0.5 border sm:border-2 font-mono text-[6.5px] sm:text-[8px] font-bold uppercase tracking-[0.11em] sm:tracking-[0.12em] -rotate-2 ${
                                  inspectedRoleDef.faction === 'syndicate'
                                    ? 'border-[#8F1922] text-[#8F1922] bg-[#8F1922]/10'
                                    : inspectedRoleDef.faction === 'town'
                                    ? 'border-[#24456B] text-[#24456B] bg-[#24456B]/10'
                                    : 'border-[#6E4918] text-[#6E4918] bg-[#6E4918]/10'
                                }`}
                              >
                                {getFactionLabel(inspectedRoleDef.faction)}
                              </span>
                            </div>

                            {/* Noir Role Portrait Plate + Tagline & Ability */}
                            <div className="mt-1.5 sm:mt-2.5 grid grid-cols-12 gap-2 sm:gap-2.5 items-stretch">
                              <div className="col-span-3 sm:col-span-5 relative h-[56px] sm:h-auto sm:min-h-[104px] border border-[#181411]/75 bg-[#181411] p-[1.5px] sm:p-[2px] overflow-hidden">
                                <img
                                  src={getRoleStillPlate(inspectedRoleDef)}
                                  alt={`${inspectedRoleDef.name} dossier portrait`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-top contrast-125 sepia-[0.22]"
                                />
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 newsprint-halftone opacity-35"
                                />
                                <span
                                  className="absolute top-0.5 left-0.5 sm:top-1 sm:left-1 w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center text-[#F5EFE4] shadow-md"
                                  style={{ backgroundColor: inspectedFactionAccent }}
                                >
                                  <RoleIcon
                                    emblem={inspectedRoleDef.emblem}
                                    className="w-2.5 h-2.5 sm:w-3 sm:h-3"
                                  />
                                </span>
                              </div>

                              <div className="col-span-9 sm:col-span-7 flex flex-col justify-between">
                                <div>
                                  <p className="font-serif italic font-semibold text-[9.5px] sm:text-xs leading-snug text-[#7F1820]">
                                    “{inspectedRoleDef.tagline}”
                                  </p>
                                  <p className="mt-0.5 sm:mt-1.5 font-serif text-[8.8px] sm:text-[11px] leading-[1.28] sm:leading-[1.36] text-[#221D17]">
                                    {inspectedRoleDef.ability}
                                  </p>
                                </div>

                                <div className="hidden sm:block mt-2 pt-1 border-t border-[#181411]/25 font-mono text-[7.5px] uppercase tracking-[0.11em] text-[#554A3C] leading-snug">
                                  Bluff: {inspectedRoleDef.howToBluff}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Bottom Manila Dossier Stepper Bar */}
                          <div className="relative z-10 mt-1.5 sm:mt-2 pt-1 sm:pt-1.5 border-t border-[#181411]/35 flex items-center justify-between font-mono text-[7.5px] sm:text-[8.5px] uppercase tracking-[0.14em] text-[#3B332A]">
                            <button
                              type="button"
                              onClick={() => stepInspectedSeat(-1)}
                              className="inline-flex items-center gap-0.5 py-0.5 font-bold hover:text-[#8F1922] cursor-pointer"
                            >
                              <ChevronLeft className="w-3 h-3" />
                              <span>Prev Seat</span>
                            </button>
                            <span className="tabular-nums font-semibold">
                              Seat 0{activeInspectedSeatIdx + 1} of {guestCount}
                            </span>
                            <button
                              type="button"
                              onClick={() => stepInspectedSeat(1)}
                              className="inline-flex items-center gap-0.5 py-0.5 font-bold hover:text-[#8F1922] cursor-pointer"
                            >
                              <span>Next Seat</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </ScrubbedMomentLayer>

                {/* MOMENT II · THE SECRET DEAL (Custom-Sculpted Multi-Plane SVG & 3D Noir Envelope with Interactive Stiletto Letter-Opener Drag-to-Slice) */}
                <ScrubbedMomentLayer
                  moment={MOMENTS[1]}
                  idx={1}
                  progress={smoothProgress}
                  isCurrent={activeMomentIdx === 1}
                >
                  <NoirRazorEnvelopeStage
                    role={envelopeRole}
                    isActiveMoment={activeMomentIdx === 1}
                    onSwapRole={() =>
                      setEnvelopeRole((prev) =>
                        drawNextRandomRole(ROLE_LIST, prev.id)
                      )
                    }
                    onOpenStateChange={setPeeking}
                  />
                </ScrubbedMomentLayer>

                {/* MOMENT III · THE VELVET TABLE (Tactile 2.5D Tabletop Grimoire & Pinned Manila Evidence Dossier) */}
                <ScrubbedMomentLayer
                  moment={MOMENTS[2]}
                  idx={2}
                  progress={smoothProgress}
                  isCurrent={activeMomentIdx === 2}
                >
                  <div className="flex-1 min-h-0 flex flex-col justify-between bg-[#080709] overflow-hidden">
                    <div className="shrink-0 px-2.5 sm:px-5 py-1.5 sm:py-2.5 border-b border-[#F0ECE4]/12 flex items-center justify-between gap-2 bg-[#0B0A0D]">
                      <div className="min-w-0">
                        <p className="font-mono text-[8px] sm:text-[9.5px] uppercase tracking-[0.13em] sm:tracking-[0.16em] text-[#D4B47C]">
                          <span className="sm:hidden">The Velvet Table · 2.5D Grimoire</span>
                          <span className="hidden sm:inline">The Velvet Table · 2.5D Grimoire &amp; Case Slip</span>
                        </p>
                        <p className="hidden sm:block text-[10.5px] text-[#ABA59C]">
                          Click any portrait medallion to trace accusation threads & inspect seat alibis
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center gap-1 bg-[#070708] p-0.5 border border-[#F0ECE4]/16">
                        <button
                          type="button"
                          onClick={() => {
                            parlorAudio.playFoley('gavel');
                            setLightingMode('nightfall');
                          }}
                          className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 font-mono text-[8px] sm:text-[9.5px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                            lightingMode === 'nightfall'
                              ? 'bg-[#A61C26] text-[#F0ECE4] font-semibold'
                              : 'text-[#98938B] hover:text-[#F0ECE4]'
                          }`}
                        >
                          <Moon className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
                          <span>Nightfall</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            parlorAudio.playFoley('gavel');
                            setLightingMode('day_trial');
                          }}
                          className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 font-mono text-[8px] sm:text-[9.5px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                            lightingMode === 'day_trial'
                              ? 'bg-[#D4B47C] text-[#070708] font-semibold'
                              : 'text-[#98938B] hover:text-[#F0ECE4]'
                          }`}
                        >
                          <Sun className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
                          <span>Day Trial</span>
                        </button>
                      </div>
                    </div>

                    <div className="relative flex-1 min-h-0 overflow-hidden">
                      <VelvetParlorDiorama
                        lightingMode={lightingMode}
                        selectedSeat={selectedSeat}
                        className="w-full h-full"
                        onSelectSeat={(seat) => {
                          parlorAudio.playFoley('brass');
                          setSelectedSeat(seat);
                        }}
                      />
                    </div>

                    {/* Quick Seat Jump Bar (01..08 on mobile, 01 · I..08 · VIII on tablet & desktop) */}
                    <div className="shrink-0 border-t border-[#F0ECE4]/12 px-2.5 sm:px-5 py-1 sm:py-2 bg-[#0B0A0D] flex items-center justify-between gap-2">
                      <span className="hidden sm:inline font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#98938B] shrink-0">
                        Jump Seat:
                      </span>
                      <div className="grid grid-cols-8 gap-1 flex-1">
                        {PARLOR_PREVIEW_SEATS.map((s) => {
                          const isSel = selectedSeat === s.seat;
                          return (
                            <button
                              key={s.seat}
                              type="button"
                              onClick={() => {
                                parlorAudio.playFoley('brass');
                                setSelectedSeat(s.seat);
                              }}
                              className={`px-0.5 sm:px-1 py-1 font-mono text-[8px] sm:text-[9.5px] tabular-nums border cursor-pointer transition-colors text-center ${
                                isSel
                                  ? 'border-[#D4B47C] bg-[#D4B47C] text-[#070708] font-bold'
                                  : s.status === 'accused'
                                  ? 'border-[#E03E4B]/55 bg-[#8F1922]/20 text-[#F2B8BC] hover:text-[#F0ECE4]'
                                  : 'border-[#F0ECE4]/14 text-[#A8A39B] hover:text-[#F0ECE4]'
                              }`}
                            >
                              <span className="sm:hidden">0{s.seat}</span>
                              <span className="hidden sm:inline">
                                0{s.seat} · {s.roman}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </ScrubbedMomentLayer>

                {/* MOMENT IV · THE MIDNIGHT GAZETTE (Crumpled Newsprint + Realistic Two-Sided 3D Unfolding) */}
                <ScrubbedMomentLayer
                  moment={MOMENTS[3]}
                  idx={3}
                  progress={smoothProgress}
                  isCurrent={activeMomentIdx === 3}
                >
                  <div className="flex-1 min-h-0 flex flex-col justify-between p-2.5 sm:p-5 bg-[#09080A] overflow-hidden">
                    <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5 sm:pb-2.5">
                      <span className="font-mono text-[8px] sm:text-[10px] uppercase tracking-[0.11em] sm:tracking-[0.16em] text-[#D4B47C]">
                        Morning Edition · Unfolds as You Scroll
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          parlorAudio.playFoley('paper');
                          setEditionIdx((i) => (i + 1) % gazetteEditions.length);
                        }}
                        className="shrink-0 inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 border border-[#D4B47C]/50 font-mono text-[8.5px] sm:text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#D4B47C] hover:bg-[#D4B47C] hover:text-[#070708] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3 h-3" aria-hidden="true" />
                        <span>Next Morning</span>
                      </button>
                    </div>

                    {/* Stacked Crumpled Broadsheet Newspaper with Two-Sided 3D Physical Unfolding Leaf */}
                    <div className="relative flex-1 min-h-0 flex items-center justify-center gazette-unfold-stage">
                      {/* Underlying skewed newsprint stack sheet */}
                      <div
                        aria-hidden="true"
                        className="hidden sm:block absolute inset-x-3 top-2 bottom-2 newsprint-crumpled opacity-65 border border-[#8f7e62] shadow-2xl"
                        style={{ transform: 'rotate(1.4deg) translate(6px, 6px)' }}
                      />

                      <motion.article
                        data-testid="midnight-gazette-paper"
                        data-unfolded={String(isUnfolded)}
                        style={{
                          rotate: paperSettleRotate,
                          scale: paperSettleScale,
                        }}
                        className="gazette-paper-assembly relative w-full text-[#171411] drop-shadow-[0_24px_46px_rgba(0,0,0,0.9)]"
                      >
                        {/* UPPER FOLD SHEET (Heavily Crumpled & Deckled Newsprint) */}
                        <motion.div
                          style={{
                            rotateX:
                              manualFoldOverride === null
                                ? upperSheetRotateX
                                : manualFoldOverride
                                ? 0
                                : 5,
                            transformOrigin: 'bottom center',
                          }}
                          className="newsprint-crumpled newsprint-deckle-top relative border border-[#9e8d70] px-2.5 py-2 sm:px-4 sm:py-3"
                        >
                          {/* Multi-facet crumpled crease vein overlay */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 newsprint-crinkle-overlay opacity-90"
                          />
                          {/* Center vertical fold crease */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 gazette-crease"
                          />
                          {/* Oxidized dark aged paper border vignette */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_38px_rgba(62,42,20,0.42)]"
                          />
                          {/* Subtle dog-ear top-right curled corner crease */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute top-0 right-0 w-7 h-7 bg-[linear-gradient(225deg,rgba(24,16,8,0.28)_0%,rgba(24,16,8,0.28)_44%,rgba(255,252,244,0.65)_48%,transparent_54%)]"
                          />

                          {/* Traditional Broadsheet Masthead */}
                          <div className="relative border-b-[3px] border-double border-[#181411] pb-1 sm:pb-1.5">
                            <div className="grid grid-cols-12 items-center gap-2">
                              <div className="hidden sm:block col-span-3 border border-[#181411]/65 px-2 py-0.5 text-center bg-[#d7c8ab]/55">
                                <p className="font-mono text-[6.5px] font-semibold uppercase tracking-[0.14em] text-[#2c261f]">
                                  Weather Report
                                </p>
                                <p className="font-serif text-[8.5px] italic leading-tight text-[#3d352c]">
                                  Heavy rain; doors bolted
                                </p>
                              </div>

                              <div className="col-span-12 sm:col-span-6 text-center flex flex-col items-center">
                                <div className="flex items-center justify-center gap-2 mb-0.5">
                                  <span className="h-[1px] w-5 bg-[#181411]/45" aria-hidden="true" />
                                  {/* Live Flying TVS Gold Crest Lands Directly in the Midnight Gazette Masthead */}
                                  <div
                                    data-tvs-dock="gazette-masthead"
                                    data-tvs-kind="artifact"
                                    data-tvs-active={String(activeMomentIdx === 3)}
                                    data-tvs-scale="0.46"
                                    data-tvs-passthrough="true"
                                    aria-hidden="true"
                                    className="w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center"
                                  />
                                  <span className="h-[1px] w-5 bg-[#181411]/45" aria-hidden="true" />
                                </div>
                                <h4 className="font-display text-base sm:text-[22px] font-bold leading-none tracking-[0.04em] uppercase text-[#14110e]">
                                  The Midnight Gazette
                                </h4>
                              </div>

                              <div className="hidden sm:block col-span-3 border border-[#181411]/65 px-2 py-0.5 text-center bg-[#d7c8ab]/55">
                                <p className="font-mono text-[6.5px] font-semibold uppercase tracking-[0.14em] text-[#7f1820]">
                                  Late Final
                                </p>
                                <p className="font-serif text-[8.5px] leading-tight text-[#3d352c]">
                                  Price: One Alibi · Public Vote
                                </p>
                              </div>
                            </div>

                            <div className="mt-1 border-t border-b border-[#181411]/65 py-0.5 flex items-center justify-between font-mono text-[7px] sm:text-[7.5px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#3a332a]">
                              <span>{activeEdition.issueNumber}</span>
                              <span className="hidden sm:inline">{activeEdition.dateline}</span>
                              <span>VOL. XIV · SPECIAL</span>
                            </div>
                          </div>

                          {/* Banner Deck Headline + Angled Ink Verdict Stamp */}
                          <div className="relative mt-1.5 sm:mt-2 pb-1 sm:pb-1.5 border-b border-[#181411]/35 flex flex-col sm:flex-row sm:items-start justify-between gap-1">
                            <div>
                              <h5 className="font-display text-[13.5px] sm:text-[18px] font-bold leading-[1.06] tracking-[-0.02em] uppercase text-[#14110e]">
                                {activeEdition.headline}
                              </h5>
                              <p className="mt-0.5 font-serif italic text-[9px] sm:text-[10.5px] leading-snug text-[#352f27]">
                                {activeEdition.subhead}
                              </p>
                            </div>
                            <span
                              className={`self-start shrink-0 px-1.5 sm:px-2 py-0.5 border-2 font-mono text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.14em] -rotate-2 opacity-90 ${
                                activeEdition.stampTone === 'crimson'
                                  ? 'border-[#8F1922] text-[#8F1922]'
                                  : activeEdition.stampTone === 'sapphire'
                                  ? 'border-[#26466D] text-[#26466D]'
                                  : 'border-[#7A511D] text-[#7A511D]'
                              }`}
                            >
                              {activeEdition.verdictStamp}
                            </span>
                          </div>

                          {/* Authentic Multi-Column Ruled Newspaper Layout */}
                          <div className="relative mt-1.5 sm:mt-2 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-2.5 sm:divide-x divide-[#181411]/25">
                            <div className="hidden sm:block sm:col-span-4">
                              <div className="relative h-[82px] overflow-hidden border border-[#181411]/65 bg-[#181411] p-[2px]">
                                <img
                                  src={activeEdition.plateSrc}
                                  alt="Midnight Gazette crime scene engraving"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover grayscale contrast-[1.42] sepia-[0.3]"
                                />
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 newsprint-halftone opacity-55"
                                />
                              </div>
                              <p className="mt-1 font-mono text-[7px] uppercase tracking-[0.11em] text-[#4a4238] leading-snug">
                                Fig. I · Table evidence at dawn.
                              </p>
                            </div>

                            <div className="sm:col-span-5 sm:pl-2.5 text-[8.8px] sm:text-[10.5px] leading-[1.32] sm:leading-[1.42] text-[#221e19] font-serif text-justify">
                              <p className="font-mono text-[7px] sm:text-[7.5px] uppercase tracking-[0.14em] text-[#554c41] mb-0.5">
                                By Our Midnight Correspondent
                              </p>
                              <p>
                                <span className="float-left font-display text-[19px] sm:text-[26px] font-bold leading-[0.82] pr-1 pt-0.5 text-[#14110e]">
                                  {leadFirstChar}
                                </span>
                                {leadRest}
                              </p>
                            </div>

                            <div className="hidden sm:flex sm:col-span-3 sm:pl-2.5 flex-col justify-between gap-1">
                              <div className="border border-[#181411]/55 bg-[#d5c6a8]/75 p-1.5">
                                <p className="font-mono text-[7px] font-bold uppercase tracking-[0.13em] text-[#7f1820] border-b border-[#181411]/30 pb-0.5">
                                  Notice to Guests
                                </p>
                                <p className="mt-0.5 font-serif text-[9.5px] leading-[1.35] text-[#2b251e]">
                                  Majority trial ballot opens immediately before dusk.
                                </p>
                              </div>
                              <p className="font-mono text-[7px] uppercase tracking-[0.13em] text-[#5c5347] text-right">
                                Scroll Crease ↓
                              </p>
                            </div>
                          </div>
                        </motion.div>

                        {/* HORIZONTAL PHYSICAL PAPER CREASE HINGE */}
                        <button
                          type="button"
                          onClick={() => {
                            parlorAudio.playFoley('paper');
                            setManualFoldOverride((prev) =>
                              prev === null ? !scrollUnfolded : !prev
                            );
                          }}
                          aria-label="Toggle newspaper fold crease"
                          className="relative z-20 block w-full h-[9px] gazette-horizontal-fold border-x border-[#9e8d70] cursor-pointer"
                        />

                        {/* TWO-SIDED 3D UNFOLDING LOWER BROADSHEET LEAF */}
                        <motion.div
                          style={
                            manualFoldOverride === null
                              ? { rotateX: lowerLeafRotateX }
                              : undefined
                          }
                          animate={
                            manualFoldOverride !== null
                              ? { rotateX: manualFoldOverride ? 0 : 148 }
                              : undefined
                          }
                          transition={{
                            type: 'spring',
                            stiffness: 150,
                            damping: 22,
                            mass: 0.9,
                          }}
                          className="gazette-lower-leaf-wrapper relative z-30 will-change-transform"
                        >
                          {/* FRONT FACE OF LOWER LEAF (Revealed as the folded paper swings open past 90deg) */}
                          <div className="gazette-leaf-front newsprint-crumpled newsprint-deckle-bottom relative border-x border-b border-[#9e8d70] px-2.5 sm:px-4 py-2 sm:py-2.5 overflow-hidden">
                            {/* Dynamic crease valley shadow that softens as the paper lays flat */}
                            <motion.div
                              aria-hidden="true"
                              style={{
                                opacity:
                                  manualFoldOverride === null
                                    ? foldShadowOpacity
                                    : manualFoldOverride
                                    ? 0.04
                                    : 0.72,
                              }}
                              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#171008]/85 via-[#171008]/28 to-transparent"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 newsprint-crinkle-overlay opacity-90"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 gazette-crease"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 shadow-[inset_0_-18px_28px_rgba(62,42,20,0.34)]"
                            />

                            <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-3 sm:divide-x divide-[#181411]/25 text-[8.5px] sm:text-[10.5px] leading-[1.28] sm:leading-[1.38] text-[#241f1a] font-serif">
                              <div>
                                <p className="font-mono text-[7px] sm:text-[7.5px] font-bold uppercase tracking-[0.14em] text-[#7f1820] mb-0.5">
                                  Coroner’s Ledger
                                </p>
                                <p>
                                  {activeEdition.coronerNote}
                                </p>
                              </div>
                              <div className="sm:pl-3">
                                <p className="font-mono text-[7px] sm:text-[7.5px] font-bold uppercase tracking-[0.14em] text-[#3d362d] mb-0.5">
                                  Overheard at the Table
                                </p>
                                <p className="italic">
                                  {activeEdition.suspectWhisper}
                                </p>
                              </div>
                            </div>

                            <div className="relative mt-1.5 pt-1 border-t border-[#181411]/30 flex items-center justify-between font-mono text-[6.5px] sm:text-[7px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#4e453b]">
                              <span>Printed at Dawn · The Velvet Press</span>
                              <span>Click Crease to Fold</span>
                            </div>
                          </div>

                          {/* REVERSE BACK FACE OF LOWER LEAF (Visible while folded upward before swinging open!) */}
                          <div
                            onClick={() => {
                              parlorAudio.playFoley('paper');
                              setManualFoldOverride(true);
                            }}
                            aria-hidden="true"
                            className="gazette-leaf-back newsprint-crumpled newsprint-deckle-bottom absolute inset-0 border-x border-b border-[#9e8d70] px-4 py-3 flex flex-col justify-between overflow-hidden cursor-pointer shadow-[0_-18px_36px_rgba(0,0,0,0.65)]"
                          >
                            <div className="pointer-events-none absolute inset-0 newsprint-crinkle-overlay opacity-95" />
                            <div className="pointer-events-none absolute inset-0 gazette-crease" />
                            <div className="pointer-events-none absolute inset-0 bg-[#1a130b]/18" />

                            {/* Faint inverted ink bleed-through lines */}
                            <div className="relative grid grid-cols-3 gap-3 opacity-20">
                              <div className="space-y-1.5">
                                <div className="h-1.5 w-3/4 bg-[#241c14]" />
                                <div className="h-1 w-full bg-[#241c14]" />
                                <div className="h-1 w-5/6 bg-[#241c14]" />
                              </div>
                              <div className="space-y-1.5">
                                <div className="h-1.5 w-2/3 bg-[#241c14]" />
                                <div className="h-1 w-full bg-[#241c14]" />
                                <div className="h-1 w-4/5 bg-[#241c14]" />
                              </div>
                              <div className="space-y-1.5">
                                <div className="h-1.5 w-4/5 bg-[#241c14]" />
                                <div className="h-1 w-full bg-[#241c14]" />
                                <div className="h-1 w-3/4 bg-[#241c14]" />
                              </div>
                            </div>

                            <div className="relative my-auto flex flex-col items-center justify-center text-center">
                              <span className="px-2.5 py-0.5 border border-[#181411]/55 font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-[#2a2219] bg-[#e5d8bd]/70">
                                Folded Broadsheet · Scroll or Tap to Unfold
                              </span>
                            </div>

                            <div className="relative flex items-center justify-between font-mono text-[7px] uppercase tracking-[0.16em] text-[#4b4135] opacity-65">
                              <span>THE VELVET PRESS · REVERSE LEAF</span>
                              <span>DAWN EDITION</span>
                            </div>
                          </div>
                        </motion.div>
                      </motion.article>
                    </div>
                  </div>
                </ScrubbedMomentLayer>
                </div>
              </div>

              {/* Illuminated Scroll Progress Bar (Compact on Mobile, Full Label on Desktop) */}
              <div className="flex mt-2 sm:mt-3.5 items-center gap-3 sm:gap-4">
                <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.18em] text-[#98938B] whitespace-nowrap shrink-0">
                  Scroll Through All 4 Moments
                </span>
                <div className="h-[2px] flex-1 bg-[#F0ECE4]/12 overflow-hidden">
                  <motion.div
                    style={{ scaleX: scrubScaleX, transformOrigin: 'left' }}
                    className="h-full w-full bg-gradient-to-r from-[#D4B47C] via-[#C42430] to-[#5D8FC4] will-change-transform"
                  />
                </div>
                <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#D4B47C] tabular-nums shrink-0">
                  0{activeMomentIdx + 1} / 04
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
