'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { playParlorSfx } from './ParlorAudioController';

const ACTS = [
  {
    num: '01',
    title: 'The Secret Deal',
    copy: 'Guests receive private roles in total secrecy — zero peeking, zero host slip-ups, and scripts auto-balanced for your exact headcount.',
    image: '/noir/act-01-deal.jpg',
    alt: 'Candlelit linen role card on dark felt beside a whiskey glass',
    schematic: (
      <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
        <circle cx="160" cy="100" r="68" fill="none" stroke="#D4B47C" strokeWidth="0.75" strokeDasharray="3 4" opacity="0.6" />
        <circle cx="160" cy="100" r="24" fill="none" stroke="#D4B47C" strokeWidth="0.75" opacity="0.5" />
        <line x1="160" y1="22" x2="160" y2="178" stroke="#D4B47C" strokeWidth="0.5" opacity="0.3" />
        <line x1="82" y1="100" x2="238" y2="100" stroke="#D4B47C" strokeWidth="0.5" opacity="0.3" />
      </svg>
    ),
  },
  {
    num: '02',
    title: 'Midnight Actions',
    copy: 'While the room falls silent, killers strike, doctors shield, investigators probe, and tricksters bend the truth — resolved automatically without math errors.',
    image: '/noir/act-02-midnight.jpg',
    alt: 'Vintage revolvers and dagger suspended under a single warm beam in smoke',
    schematic: (
      <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
        <path d="M 48 156 A 112 112 0 0 1 272 156" fill="none" stroke="#D4B47C" strokeWidth="0.75" opacity="0.65" />
        <path d="M 76 156 A 84 84 0 0 1 244 156" fill="none" stroke="#F0ECE4" strokeWidth="0.5" strokeDasharray="2 4" opacity="0.35" />
        {[64, 112, 160, 208, 256].map((x, idx) => (
          <circle
            key={x}
            cx={x}
            cy={idx === 2 ? 52 : idx === 1 || idx === 3 ? 74 : 118}
            r="3.5"
            fill="#070708"
            stroke="#D4B47C"
            strokeWidth="0.9"
          />
        ))}
      </svg>
    ),
  },
  {
    num: '03',
    title: 'Dawn & The Trial',
    copy: 'Morning headlines reveal who survived the night. Debate, accuse, call a vote, and expose the Syndicate before they outnumber the room.',
    image: '/noir/act-03-dawn.jpg',
    alt: 'Cool dawn light reaching an unfolded Midnight Gazette broadsheet on a dark table',
    schematic: (
      <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
        <rect x="44" y="28" width="232" height="144" fill="none" stroke="#D4B47C" strokeWidth="0.75" opacity="0.55" />
        <line x1="44" y1="50" x2="276" y2="50" stroke="#D4B47C" strokeWidth="0.75" opacity="0.55" />
        <line x1="160" y1="50" x2="160" y2="172" stroke="#F0ECE4" strokeWidth="0.45" opacity="0.35" />
      </svg>
    ),
  },
];

