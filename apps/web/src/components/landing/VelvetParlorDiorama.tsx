'use client';

import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Gavel,
  ShieldAlert,
  Skull,
  VolumeX,
} from 'lucide-react';
import { getRoleDef, type RoleId } from '@velvet/engine';
import {
  getFactionAccent,
  getFactionLabel,
  getRoleStillPlate,
} from '@/lib/landingData';
import { RoleIcon } from './RoleIcon';

export type ParlorLightingMode = 'nightfall' | 'day_trial';

export interface TableSeatPreview {
  seat: number;
  roman: string;
  alias: string;
  roleId: RoleId;
  claimedRole: string;
  status: 'alive' | 'accused' | 'silenced' | 'eliminated';
  stampLabel: string;
  ballots: number;
  note: string;
}

export const PARLOR_PREVIEW_SEATS: TableSeatPreview[] = [
  {
    seat: 1,
    roman: 'I',
    alias: 'Elena V.',
    roleId: 'citizen',
    claimedRole: 'Invited Guest',
    status: 'alive',
    stampLabel: 'ALIBI VERIFIED',
    ballots: 0,
    note: 'Claimed Citizen early; voting cleanly with Town.',
  },
  {
    seat: 2,
    roman: 'II',
    alias: 'Marcus K.',
    roleId: 'mafioso',
    claimedRole: 'Night Watch',
    status: 'accused',
    stampLabel: 'ON TRIAL · 4 VOTES',
    ballots: 4,
    note: 'Spotted leaving the west gallery by the Lookout after lights out.',
  },
  {
    seat: 3,
    roman: 'III',
    alias: 'Nadia R.',
    roleId: 'detective',
    claimedRole: 'Inspector',
    status: 'alive',
    stampLabel: 'HOLDING DOSSIER',
    ballots: 1,
    note: 'Cross-examined Seat 2 at dawn; holding sealed ledger notes.',
  },
  {
    seat: 4,
    roman: 'IV',
    alias: 'Julian S.',
    roleId: 'doctor',
    claimedRole: 'House Surgeon',
    status: 'eliminated',
    stampLabel: 'FOUND COLD · CLEANED',
    ballots: 0,
    note: 'Found cold at dawn. Dossier scrubbed clean by the Janitor.',
  },
  {
    seat: 5,
    roman: 'V',
    alias: 'Devon T.',
    roleId: 'lookout',
    claimedRole: 'Roof Spotter',
    status: 'silenced',
    stampLabel: 'BLACKMAILED · GAGGED',
    ballots: 0,
    note: 'Blackmailed overnight; barred from speaking or casting a ballot.',
  },
  {
    seat: 6,
    roman: 'VI',
    alias: 'Sora M.',
    roleId: 'consigliere',
    claimedRole: 'Archivist',
    status: 'alive',
    stampLabel: 'LEADING PROSECUTION',
    ballots: 1,
    note: 'Pushing hard for an immediate Seat 2 condemnation ballot.',
  },
  {
    seat: 7,
    roman: 'VII',
    alias: 'Victor H.',
    roleId: 'godfather',
    claimedRole: 'Philanthropist',
    status: 'alive',
    stampLabel: 'IMMUNE TO AUDIT',
    ballots: 0,
    note: 'Cleared by Detective on Night 1, or is he the Godfather?',
  },
  {
    seat: 8,
    roman: 'VIII',
    alias: 'Camille D.',
    roleId: 'bodyguard',
    claimedRole: 'Warden',
    status: 'alive',
    stampLabel: 'DECISIVE SWING VOTE',
    ballots: 0,
    note: 'Guarding the room flank and holding the final tie-breaking ballot.',
  },
];

interface VelvetParlorDioramaProps {
  lightingMode: ParlorLightingMode;
  selectedSeat: number;
  onSelectSeat: (seat: number) => void;
  modelUrl?: string;
  className?: string;
}

/**
 * Deterministic 2-decimal coordinate helper so SSR and browser client
 * produce identical SVG attributes and CSS percentages with zero hydration drift.
 */
