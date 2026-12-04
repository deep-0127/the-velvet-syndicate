'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ROLE_LIST } from '@velvet/engine';
import { X } from 'lucide-react';
import { playParlorSfx } from './ParlorAudioController';

interface InvitationFooterProps {
  onOpenPlayNow: () => void;
  onOpenRules: () => void;
}

export function InvitationFooter({ onOpenPlayNow, onOpenRules }: InvitationFooterProps) {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);
  const [roomCode, setRoomCode] = useState('');
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueText, setIssueText] = useState('');
  const [issueSent, setIssueSent] = useState(false);

  const cleanCode = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);

  const handleFoilMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--fx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--fy', `${e.clientY - rect.top}px`);
  };

  return (
    <>
      {/* ── SECTION 6A: THE EMBOSSED CLUB INVITATION CARD (Interactive Brass Foil Sweep) ── */}
      <section className="w-full bg-[#070708] border-b border-[#F0ECE4]/12 py-20 lg:py-28 px-6 lg:px-10">
        <div
          ref={cardRef}
          onPointerMove={handleFoilMove}
          style={
            {
              '--fx': '50%',
              '--fy': '50%',
            } as React.CSSProperties
          }
          className="relative max-w-[1160px] mx-auto bg-[#0B0B0D] double-rule-frame p-8 sm:p-14 lg:p-20 overflow-hidden text-center"
        >
          {/* Full-bleed candlelit supper table plate with deep scroll parallax */}
          <div data-parallax-plate className="pointer-events-none absolute -inset-y-12 inset-x-0 will-change-transform">
            <Image
              src="/noir/closing-table.jpg"
              alt=""
              fill
              sizes="(max-width: 1200px) 100vw, 1160px"
              className="object-cover scale-115 opacity-32"
            />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070708]/80 via-[#070708]/58 to-[#070708]/92"
          />
          {/* Cursor-driven metallic brass candlelight foil sweep */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(520px circle at var(--fx) var(--fy), rgba(212, 180, 124, 0.18), rgba(166, 28, 38, 0.06) 45%, transparent 72%)',
            }}
          />

          <div data-parallax-float className="relative z-10 max-w-2xl mx-auto space-y-6 will-change-transform">
            <p className="tabular-mono text-[11px] uppercase tracking-[0.26em] text-[#D4B47C]">
              CLOSING DISPATCH · NO DOWNLOADS · 4–20 GUESTS
            </p>

            <h2 className="font-display headline-balance text-[clamp(2.2rem,4.5vw,4rem)] leading-[1.0] text-[#F0ECE4]">
              The Table Is Set.{' '}
              <span className="italic text-[#D4B47C]">Are You Hosting or Hiding?</span>
            </h2>

            <p className="text-[15px] leading-[1.65] text-[#A8A39B] max-w-[46ch] mx-auto">
              Open a Live Room for every phone at the party, or run the entire night offline from a
              single host device.
            </p>

            {/* Commanding Split CTA Pair: Play Now + Inline 4-Letter Code Shortcut */}
            <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-xl mx-auto">
              <button
                type="button"
                onClick={() => {
                  playParlorSfx('gavel');
                  onOpenPlayNow();
                }}
                className="px-8 py-4 min-h-[52px] rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.18em] transition-all active:scale-[0.98]"
              >
                Play Now
              </button>

              <div className="flex items-stretch border border-[#D4B47C]/40 bg-[#070708] min-h-[52px]">
                <input
                  type="text"
                  value={cleanCode}
                  maxLength={4}
                  autoCapitalize="characters"
                  onChange={(e) => setRoomCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && cleanCode.length === 4) {
                      router.push(`/join/${cleanCode}`);
                    }
                  }}
                  placeholder="ROOM CODE"
                  aria-label="Enter 4-letter room code"
                  className="w-36 bg-transparent px-4 tabular-mono text-xs uppercase tracking-[0.24em] text-[#F0ECE4] placeholder:text-[#8E8A84] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    playParlorSfx('click');
                    router.push(cleanCode.length === 4 ? `/join/${cleanCode}` : '/join');
                  }}
                  className="px-4 border-l border-[#D4B47C]/40 text-[#D4B47C] hover:bg-[#D4B47C] hover:text-[#070708] tabular-mono text-[11px] uppercase tracking-[0.16em] transition-colors"
                >
                  Join →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 6B: QUIET BROADSHEET FOOTER ── */}
      <footer className="w-full bg-[#070708] pb-safe">
        <div className="max-w-[1440px] mx-auto lg:border-x border-[#F0ECE4]/12 px-6 lg:px-14 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-3">
              <div className="w-10 h-10 rounded-[2px] border border-[#D4B47C]/35 overflow-hidden">
                <Image
                  src="/logo.png"
                  alt="The Velvet Syndicate crest"
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-display text-sm uppercase tracking-[0.16em] text-[#F0ECE4]">
                THE VELVET SYNDICATE
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#8E8A84] max-w-xs">
              A nocturnal social deduction experience engineered for live tables of 4 to 20 guests.
            </p>
            <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]">
              EDITION IV · {ROLE_LIST.length} BALANCED ROLES · © {new Date().getFullYear()}
            </p>
          </div>

          {/* Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs">
            <div className="space-y-3">
              <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                PLAY
              </p>
              <ul className="space-y-2.5 text-[#A8A39B]">
                <li>
                  <button
                    type="button"
                    onClick={() => router.push('/room/host')}
                    className="hover:text-[#F0ECE4] transition-colors"
                  >
                    Live Room
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => router.push('/grimoire')}
                    className="hover:text-[#F0ECE4] transition-colors"
                  >
                    Tabletop Mode
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => router.push('/join')}
                    className="hover:text-[#F0ECE4] transition-colors"
                  >
                    Join Room
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                REFERENCE
              </p>
              <ul className="space-y-2.5 text-[#A8A39B]">
                <li>
                  <a href="#dossiers" className="hover:text-[#F0ECE4] transition-colors">
                    The Dossiers
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenRules}
                    className="hover:text-[#F0ECE4] transition-colors"
                  >
                    Rules
                  </button>
                </li>
                <li>
                  <a href="#how-it-plays" className="hover:text-[#F0ECE4] transition-colors">
                    How It Plays
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                META
              </p>
              <ul className="space-y-2.5 text-[#A8A39B]">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setIssueSent(false);
                      setIssueOpen(true);
                    }}
                    className="hover:text-[#F0ECE4] transition-colors"
                  >
                    Report an Issue
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenPlayNow}
                    className="hover:text-[#F0ECE4] transition-colors"
                  >
                    Host Sign In
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>

      {/* Clean Brutalist Issue Report Modal */}
      {issueOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report an issue"
          className="fixed inset-0 z-[85] bg-[#070708]/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIssueOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0C0C0E] border border-[#F0ECE4]/18 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <p className="tabular-mono text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
                REPORT AN ISSUE
              </p>
              <button
                type="button"
                onClick={() => setIssueOpen(false)}
                className="text-[#8E8A84] hover:text-[#F0ECE4]"
                aria-label="Close issue form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {issueSent ? (
              <p className="text-sm text-[#F0ECE4] py-4">
                Noted in the dispatch log. Thank you for flagging it.
              </p>
            ) : (
              <>
                <textarea
                  rows={4}
                  value={issueText}
                  onChange={(e) => setIssueText(e.target.value)}
                  placeholder="Describe the bug or suggestion…"
                  className="w-full bg-[#070708] border border-[#F0ECE4]/16 p-3 text-sm text-[#F0ECE4] placeholder:text-[#8E8A84] focus:outline-none focus:border-[#D4B47C]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!issueText.trim()) return;
                    setIssueSent(true);
                    setIssueText('');
                  }}
                  className="w-full py-3 bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.18em]"
                >
                  Submit Dispatch
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