export function HowItPlaysSection() {
  const router = useRouter();
  const [activeMode, setActiveMode] = useState<'live' | 'tabletop'>('live');
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [roomCode, setRoomCode] = useState('');

  const cleanCode = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);

  return (
    <section id="how-it-plays" className="w-full bg-[#070708] border-b border-[#F0ECE4]/12">
      <div className="max-w-[1440px] mx-auto lg:border-x border-[#F0ECE4]/12">
        {/* Part A — 3-Act Midnight Loop Masthead */}
        <div className="px-6 lg:px-14 py-14 lg:py-20 border-b border-[#F0ECE4]/12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7 space-y-2.5">
            <p className="tabular-mono text-[11px] uppercase tracking-[0.24em] text-[#D4B47C]">
              ACT STRUCTURE · 4–20 GUESTS
            </p>
            <h2 className="font-display headline-balance text-[clamp(2.4rem,4.5vw,4.25rem)] text-[#F0ECE4] leading-[0.96] tracking-[-0.025em]">
              How Midnight <span className="italic text-[#D4B47C]">Unfolds</span>
            </h2>
          </div>
          <p className="lg:col-span-5 text-[15px] leading-[1.68] text-[#A8A39B]">
            Every round cycles through secret deals, silent midnight moves, and razor-edge daytime
            trials — automated so first-time guests and veteran hosts never lose tension.
          </p>
        </div>

        {/* 3-Column Broadsheet Chronicle Grid with Real 35mm Noir Photography */}
        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#F0ECE4]/12">
          {ACTS.map((act) => (
            <article key={act.num} className="group p-6 lg:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-6">
                <div className="relative aspect-[16/10] border border-[#F0ECE4]/16 overflow-hidden bg-[#09090B]">
                  <div
                    data-parallax-plate
                    className="absolute -inset-y-8 inset-x-0 will-change-transform"
                  >
                    <Image
                      src={act.image}
                      alt={act.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="object-cover scale-105 transition-transform duration-700 ease-out group-hover:scale-[1.1]"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070708]/85 via-[#070708]/25 to-transparent" />
                  <div className="absolute inset-0 pointer-events-none opacity-80">
                    {act.schematic}
                  </div>
                  <span className="absolute top-3 left-3 px-2 py-0.5 bg-[#070708]/75 border border-[#D4B47C]/35 tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                    ACT {act.num}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-4xl text-[#D4B47C]/85">{act.num}</span>
                    <h3 className="font-display text-2xl sm:text-3xl text-[#F0ECE4]">{act.title}</h3>
                  </div>
                  <p className="text-sm leading-[1.7] text-[#A8A39B]">{act.copy}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Part B — Two Ways to Stage the Room (Interactive Switcher) */}
        <div className="border-t border-[#F0ECE4]/12">
          <div className="grid grid-cols-2 divide-x divide-[#F0ECE4]/12" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'live'}
              onClick={() => {
                playParlorSfx('click');
                setActiveMode('live');
              }}
              className={`py-6 px-5 lg:px-14 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C] ${
                activeMode === 'live'
                  ? 'border-t-2 border-t-[#D4B47C] bg-[#0E0E10] text-[#F0ECE4]'
                  : 'border-t-2 border-t-transparent bg-[#070708] hover:bg-[#0B0B0D] text-[#8E8A84]'
              }`}
            >
              <p className="tabular-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                01 / LIVE ROOM
              </p>
              <p className="text-xs sm:text-sm mt-1 text-[#A8A39B]">
                Multi-Device · Phones + QR Code
              </p>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'tabletop'}
              onClick={() => {
                playParlorSfx('click');
                setActiveMode('tabletop');
              }}
              className={`py-6 px-5 lg:px-14 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C] ${
                activeMode === 'tabletop'
                  ? 'border-t-2 border-t-[#D4B47C] bg-[#0E0E10] text-[#F0ECE4]'
                  : 'border-t-2 border-t-transparent bg-[#070708] hover:bg-[#0B0B0D] text-[#8E8A84]'
              }`}
            >
              <p className="tabular-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                02 / TABLETOP MODE
              </p>
              <p className="text-xs sm:text-sm mt-1 text-[#A8A39B]">
                Single Device · Host Grimoire &amp; Offline
              </p>
            </button>
          </div>

          {/* Active Mode Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch border-t border-[#F0ECE4]/12 bg-[#0E0E10]">
            <div className="lg:col-span-6 p-6 lg:p-14 flex flex-col justify-between gap-8 lg:border-r border-[#F0ECE4]/12">
              {activeMode === 'live' ? (
                <>
                  <div className="space-y-4">
                    <p className="tabular-mono text-[11px] uppercase tracking-[0.22em] text-[#D4B47C]">
                      QR ENTRY · SERVER-ENFORCED PRIVACY
                    </p>
                    <h3 className="font-display headline-balance text-3xl sm:text-4xl text-[#F0ECE4] leading-[1.04]">
                      Every Guest Holds a Secret on Their Own Phone.
                    </h3>
                    <p className="text-[15px] leading-[1.7] text-[#A8A39B]">
                      Guests scan one QR code or type a 4-letter Room Code — zero app downloads,
                      zero accounts required. Private dossiers, silent midnight targets, and live
                      trial ballots synchronize across 4 to 20 phones in real time.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          playParlorSfx('click');
                          router.push('/room/host');
                        }}
                        className="px-7 py-3.5 min-h-[48px] rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.18em] transition-colors"
                      >
                        Create Live Room
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playParlorSfx('click');
                          setShowJoinInput((v) => !v);
                        }}
                        className="px-6 py-3.5 min-h-[48px] rounded-[2px] border border-[#F0ECE4]/20 hover:border-[#D4B47C] text-[#F0ECE4] text-xs font-medium uppercase tracking-[0.16em] transition-colors"
                      >
                        Join with Room Code
                      </button>
                    </div>

                    {showJoinInput && (
                      <div className="flex items-stretch max-w-sm border border-[#D4B47C]/45 bg-[#070708]">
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
                          placeholder="ENTER 4-LETTER CODE"
                          className="flex-1 bg-transparent px-4 py-3 tabular-mono text-xs uppercase tracking-[0.2em] text-[#F0ECE4] placeholder:text-[#8E8A84] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            router.push(cleanCode.length === 4 ? `/join/${cleanCode}` : '/join')
                          }
                          className="px-4 py-3 border-l border-[#D4B47C]/45 text-[#D4B47C] hover:bg-[#D4B47C] hover:text-[#070708] tabular-mono text-[11px] uppercase tracking-[0.16em] transition-colors"
                        >
                          Enter →
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-4">
                    <p className="tabular-mono text-[11px] uppercase tracking-[0.22em] text-[#D4B47C]">
                      SINGLE HOST DEVICE · WORKS OFFLINE
                    </p>
                    <h3 className="font-display headline-balance text-3xl sm:text-4xl text-[#F0ECE4] leading-[1.04]">
                      One Device. One Candlelit Table. Zero Signal Needed.
                    </h3>
                    <p className="text-[15px] leading-[1.7] text-[#A8A39B]">
                      Run the entire party from one phone or tablet. Pass for shoulder-safe
                      dossier reveals, then lead spoken night phases with cast-aware narrator
                      scripts, a live seating ring, and instant undo controls.
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        playParlorSfx('click');
                        router.push('/grimoire');
                      }}
                      className="px-7 py-3.5 min-h-[48px] rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.18em] transition-colors"
                    >
                      Launch Tabletop Host
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Right — Atmospheric Noir Plate + Brass Blueprint Overlay */}
            <div className="lg:col-span-6 p-6 lg:p-12 bg-[#09090B] flex items-center justify-center relative overflow-hidden min-h-[340px]">
              <div
                data-parallax-plate
                className="pointer-events-none absolute -inset-y-12 inset-x-0 will-change-transform"
              >
                <Image
                  src={activeMode === 'live' ? '/noir/triptych-night.jpg' : '/noir/closing-table.jpg'}
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover opacity-30 scale-105"
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(7,7,8,0.45)_0%,rgba(7,7,8,0.92)_82%)]"
              />
              {activeMode === 'live' ? (
                <svg viewBox="0 0 440 280" className="relative z-10 w-full max-w-[440px]" aria-label="Live Room circular table schematic">
                  <circle cx="220" cy="140" r="108" fill="none" stroke="#D4B47C" strokeWidth="0.85" strokeDasharray="4 4" opacity="0.75" />
                  {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg, idx) => {
                    const rad = (deg * Math.PI) / 180;
                    const x = 220 + Math.cos(rad) * 108;
                    const y = 140 + Math.sin(rad) * 108;
                    return (
                      <g key={deg}>
                        <line x1="220" y1="140" x2={x} y2={y} stroke="#D4B47C" strokeWidth="0.55" opacity="0.35" />
                        <rect x={x - 7} y={y - 11} width="14" height="22" rx="1" fill="#070708" stroke={idx % 3 === 0 ? '#A61C26' : '#D4B47C'} strokeWidth="1" />
                      </g>
                    );
                  })}
                  <rect x="164" y="98" width="112" height="84" fill="#0C0C0E" fillOpacity="0.92" stroke="#D4B47C" strokeWidth="1" />
                  <rect x="172" y="106" width="96" height="68" fill="none" stroke="#F0ECE4" strokeWidth="0.4" opacity="0.3" />
                  <text x="220" y="132" textAnchor="middle" fill="#8E8A84" fontSize="8" fontFamily="monospace" letterSpacing="2">
                    ROOM PASS
                  </text>
                  <text x="220" y="156" textAnchor="middle" fill="#F0ECE4" fontSize="20" fontFamily="monospace" letterSpacing="5">
                    VLVT
                  </text>
                </svg>
              ) : (
                <svg viewBox="0 0 440 280" className="relative z-10 w-full max-w-[440px]" aria-label="Tabletop Host Grimoire seating schematic">
                  <circle cx="220" cy="140" r="106" fill="none" stroke="#D4B47C" strokeWidth="0.9" opacity="0.8" />
                  <circle cx="220" cy="140" r="76" fill="none" stroke="#F0ECE4" strokeWidth="0.45" strokeDasharray="2 4" opacity="0.35" />
                  {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, idx) => {
                    const rad = (deg * Math.PI) / 180;
                    const x = 220 + Math.cos(rad) * 106;
                    const y = 140 + Math.sin(rad) * 106;
                    return (
                      <g key={deg}>
                        <circle cx={x} cy={y} r="10" fill="#070708" stroke={idx === 2 || idx === 7 ? '#A61C26' : '#D4B47C'} strokeWidth="0.9" />
                        <text x={x} y={y + 3} textAnchor="middle" fill="#F0ECE4" fontSize="7" fontFamily="monospace">
                          {String(idx + 1).padStart(2, '0')}
                        </text>
                      </g>
                    );
                  })}
                  <rect x="172" y="106" width="96" height="68" fill="#0C0C0E" fillOpacity="0.92" stroke="#D4B47C" strokeWidth="1" />
                  <line x1="220" y1="106" x2="220" y2="174" stroke="#D4B47C" strokeWidth="0.6" opacity="0.6" />
                  <text x="220" y="136" textAnchor="middle" fill="#D4B47C" fontSize="8" fontFamily="monospace" letterSpacing="2">
                    HOST GRIMOIRE
                  </text>
                  <text x="220" y="154" textAnchor="middle" fill="#8E8A84" fontSize="7" fontFamily="monospace">
                    OFFLINE · 1 DEVICE
                  </text>
                </svg>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
