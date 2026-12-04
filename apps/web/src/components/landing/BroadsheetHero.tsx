'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ROLE_LIST, type RoleDefinition } from '@velvet/engine';
import { SyndicateHoloCard } from './SyndicateHoloCard';
import { playParlorSfx } from './ParlorAudioController';

interface BroadsheetHeroProps {
  onOpenPlayNow: () => void;
}

export function BroadsheetHero({ onOpenPlayNow }: BroadsheetHeroProps) {
  const initialIndex = Math.max(
    0,
    ROLE_LIST.findIndex((r) => r.id === 'godfather')
  );
  const [roleIndex, setRoleIndex] = useState(initialIndex);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setRoleIndex(Math.floor(Math.random() * ROLE_LIST.length));
  }, []);

  const activeRole: RoleDefinition = ROLE_LIST[roleIndex] ?? ROLE_LIST[0]!;

  const handleDrawAnother = () => {
    playParlorSfx('click');
    setFlipped(false);
    setRoleIndex((prev) => {
      if (ROLE_LIST.length <= 1) return 0;
      let next = prev;
      while (next === prev) {
        next = Math.floor(Math.random() * ROLE_LIST.length);
      }
      return next;
    });
  };

  return (
    <section
      id="invitation"
      tabIndex={-1}
      className="relative w-full bg-[#070708] border-b border-[#F0ECE4]/12 overflow-hidden"
    >
      {/* Subtle 35mm atmospheric candlelit backdrop with deep scroll parallax */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-35 overflow-hidden">
        <div data-parallax-bg="hero" className="absolute -inset-y-16 inset-x-0 will-change-transform">
          <Image
            src="/noir/hero-parlor.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center scale-110"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#070708] via-[#070708]/88 to-[#070708]/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070708] via-transparent to-[#070708]/75" />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto lg:border-x border-[#F0ECE4]/12 min-h-[calc(100vh-68px)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Column (lg:col-span-7) — Monumental Editorial Broadsheet Copy */}
        <div
          data-parallax-layer="hero-copy"
          className="lg:col-span-7 py-16 sm:py-20 lg:py-24 px-6 lg:px-14 flex flex-col justify-center lg:border-r border-[#F0ECE4]/12 will-change-transform"
        >
          <div className="space-y-8 max-w-2xl">
            <p className="tabular-mono text-[11px] uppercase tracking-[0.26em] text-[#D4B47C]">
              PRIVATE EDITION · SOCIAL DEDUCTION AFTER DARK
            </p>

            <h1 className="font-display headline-balance text-[clamp(3rem,5.6vw,5.4rem)] leading-[0.94] font-medium text-[#F0ECE4] tracking-[-0.03em]">
              An Invitation to Belong.{' '}
              <span className="italic text-[#D4B47C]">A Temptation to Betray.</span>
            </h1>

            <p className="text-[16px] leading-[1.7] text-[#B8B2A9] max-w-[50ch]">
              Stage high-tension Mafia nights for 4 to 20 guests — live on every phone via QR or
              offline from a single host device. Zero signups for players, zero leaked roles.
            </p>

            {/* Dominant CTA with Liquid-Brass Sweep + Quiet Secondary Link */}
            <div className="flex flex-wrap items-center gap-7 pt-2">
              <button
                type="button"
                onClick={() => {
                  playParlorSfx('click');
                  onOpenPlayNow();
                }}
                className="group relative overflow-hidden px-9 py-4 min-h-[52px] rounded-[2px] bg-[#A61C26] hover:bg-[#BE212D] border border-[#D4B47C]/35 text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.2em] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-[#D4B47C]/30 to-transparent"
                />
                <span className="relative z-10">Play Now</span>
              </button>

              <a
                href="#dossiers"
                className="relative py-2 text-xs font-medium uppercase tracking-[0.18em] text-[#F0ECE4]/85 hover:text-[#F0ECE4] transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-full after:bg-[#D4B47C]/45 hover:after:bg-[#D4B47C] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
              >
                Inspect The Dossiers →
              </a>
            </div>
          </div>
        </div>

        {/* Right Column (lg:col-span-5) — Candlelit 3D WebGL Holographic Card Stage */}
        <div className="lg:col-span-5 bg-[#09090B]/70 backdrop-blur-[2px] relative flex flex-col justify-between p-6 lg:p-10 border-t lg:border-t-0 border-[#F0ECE4]/12 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_20%,rgba(212,180,124,0.18)_0%,rgba(166,28,38,0.08)_46%,rgba(9,9,11,0)_80%)]"
          />

          <div className="relative z-10 flex items-center justify-between tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#A8A39B]">
            <span>LIVE SPECIMEN · HOLOGRAPHIC FOIL</span>
            <span>DRAG TO TILT · CLICK TO FLIP</span>
          </div>

          <div
            data-parallax-layer="hero-stage"
            className="relative z-10 flex-1 flex items-center justify-center py-4 will-change-transform"
          >
            <SyndicateHoloCard
              role={activeRole}
              flipped={flipped}
              onToggleFlip={() => setFlipped((v) => !v)}
              dossierIndex={roleIndex + 1}
              totalRoles={ROLE_LIST.length}
            />
          </div>

          {/* Minimal Unboxed Stage Control Strip */}
          <div className="relative z-10 pt-4 border-t border-[#F0ECE4]/14 flex flex-wrap items-center justify-between gap-3 tabular-mono text-[11px]">
            <span className="text-[#8E8A84] uppercase tracking-[0.14em]">
              DOSSIER {String(roleIndex + 1).padStart(2, '0')} / {ROLE_LIST.length} ·{' '}
              <span className="text-[#F0ECE4]">{activeRole.name}</span> ·{' '}
              <span className="text-[#D4B47C]">{activeRole.faction}</span>
            </span>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  playParlorSfx('paper');
                  setFlipped((v) => !v);
                }}
                className="uppercase tracking-[0.14em] text-[#A8A39B] hover:text-[#F0ECE4] transition-colors"
              >
                {flipped ? 'Show Front' : 'Flip Card'}
              </button>
              <button
                type="button"
                onClick={handleDrawAnother}
                className="uppercase tracking-[0.14em] text-[#D4B47C] hover:text-[#F0ECE4] transition-colors"
              >
                Draw Another ↻
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
