'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import {
  isValidRoomCode,
  NOIR_ART_ASSETS,
  sanitizeRoomCode,
} from '@/lib/landingData';
import { parlorAudio } from '@/lib/parlorAudio';

interface ClosingAndFooterProps {
  onOpenPlayModal: () => void;
  onJoinRoomCode: (code: string) => void;
  onLaunchTabletop: () => void;
  onOpenRules: () => void;
  onOpenIssueModal: () => void;
  onOpenSearch: () => void;
}

export function ClosingAndFooter({
  onOpenPlayModal,
  onJoinRoomCode,
  onLaunchTabletop,
  onOpenRules,
  onOpenIssueModal,
  onOpenSearch,
}: ClosingAndFooterProps) {
  const prefersReduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const inviteRef = useRef<HTMLDivElement | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [codeError, setCodeError] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  const showStaticFooterCrest = !mounted || Boolean(prefersReduced);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeRoomCode(roomCode);
    if (!isValidRoomCode(cleaned)) {
      setCodeError('Enter a valid 4-character room code.');
      return;
    }
    setCodeError('');
    parlorAudio.playFoley('brass');
    onJoinRoomCode(cleaned);
  };

  return (
    <>
      {/* Section 6A: Embossed Club Invitation Closing CTA */}
      <section className="relative bg-[#060607] border-b border-[#F0ECE4]/12 overflow-hidden">
        <div className="max-w-[1440px] mx-auto border-x border-[#F0ECE4]/10 px-6 sm:px-10 lg:px-14 py-20 lg:py-28">
          <div
            ref={inviteRef}
            onPointerMove={(e) => {
              const el = inviteRef.current;
              if (!el) return;
              const rect = el.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              el.style.setProperty('--inv-x', `${x.toFixed(1)}%`);
              el.style.setProperty('--inv-y', `${y.toFixed(1)}%`);
            }}
            style={
              {
                '--inv-x': '50%',
                '--inv-y': '40%',
              } as React.CSSProperties
            }
            className="relative border border-[#D4B47C]/45 bg-[#0A0A0D] p-8 sm:p-14 lg:p-20 overflow-hidden"
          >
            {/* Subtle atmospheric photo texture + cursor-driven brass invitation sheen */}
            <img
              src={NOIR_ART_ASSETS.actDawn}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-12 grayscale"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(560px circle at var(--inv-x) var(--inv-y), rgba(212,180,124,0.14), rgba(166,28,38,0.06) 42%, rgba(7,7,8,0.88) 78%)',
              }}
            />
            {/* Inner broadsheet double-rule frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 border border-[#D4B47C]/20"
            />

            <div className="relative z-10 max-w-[780px] mx-auto text-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#D4B47C]">
                Private Invitation · Admit 4 to 20 Guests
              </p>

              <h2 className="mt-5 font-display text-[clamp(2.2rem,4.4vw,4rem)] font-medium leading-[1.0] tracking-[-0.025em] text-[#F0ECE4] [text-wrap:balance]">
                The Table Is Set.{' '}
                <span className="italic text-[#D4B47C]">
                  Are You Hosting or Hiding?
                </span>
              </h2>

              <p className="mt-5 text-[15px] leading-[1.68] text-[#ABA59C] max-w-[52ch] mx-auto">
                Open a live multi-device room or offline tabletop night, or step
                straight inside with your host&apos;s room pass below.
              </p>

              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    parlorAudio.playFoley('brass');
                    onOpenPlayModal();
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] border border-[#E6A98A]/35 text-[#F7F2E8] font-mono text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors cursor-pointer whitespace-nowrap shadow-[0_12px_32px_rgba(166,28,38,0.42)]"
                >
                  <span>Play Now</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#F4D594]" aria-hidden="true" />
                </button>

                <form
                  onSubmit={handleJoinSubmit}
                  suppressHydrationWarning
                  className="w-full sm:w-auto sm:min-w-[320px] max-w-full flex items-stretch overflow-hidden border border-[#F0ECE4]/20 bg-[#070708]/90 focus-within:border-[#D4B47C]"
                >
                  <label htmlFor="closing-room-code" className="sr-only">
                    Enter 4-letter room code
                  </label>
                  <input
                    id="closing-room-code"
                    type="text"
                    value={roomCode}
                    suppressHydrationWarning
                    onChange={(e) => {
                      setRoomCode(sanitizeRoomCode(e.target.value));
                      if (codeError) setCodeError('');
                    }}
                    placeholder="ROOM CODE"
                    maxLength={4}
                    className="min-w-0 flex-1 px-3.5 sm:px-4 py-3.5 bg-transparent font-mono text-xs uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#F0ECE4] placeholder:text-[#746F68] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="shrink-0 px-4 sm:px-5 py-3.5 border-l border-[#F0ECE4]/16 font-mono text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#D4B47C] hover:bg-[#141418] hover:text-[#F0ECE4] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Enter Room
                  </button>
                </form>
              </div>

              {codeError && (
                <p
                  role="alert"
                  className="mt-3 font-mono text-[11px] text-[#E87C82]"
                >
                  {codeError}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 6B: Spiced-Up Broadsheet Footer with Sweeping Brass Colophon */}
      <footer className="bg-[#050506] text-[#98938B]">
        <div className="max-w-[1440px] mx-auto border-x border-[#F0ECE4]/10">
          <div className="px-6 sm:px-10 lg:px-14 py-14 grid grid-cols-1 md:grid-cols-12 gap-10 border-b border-[#F0ECE4]/10">
            {/* Brand Column */}
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-4">
                {/* Final Resting Cradle in Footer — the flying golden crest settles permanently here */}
                <span
                  data-tvs-dock="footer-crest"
                  data-tvs-kind="footer"
                  className="relative inline-flex items-center justify-center w-16 h-16 shrink-0 rounded-full border border-[#D4B47C]/25 bg-[#0A090C]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(242,202,118,0.28),transparent_70%)] blur-[4px]"
                  />
                  {showStaticFooterCrest && (
                    <img
                      src="/tvs-crest.png"
                      alt="The Velvet Syndicate crest"
                      referrerPolicy="no-referrer"
                      className="relative w-full h-full object-contain drop-shadow-[0_0_10px_rgba(242,202,118,0.45)] brightness-110"
                    />
                  )}
                </span>
                <div>
                  <p className="font-display text-base tracking-[0.16em] uppercase text-[#F0ECE4]">
                    The Velvet Syndicate
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]">
                    Est. After Dark · Private Members Only
                  </p>
                </div>
              </div>
              <p className="text-xs leading-[1.7] text-[#8E8A84] max-w-[38ch]">
                A theatrical social deduction platform engineered for live
                multi-device rooms and zero-signal tabletop nights.
              </p>
            </div>

            {/* Play Links */}
            <div className="md:col-span-2 space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                Play
              </p>
              <ul className="space-y-2.5 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={onOpenPlayModal}
                    className="hover:text-[#F0ECE4] transition-colors cursor-pointer"
                  >
                    Live Room
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onLaunchTabletop}
                    className="hover:text-[#F0ECE4] transition-colors cursor-pointer"
                  >
                    Tabletop Mode
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenPlayModal}
                    className="hover:text-[#F0ECE4] transition-colors cursor-pointer"
                  >
                    Join With Code
                  </button>
                </li>
              </ul>
            </div>

            {/* Reference Links */}
            <div className="md:col-span-2 space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                Reference
              </p>
              <ul className="space-y-2.5 text-xs">
                <li>
                  <a
                    href="#how-it-plays"
                    className="hover:text-[#F0ECE4] transition-colors"
                  >
                    How It Plays
                  </a>
                </li>
                <li>
                  <a
                    href="#dossiers"
                    className="hover:text-[#F0ECE4] transition-colors"
                  >
                    The Dossiers
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenRules}
                    className="hover:text-[#F0ECE4] transition-colors cursor-pointer"
                  >
                    Official Rules
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSearch}
                    className="hover:text-[#F0ECE4] transition-colors cursor-pointer"
                  >
                    Search Archive
                  </button>
                </li>
              </ul>
            </div>

            {/* Syndicate Meta & Actions */}
            <div className="md:col-span-3 space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                Syndicate Desk
              </p>
              <ul className="space-y-2.5 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      parlorAudio.playFoley('paper');
                      onOpenIssueModal();
                    }}
                    className="hover:text-[#F0ECE4] transition-colors cursor-pointer"
                  >
                    Report an Issue
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      parlorAudio.playFoley('gavel');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 text-[#D4B47C] hover:text-[#F0ECE4] transition-colors cursor-pointer"
                  >
                    <span>Pull Curtain to Top</span>
                    <ArrowUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Monumental Interactive Brass-Glint Broadsheet Colophon */}
          <div className="px-6 sm:px-10 lg:px-14 pt-10 pb-8 flex flex-col gap-6">
            <a
              href="#top"
              onClick={() => parlorAudio.playFoley('brass')}
              aria-label="Return to top of The Velvet Syndicate"
              className="brass-colophon-hover block text-center font-display text-[clamp(2.1rem,6.9vw,6.8rem)] leading-[0.9] tracking-[-0.03em] uppercase text-[#F0ECE4]/90 select-none transition-colors duration-300"
            >
              The Velvet Syndicate
            </a>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F0ECE4]/10 pt-5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#736E67]">
              <span>© 2026 The Velvet Syndicate</span>
              <span>An Invitation to Belong · A Temptation to Betray</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