function round2(n: number): number {
  const r = Number(n.toFixed(2));
  return Object.is(r, -0) ? 0 : r;
}

function getSeatCoords(seatNumber: number, radius: number, cx = 200, cy = 200) {
  const index = Math.max(0, seatNumber - 1);
  const angle = (index / PARLOR_PREVIEW_SEATS.length) * Math.PI * 2 - Math.PI / 2;
  return {
    x: round2(cx + Math.cos(angle) * radius),
    y: round2(cy + Math.sin(angle) * radius),
    angleDeg: round2((index / PARLOR_PREVIEW_SEATS.length) * 360),
  };
}

const ACCUSATION_THREADS: ReadonlyArray<{
  fromSeat: number;
  toSeat: number;
  kind: 'accusation' | 'syndicate' | 'protection';
  label: string;
}> = [
  { fromSeat: 3, toSeat: 2, kind: 'accusation', label: 'Detective Audit' },
  { fromSeat: 6, toSeat: 2, kind: 'accusation', label: 'Condemnation Push' },
  { fromSeat: 5, toSeat: 2, kind: 'accusation', label: 'Witnessed in Gallery' },
  { fromSeat: 1, toSeat: 2, kind: 'accusation', label: 'Guilty Ballot' },
  { fromSeat: 7, toSeat: 6, kind: 'syndicate', label: 'Syndicate Pact' },
  { fromSeat: 7, toSeat: 2, kind: 'syndicate', label: 'Midnight Contract' },
  { fromSeat: 2, toSeat: 4, kind: 'syndicate', label: 'Dawn Strike' },
  { fromSeat: 8, toSeat: 3, kind: 'protection', label: 'Flank Guard' },
];

export function VelvetParlorDiorama({
  lightingMode,
  selectedSeat,
  onSelectSeat,
  className = 'w-full h-full',
}: VelvetParlorDioramaProps) {
  const [revealTrueRole, setRevealTrueRole] = useState(false);

  const isNight = lightingMode === 'nightfall';
  const activeSeat =
    PARLOR_PREVIEW_SEATS.find((s) => s.seat === selectedSeat) ??
    PARLOR_PREVIEW_SEATS[1]!;
  const trueRoleDef = getRoleDef(activeSeat.roleId);
  const trueFactionAccent = getFactionAccent(trueRoleDef.faction);

  const selectedCoords = getSeatCoords(activeSeat.seat, 132);
  const needleRotationDeg = selectedCoords.angleDeg;

  const stepSeat = (delta: number) => {
    const idx = PARLOR_PREVIEW_SEATS.findIndex((s) => s.seat === activeSeat.seat);
    const nextIdx =
      (idx + delta + PARLOR_PREVIEW_SEATS.length) % PARLOR_PREVIEW_SEATS.length;
    const next = PARLOR_PREVIEW_SEATS[nextIdx];
    if (next) onSelectSeat(next.seat);
  };

  return (
    <div
      data-testid="velvet-parlor-diorama"
      data-lighting={lightingMode}
      data-selected-seat={selectedSeat}
      className={`${className} relative flex flex-col sm:grid sm:grid-cols-12 overflow-hidden select-none ${
        isNight ? 'bg-[#090608]' : 'bg-[#120D0A]'
      }`}
    >
      {/* Dynamic Ambient Chandelier & Candlelight Wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background: isNight
            ? 'radial-gradient(circle at 30% 45%, rgba(166, 28, 38, 0.28) 0%, rgba(79, 121, 168, 0.1) 42%, rgba(7, 6, 8, 0.96) 85%)'
            : 'radial-gradient(circle at 30% 45%, rgba(212, 180, 124, 0.32) 0%, rgba(166, 28, 38, 0.14) 48%, rgba(12, 9, 8, 0.94) 88%)',
        }}
      />

      {/* TOP (Mobile) / LEFT (Tablet & Desktop): 2.5D Tactile Velvet Baize & Brass Grimoire Table */}
      <div className="relative flex-1 min-h-0 sm:col-span-6 md:col-span-7 flex items-center justify-center p-1.5 sm:p-3 overflow-hidden">
        <div
          aria-hidden="true"
          className="hidden sm:flex pointer-events-none absolute top-2 left-3 items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#D4B47C]/85"
        >
          <Flame
            className={`w-3 h-3 ${
              isNight ? 'text-[#E0525E]' : 'text-[#F2D28E]'
            }`}
          />
          <span>
            {isNight ? 'Midnight Grimoire · Covert Threads' : 'Daylight Trial · Open Ballots'}
          </span>
        </div>

        {/* Responsive Square Table Container: Compact on Mobile Portrait, Medium on Tablet, Full on Desktop */}
        <div className="relative w-[178px] h-[178px] sm:w-full sm:h-auto sm:max-w-[258px] md:max-w-[318px] aspect-square flex items-center justify-center shrink-0">
          {/* Outer Carved Mahogany & Brass Rim Shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2%] rounded-full border-4 sm:border-[6px] border-[#2A1610] shadow-[0_14px_38px_rgba(0,0,0,0.92),inset_0_0_24px_rgba(0,0,0,0.85)]"
            style={{
              background: isNight
                ? 'radial-gradient(circle at 50% 50%, #4d121b 0%, #26090e 56%, #110507 100%)'
                : 'radial-gradient(circle at 50% 50%, #631923 0%, #330d13 58%, #17080a 100%)',
            }}
          />

          {/* SVG Astrolabe Brass Rings, Accusation Threads & Central Compass Needle */}
          <svg
            viewBox="0 0 400 400"
            className="relative z-10 w-full h-full overflow-visible"
            role="img"
            aria-label={`The Velvet Table 2.5D Grimoire inspecting Seat ${activeSeat.seat}: ${activeSeat.alias}`}
          >
            <defs>
              <radialGradient id="baizeSpotlight" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={isNight ? 'rgba(212,180,124,0.16)' : 'rgba(242,210,142,0.34)'}
                />
                <stop
                  offset="65%"
                  stopColor={isNight ? 'rgba(166,28,38,0.08)' : 'rgba(212,180,124,0.1)'}
                />
                <stop offset="100%" stopColor="rgba(0,0,0,0)" />
              </radialGradient>
            </defs>

            {/* Chandelier light cone on baize */}
            <circle cx="200" cy="200" r="184" fill="url(#baizeSpotlight)" />

            {/* Outer & Inner 24k Engraved Brass Astrolabe Rings */}
            <circle
              cx="200"
              cy="200"
              r="182"
              fill="none"
              stroke="#D4B47C"
              strokeOpacity="0.65"
              strokeWidth="1.6"
            />
            <circle
              cx="200"
              cy="200"
              r="174"
              fill="none"
              stroke="#D4B47C"
              strokeOpacity="0.32"
              strokeWidth="0.9"
            />
            <circle
              cx="200"
              cy="200"
              r="132"
              fill="none"
              stroke="#D4B47C"
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <circle
              cx="200"
              cy="200"
              r="86"
              fill="rgba(11, 7, 9, 0.58)"
              stroke="#D4B47C"
              strokeOpacity="0.52"
              strokeWidth="1.2"
            />

            {/* 32 Brass Degree Notches Around Rim (Rounded to 2 decimals for SSR parity) */}
            {Array.from({ length: 32 }).map((_, i) => {
              const a = (i / 32) * Math.PI * 2;
              const isMajor = i % 4 === 0;
              const r1 = isMajor ? 166 : 170;
              const r2 = 174;
              return (
                <line
                  key={`tick-${i}`}
                  x1={round2(200 + Math.cos(a) * r1)}
                  y1={round2(200 + Math.sin(a) * r1)}
                  x2={round2(200 + Math.cos(a) * r2)}
                  y2={round2(200 + Math.sin(a) * r2)}
                  stroke="#D4B47C"
                  strokeOpacity={isMajor ? 0.75 : 0.32}
                  strokeWidth={isMajor ? 1.6 : 0.9}
                />
              );
            })}

            {/* 8 Sector Spokes (Rounded to 2 decimals for SSR parity) */}
            {PARLOR_PREVIEW_SEATS.map((s, idx) => {
              const a = (idx / 8) * Math.PI * 2 - Math.PI / 2 + Math.PI / 8;
              return (
                <line
                  key={`spoke-${s.seat}`}
                  x1={round2(200 + Math.cos(a) * 86)}
                  y1={round2(200 + Math.sin(a) * 86)}
                  x2={round2(200 + Math.cos(a) * 174)}
                  y2={round2(200 + Math.sin(a) * 174)}
                  stroke="#D4B47C"
                  strokeOpacity="0.18"
                  strokeWidth="0.9"
                />
              );
            })}

            {/* Red Accusation & Nocturnal Conspiracy Threads */}
            {ACCUSATION_THREADS.map((thread, idx) => {
              const from = getSeatCoords(thread.fromSeat, 122);
              const to = getSeatCoords(thread.toSeat, 122);
              const touchesSelected =
                thread.fromSeat === activeSeat.seat ||
                thread.toSeat === activeSeat.seat;

              const modeRelevant = isNight
                ? thread.kind === 'syndicate' ||
                  thread.kind === 'protection' ||
                  touchesSelected
                : thread.kind === 'accusation' || touchesSelected;

              if (!modeRelevant) return null;

              const strokeColor =
                thread.kind === 'syndicate'
                  ? '#E03E4B'
                  : thread.kind === 'protection'
                  ? '#6FA5DC'
                  : '#D4B47C';

              const midX = (from.x + to.x) / 2;
              const midY = (from.y + to.y) / 2;
              const ctrlX = round2(midX * 0.72 + 200 * 0.28);
              const ctrlY = round2(midY * 0.72 + 200 * 0.28);

              return (
                <g key={`thread-${idx}`}>
                  <path
                    d={`M ${from.x} ${from.y} Q ${ctrlX} ${ctrlY} ${to.x} ${to.y}`}
                    fill="none"
                    stroke={touchesSelected ? '#FF4D5A' : strokeColor}
                    strokeWidth={touchesSelected ? 2.2 : 1.3}
                    strokeOpacity={touchesSelected ? 0.92 : 0.45}
                    strokeDasharray={
                      thread.kind === 'syndicate' ? '5 4' : undefined
                    }
                  />
                  <circle
                    cx={from.x}
                    cy={from.y}
                    r="2.8"
                    fill="#D4B47C"
                    stroke="#090709"
                    strokeWidth="0.8"
                  />
                  <circle
                    cx={to.x}
                    cy={to.y}
                    r="2.8"
                    fill="#E03E4B"
                    stroke="#090709"
                    strokeWidth="0.8"
                  />
                </g>
              );
            })}

            {/* Rotating Central Accusation Brass Pointer Needle */}
            <g
              transform={`translate(200, 200) rotate(${needleRotationDeg})`}
              className="transition-transform duration-300 ease-out"
            >
              <line
                x1="0"
                y1="14"
                x2="0"
                y2="-108"
                stroke="#E03E4B"
                strokeWidth="2.2"
                strokeOpacity="0.88"
              />
              <polygon
                points="0,-114 -5,-98 5,-98"
                fill="#E03E4B"
                stroke="#F5DFB0"
                strokeWidth="0.8"
              />
            </g>

            {/* Center Tabletop Miniature Midnight Gazette & Brass Gavel Hub */}
            <g transform="translate(200, 200) rotate(-7)">
              <rect
                x="-38"
                y="-27"
                width="76"
                height="54"
                rx="1.5"
                fill="#E3D6BC"
                stroke="#181411"
                strokeWidth="1.5"
              />
              <line
                x1="-31"
                y1="-16"
                x2="31"
                y2="-16"
                stroke="#181411"
                strokeWidth="1.8"
              />
              <text
                x="0"
                y="-20"
                textAnchor="middle"
                fill="#181411"
                fontSize="5.5"
                fontFamily="Georgia, serif"
                fontWeight="bold"
                letterSpacing="0.6"
              >
                MIDNIGHT GAZETTE
              </text>
              <rect x="-31" y="-12" width="26" height="18" fill="#2A231D" />
              <rect x="-2" y="-12" width="33" height="4" fill="#8F1922" />
              <line x1="-2" y1="-4" x2="29" y2="-4" stroke="#383028" strokeWidth="2" />
              <line x1="-2" y1="1" x2="26" y2="1" stroke="#383028" strokeWidth="2" />
              <line x1="-31" y1="11" x2="29" y2="11" stroke="#383028" strokeWidth="1.8" />
              <line x1="-31" y1="17" x2="22" y2="17" stroke="#383028" strokeWidth="1.8" />
            </g>

            {/* Central Brass Astrolabe Hub Pin */}
            <circle
              cx="200"
              cy="200"
              r="9"
              fill="#181210"
              stroke="#D4B47C"
              strokeWidth="2.2"
            />
            <circle cx="200" cy="200" r="3.5" fill="#D4B47C" />
          </svg>

          {/* 8 Interactive Tactile Seat Medallions with Portraits, Status Rings & Ballot Badges */}
          {PARLOR_PREVIEW_SEATS.map((seatItem) => {
            const pos = getSeatCoords(seatItem.seat, 134);
            const leftPct = `${round2((pos.x / 400) * 100)}%`;
            const topPct = `${round2((pos.y / 400) * 100)}%`;
            const isSelected = seatItem.seat === activeSeat.seat;
            const seatRole = getRoleDef(seatItem.roleId);

            const ringColor =
              seatItem.status === 'accused'
                ? 'border-[#E03E4B] shadow-[0_0_14px_rgba(224,62,75,0.65)]'
                : seatItem.status === 'silenced'
                ? 'border-[#5D8FC4]'
                : seatItem.status === 'eliminated'
                ? 'border-[#6E675F]'
                : 'border-[#D4B47C]';

            return (
              <button
                key={seatItem.seat}
                type="button"
                onClick={() => onSelectSeat(seatItem.seat)}
                aria-label={`Inspect Seat ${seatItem.seat}: ${seatItem.alias} (${seatItem.stampLabel})`}
                aria-pressed={isSelected}
                style={{ left: leftPct, top: topPct }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center cursor-pointer transition-transform duration-200 focus-visible:outline-none ${
                  isSelected ? 'scale-110 z-30' : 'hover:scale-105'
                }`}
              >
                {/* Seat Portrait Medallion */}
                <span
                  className={`relative w-8 h-8 sm:w-11 sm:h-11 md:w-[50px] md:h-[50px] rounded-full border-2 overflow-hidden bg-[#0E0B0D] transition-all ${ringColor} ${
                    isSelected
                      ? 'ring-2 ring-[#F2D28E] ring-offset-1 sm:ring-offset-2 ring-offset-[#120A0D]'
                      : ''
                  }`}
                >
                  <img
                    src={getRoleStillPlate(seatRole)}
                    alt={seatItem.alias}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover object-top transition-all ${
                      seatItem.status === 'eliminated'
                        ? 'grayscale contrast-125 opacity-40'
                        : seatItem.status === 'silenced'
                        ? 'grayscale-[55%] contrast-110 opacity-75'
                        : 'contrast-110'
                    }`}
                  />

                  {seatItem.status === 'eliminated' && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center bg-[#090708]/55"
                    >
                      <Skull className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C8C2B8]" />
                    </span>
                  )}
                  {seatItem.status === 'silenced' && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center bg-[#0E1926]/55"
                    >
                      <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#8AB4E1]" />
                    </span>
                  )}

                  {/* Roman Numeral Brass Plate at Top-Left */}
                  <span className="absolute top-0 left-0 px-1 py-[1px] bg-[#0B090C]/90 border-r border-b border-[#D4B47C]/50 font-mono text-[6.5px] sm:text-[7.5px] font-bold text-[#F2D28E] leading-none">
                    {seatItem.roman}
                  </span>
                </span>

                {/* Nameplate Pill (Compact Roman/Vote on mobile, Full Alias on sm+) */}
                <span
                  className={`mt-0.5 px-1 sm:px-1.5 py-[1px] border font-mono text-[6.5px] sm:text-[7.5px] uppercase tracking-[0.06em] whitespace-nowrap leading-tight shadow-md ${
                    isSelected
                      ? 'bg-[#D4B47C] text-[#070708] border-[#F2D28E] font-bold'
                      : seatItem.status === 'accused'
                      ? 'bg-[#8F1922] text-[#F5EFE4] border-[#E0525E] font-semibold'
                      : 'bg-[#0D0B0E]/95 text-[#E4DFD6] border-[#F0ECE4]/20'
                  }`}
                >
                  <span className="sm:hidden">
                    {seatItem.alias.split(' ')[0]}
                    {seatItem.ballots > 0 ? `·${seatItem.ballots}V` : ''}
                  </span>
                  <span className="hidden sm:inline">
                    {seatItem.alias}
                    {seatItem.ballots > 0 ? ` · ${seatItem.ballots}V` : ''}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* BOTTOM (Mobile) / RIGHT (Tablet & Desktop): Pinned High-Contrast Aged Manila Evidence Dossier Slip */}
      <div className="shrink-0 sm:col-span-6 md:col-span-5 flex flex-col justify-between p-2 sm:p-3.5 bg-[#0D0A0D]/95 border-t sm:border-t-0 sm:border-l border-[#F0ECE4]/14">
        <div className="noir-manila-slip relative flex-1 flex flex-col justify-between text-[#181411] border border-[#9E8D70] p-2 sm:p-3 shadow-[0_14px_32px_rgba(0,0,0,0.85)] overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(62,42,20,0.32)]"
          />

          <div className="relative z-10">
            {/* Top Dossier Header + Rubber Verdict Stamp */}
            <div className="flex items-start justify-between gap-2 border-b sm:border-b-2 border-[#181411]/75 pb-1 sm:pb-1.5">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#5A4E3E]">
                  SEAT 0{activeSeat.seat} · {activeSeat.roman}
                </p>
                <h4 className="font-display text-[15px] sm:text-xl font-bold leading-tight text-[#14110E] mt-0.5">
                  {activeSeat.alias}
                </h4>
              </div>

              <span
                className={`shrink-0 px-1.5 py-0.5 border sm:border-2 font-mono text-[6.5px] sm:text-[7.5px] font-bold uppercase tracking-[0.12em] -rotate-2 ${
                  activeSeat.status === 'accused'
                    ? 'border-[#8F1922] text-[#8F1922] bg-[#8F1922]/10'
                    : activeSeat.status === 'eliminated'
                    ? 'border-[#2E2924] text-[#2E2924] bg-[#2E2924]/10'
                    : activeSeat.status === 'silenced'
                    ? 'border-[#24456B] text-[#24456B] bg-[#24456B]/10'
                    : 'border-[#6E4918] text-[#6E4918] bg-[#6E4918]/10'
                }`}
              >
                {activeSeat.stampLabel}
              </span>
            </div>

            {/* Suspect Portrait + Public Alibi vs Grimoire Truth */}
            <div className="mt-1.5 sm:mt-2.5 grid grid-cols-12 gap-2 items-stretch">
              <div className="col-span-3 sm:col-span-5 relative h-[54px] sm:h-auto sm:min-h-[82px] border border-[#181411]/70 bg-[#181411] p-[1.5px] sm:p-[2px] overflow-hidden">
                <img
                  src={getRoleStillPlate(trueRoleDef)}
                  alt={`${activeSeat.alias} suspect file photograph`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover object-top ${
                    isNight
                      ? 'contrast-125 sepia-[0.22]'
                      : 'grayscale contrast-125 sepia-[0.28]'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 newsprint-halftone opacity-40"
                />
                <span className="hidden sm:block absolute bottom-1 left-1 right-1 px-1 py-[1px] bg-[#14110E]/88 font-mono text-[7px] uppercase tracking-[0.14em] text-[#E3D6BC] text-center">
                  FIG. 0{activeSeat.seat}
                </span>
              </div>

              <div className="col-span-9 sm:col-span-7 flex flex-col justify-between text-[10px] sm:text-[10.5px] leading-snug">
                <div className="grid grid-cols-2 sm:grid-cols-1 gap-1.5 sm:space-y-1">
                  <div className="border-b border-[#181411]/20 pb-0.5 sm:pb-1">
                    <span className="block font-mono text-[7px] uppercase tracking-[0.12em] text-[#5C5142]">
                      Public Claim
                    </span>
                    <span className="font-serif italic font-semibold text-[10px] sm:text-xs text-[#181411] block leading-tight">
                      “{activeSeat.claimedRole}”
                    </span>
                  </div>

                  <div className="border-b border-[#181411]/20 pb-0.5 sm:pb-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[7px] uppercase tracking-[0.12em] text-[#5C5142]">
                        Truth
                      </span>
                      <button
                        type="button"
                        onClick={() => setRevealTrueRole((r) => !r)}
                        className="font-mono text-[7px] uppercase tracking-[0.1em] underline text-[#7F1820] hover:text-[#181411] cursor-pointer"
                      >
                        {revealTrueRole ? 'Hide' : 'Unseal'}
                      </button>
                    </div>

                    {revealTrueRole || isNight ? (
                      <div className="mt-0.5 flex items-center gap-1 min-w-0">
                        <span
                          className="inline-flex items-center justify-center w-3.5 h-3.5 text-[#F5EFE4] shrink-0"
                          style={{ backgroundColor: trueFactionAccent }}
                        >
                          <RoleIcon emblem={trueRoleDef.emblem} className="w-2.5 h-2.5" />
                        </span>
                        <span className="font-display font-bold text-[10px] sm:text-xs text-[#14110E] leading-tight">
                          {trueRoleDef.name}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-0.5 flex items-center gap-1">
                        <span className="inline-block h-2.5 w-14 sm:w-20 bg-[#181411]/85" />
                        <span className="font-mono text-[6.5px] uppercase text-[#7F1820]">
                          SEALED
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Ballot Tally Indicator */}
                <div className="pt-0.5 sm:pt-1 flex items-center justify-between font-mono text-[7.5px] sm:text-[8px] uppercase tracking-[0.12em] tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#3B332A]">
                    <Gavel className="w-2.5 h-2.5 text-[#7F1820]" />
                    <span>Ballots</span>
                  </span>
                  <span
                    className={`font-bold ${
                      activeSeat.ballots > 0 ? 'text-[#8F1922]' : 'text-[#4E453B]'
                    }`}
                  >
                    {activeSeat.ballots} / 5 CONDEMN
                  </span>
                </div>
              </div>
            </div>

            {/* Investigator Field Note */}
            <div className="mt-1.5 sm:mt-2 border border-[#181411]/35 bg-[#D5C5A6]/65 px-2 py-1 sm:p-2">
              <p className="hidden sm:flex font-mono text-[7.5px] font-bold uppercase tracking-[0.15em] text-[#7F1820] items-center gap-1">
                <ShieldAlert className="w-2.5 h-2.5" />
                <span>Table Ledger Observation</span>
              </p>
              <p className="font-serif text-[8.8px] sm:text-[10.2px] leading-[1.28] sm:leading-[1.36] text-[#221D17]">
                {activeSeat.note}
              </p>
            </div>
          </div>

          {/* Bottom Manila Slip Footer: Prev / Next Seat Stepper */}
          <div className="relative z-10 mt-1.5 sm:mt-2 pt-1 sm:pt-1.5 border-t border-[#181411]/30 flex items-center justify-between font-mono text-[7.5px] sm:text-[8px] uppercase tracking-[0.14em] text-[#4A4136]">
            <button
              type="button"
              onClick={() => stepSeat(-1)}
              className="inline-flex items-center gap-0.5 py-0.5 hover:text-[#14110E] font-semibold cursor-pointer"
            >
              <ChevronLeft className="w-3 h-3" />
              <span>Prev Seat</span>
            </button>
            <span className="hidden md:inline">
              {isNight ? 'Night Grimoire' : 'Day Trial'}
            </span>
            <button
              type="button"
              onClick={() => stepSeat(1)}
              className="inline-flex items-center gap-0.5 py-0.5 hover:text-[#14110E] font-semibold cursor-pointer"
            >
              <span>Next Seat</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
