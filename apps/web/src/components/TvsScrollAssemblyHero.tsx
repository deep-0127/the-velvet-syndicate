'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { NoirThreeCanvas } from '@/components/NoirThreeCanvas';
import { VELVET_CREST_BLUR } from '@/lib/blurPlaceholders';
import { ArrowDown, ArrowRight, Flame } from 'lucide-react';

export function TvsScrollAssemblyHero() {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const [activeBeat, setActiveBeat] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [codeDigits, setCodeDigits] = useState(['', '', '', '']);
  const codeRefs = useRef<Array<HTMLInputElement | null>>([]);

  const handleCodeChange = (idx: number, raw: string) => {
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) {
      setCodeDigits((prev) => {
        const next = [...prev];
        next[idx] = '';
        return next;
      });
      return;
    }
    if (clean.length > 1) {
      const chars = clean.slice(0, 4).split('');
      setCodeDigits([chars[0] ?? '', chars[1] ?? '', chars[2] ?? '', chars[3] ?? '']);
      codeRefs.current[Math.min(3, chars.length)]?.focus();
      return;
    }
    setCodeDigits((prev) => {
      const next = [...prev];
      next[idx] = clean[0] ?? '';
      return next;
    });
    if (idx < 3) codeRefs.current[idx + 1]?.focus();
  };

  const handleCodeKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !codeDigits[idx] && idx > 0) {
      e.preventDefault();
      setCodeDigits((prev) => {
        const next = [...prev];
        next[idx - 1] = '';
        return next;
      });
      codeRefs.current[idx - 1]?.focus();
    } else if (e.key === 'Enter') {
      const joined = codeDigits.join('');
      router.push(joined.length === 4 ? `/join/${joined}` : '/join');
    }
  };

  const handleJoinSubmit = () => {
    const joined = codeDigits.join('');
    router.push(joined.length === 4 ? `/join/${joined}` : '/join');
  };

  const handleSkipToEnd = () => {
    const el = wrapperRef.current;
    if (!el) return;
    const endY = el.offsetTop + el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: Math.max(0, endY), behavior: 'smooth' });
  };

  // GSAP ScrollTrigger Pinned Sequence assembling the ACTUAL /logo.png:
  // Beat 1: Dagger (T) -> Beat 2: Twin Revolvers (V) -> Beat 3: Coiled Snake (S) -> Beat 4: Full Logo & Council Reveal
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setActiveBeat(4);
      scrollProgressRef.current = 1;
      return;
    }

    let ctx: gsap.Context | undefined;
    try {
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: '.tvs-pin-stage',
            start: 'top top',
            end: '+=2400',
            pin: true,
            scrub: 0.9,
            anticipatePin: 1,
            onUpdate: (self) => {
              const p = self.progress;
              scrollProgressRef.current = p;
              if (p < 0.08) setActiveBeat(0);
              else if (p < 0.36) setActiveBeat(1);
              else if (p < 0.64) setActiveBeat(2);
              else if (p < 0.84) setActiveBeat(3);
              else setActiveBeat(4);
            },
          },
        });

        // Initial states
        gsap.set('.tvs-layer-dagger', { y: -130, opacity: 0, scale: 0.92 });
        gsap.set('.tvs-layer-gun-left', { x: -130, y: 30, opacity: 0, rotate: -14 });
        gsap.set('.tvs-layer-gun-right', { x: 130, y: 30, opacity: 0, rotate: 14 });
        gsap.set('.tvs-snake-mask-stroke', { strokeDasharray: 1400, strokeDashoffset: 1400 });
        gsap.set('.tvs-layer-snake', { opacity: 0 });
        gsap.set('.tvs-crest-final', { opacity: 0, scale: 0.96 });
        gsap.set('.tvs-final-reveal', { opacity: 0, y: 24, pointerEvents: 'none' });
        gsap.set('.tvs-beat-1, .tvs-beat-2, .tvs-beat-3', { opacity: 0, y: 16 });

        // 0.00 -> 0.12: Fade out opening hook + part crimson velvet curtains
        tl.to('.tvs-opening-hook', { opacity: 0, y: -24, duration: 0.12, ease: 'power2.in' }, 0)
          .to('.tvs-curtain-left', { xPercent: -22, duration: 0.95, ease: 'none' }, 0)
          .to('.tvs-curtain-right', { xPercent: 22, duration: 0.95, ease: 'none' }, 0)

          // 0.08 -> 0.34: BEAT 1 — T (THE DAGGER from logo.png) descends
          .to(
            '.tvs-layer-dagger',
            { y: 0, opacity: 1, scale: 1, duration: 0.24, ease: 'power3.out' },
            0.08
          )
          .to('.tvs-beat-1', { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.12)
          .to('.tvs-beat-1', { opacity: 0, y: -12, duration: 0.08, ease: 'power2.in' }, 0.34)

          // 0.34 -> 0.62: BEAT 2 — V (THE TWIN REVOLVERS from logo.png) sweep in from both sides
          .to(
            '.tvs-layer-gun-left',
            { x: 0, y: 0, opacity: 1, rotate: 0, duration: 0.24, ease: 'power3.out' },
            0.35
          )
          .to(
            '.tvs-layer-gun-right',
            { x: 0, y: 0, opacity: 1, rotate: 0, duration: 0.24, ease: 'power3.out' },
            0.35
          )
          .to('.tvs-beat-2', { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.4)
          .to('.tvs-beat-2', { opacity: 0, y: -12, duration: 0.08, ease: 'power2.in' }, 0.62)

          // 0.62 -> 0.84: BEAT 3 — S (THE COILED SERPENT from logo.png) uncoils & reveals
          .to('.tvs-layer-snake', { opacity: 1, duration: 0.04 }, 0.62)
          .to(
            '.tvs-snake-mask-stroke',
            { strokeDashoffset: 0, duration: 0.22, ease: 'power2.inOut' },
            0.62
          )
          .to('.tvs-beat-3', { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out' }, 0.66)
          .to('.tvs-beat-3', { opacity: 0, y: -12, duration: 0.07, ease: 'power2.in' }, 0.83)

          // 0.84 -> 1.00: BEAT 4 — FULL OFFICIAL LOGO SCENE ILLUMINATES + TITLE & CTAs
          .to('.tvs-forge-flash', { opacity: 0.75, scale: 1.3, duration: 0.08 }, 0.83)
          .to('.tvs-forge-flash', { opacity: 0, scale: 1.6, duration: 0.12 }, 0.91)
          .to(
            '.tvs-crest-final',
            { opacity: 1, scale: 1, duration: 0.16, ease: 'power2.out' },
            0.84
          )
          .to(
            '.tvs-final-reveal',
            { opacity: 1, y: 0, pointerEvents: 'auto', duration: 0.15, ease: 'power3.out' },
            0.87
          );
      }, wrapperRef);
    } catch {
      setActiveBeat(4);
    }

    return () => {
      ctx?.revert();
    };
  }, []);

  const handleCrestPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 16, ry: nx * 16 });
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <section className="tvs-pin-stage relative w-full h-[100dvh] min-h-[640px] overflow-hidden bg-[#0E0A0A] flex flex-col items-center justify-center px-4">
        {/* 1. Living Three.js 3D Floating Cards & Candlelight Embers */}
        <NoirThreeCanvas scrollProgressRef={scrollProgressRef} />

        {/* 2. Atmospheric Overhead Spotlight + Parting Crimson Velvet Curtains */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_38%,rgba(232,192,140,0.14)_0%,rgba(126,25,27,0.22)_46%,rgba(10,7,7,0.92)_82%)] z-[1]"
        />
        <div
          aria-hidden="true"
          className="tvs-curtain-left pointer-events-none absolute inset-y-0 left-0 w-24 sm:w-44 bg-gradient-to-r from-[#4b0d10]/85 via-[#2a090b]/45 to-transparent z-[2]"
        />
        <div
          aria-hidden="true"
          className="tvs-curtain-right pointer-events-none absolute inset-y-0 right-0 w-24 sm:w-44 bg-gradient-to-l from-[#4b0d10]/85 via-[#2a090b]/45 to-transparent z-[2]"
        />

        {/* 3. Right-Edge Scroll Step Indicator (T -> V -> S -> CREST) */}
        <div
          aria-hidden="true"
          className="hidden sm:flex flex-col items-center gap-3 absolute right-6 top-1/2 -translate-y-1/2 z-20 font-mono-code text-[10px] tracking-widest"
        >
          {(
            [
              { beat: 1, label: 'T' },
              { beat: 2, label: 'V' },
              { beat: 3, label: 'S' },
              { beat: 4, label: '✦' },
            ] as const
          ).map((step) => {
            const active = activeBeat >= step.beat;
            return (
              <div key={step.label} className="flex items-center gap-2">
                <span className={active ? 'text-[#E8C08C] font-bold' : 'text-[#A68A88]/40'}>
                  {step.label}
                </span>
                <span
                  className={`w-1.5 h-5 rounded-full transition-colors duration-300 ${
                    active ? 'bg-[#E8C08C] shadow-[0_0_10px_rgba(232,192,140,0.65)]' : 'bg-white/10'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* 4. OPENING FRAME HOOK */}
        <div className="tvs-opening-hook absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#1F1A1A]/85 text-[#E8C08C] font-mono-code text-[10px] uppercase tracking-[0.24em] mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FFB3AE] animate-pulse" />
            <span>A GAME OF DECEIT · DECADENCE · DISTRUST</span>
          </div>
          <h2 className="font-display text-3xl sm:text-5xl md:text-6xl font-semibold tracking-[0.08em] text-[#EAE0E0] max-w-3xl leading-tight">
            Someone at this table is lying.
          </h2>
          <p className="font-serif-quote italic text-lg sm:text-2xl text-[#DEBFBD] mt-3 max-w-xl">
            Cold killings. Sharp allegations. Dark twists. Scroll to forge the crest.
          </p>
          <div className="mt-10 flex flex-col items-center gap-3 pointer-events-auto">
            <span className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.26em] text-[#E8C08C] animate-bounce">
              <ArrowDown className="w-3.5 h-3.5" /> Scroll to Reveal
            </span>
            <button
              type="button"
              onClick={handleSkipToEnd}
              className="text-[11px] font-mono-code uppercase tracking-[0.2em] text-[#A68A88] hover:text-[#EAE0E0] px-3 py-1.5 rounded-lg transition"
            >
              Skip intro →
            </button>
          </div>
        </div>

        {/* 5. CENTER STAGE: ACTUAL /logo.png LAYERED PIECE-BY-PIECE (DAGGER -> GUNS -> SNAKE -> FULL COUNCIL) */}
        <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-4xl">
          <div
            onPointerMove={handleCrestPointerMove}
            onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
            style={{ perspective: '900px' }}
            className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center"
          >
            {/* Forge Ignition Flash */}
            <div
              aria-hidden="true"
              className="tvs-forge-flash pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(255,221,179,0.85)_0%,rgba(126,25,27,0.45)_55%,transparent_75%)] opacity-0 blur-2xl"
            />

            <div
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transition: 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)',
              }}
              className="relative w-full h-full rounded-2xl overflow-hidden shadow-[0_24px_75px_rgba(0,0,0,0.9)]"
            >
              {/* LAYER 1: T — THE DAGGER FROM OFFICIAL LOGO */}
              <svg
                viewBox="0 0 1000 1000"
                className="tvs-layer-dagger absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <mask id="mask-dagger">
                    <rect width="1000" height="1000" fill="black" />
                    {/* Pommel + Grip */}
                    <rect x="455" y="100" width="90" height="165" rx="18" fill="white" />
                    {/* Crossguard */}
                    <path
                      d="M300 250 Q500 220 700 250 L685 335 Q500 305 315 335 Z"
                      fill="white"
                    />
                    {/* Vertical Stiletto Blade */}
                    <polygon points="462,320 538,320 520,850 500,885 480,850" fill="white" />
                  </mask>
                </defs>
                <image
                  href="/logo.png"
                  width="1000"
                  height="1000"
                  mask="url(#mask-dagger)"
                  preserveAspectRatio="xMidYMid slice"
                />
              </svg>

              {/* LAYER 2A: V — LEFT REVOLVER FROM OFFICIAL LOGO */}
              <svg
                viewBox="0 0 1000 1000"
                className="tvs-layer-gun-left absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <mask id="mask-gun-left">
                    <rect width="1000" height="1000" fill="black" />
                    <polygon points="190,320 390,320 495,745 435,765 200,450" fill="white" />
                  </mask>
                </defs>
                <image
                  href="/logo.png"
                  width="1000"
                  height="1000"
                  mask="url(#mask-gun-left)"
                  preserveAspectRatio="xMidYMid slice"
                />
              </svg>

              {/* LAYER 2B: V — RIGHT REVOLVER FROM OFFICIAL LOGO */}
              <svg
                viewBox="0 0 1000 1000"
                className="tvs-layer-gun-right absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <mask id="mask-gun-right">
                    <rect width="1000" height="1000" fill="black" />
                    <polygon points="610,320 810,320 800,450 565,765 505,745" fill="white" />
                  </mask>
                </defs>
                <image
                  href="/logo.png"
                  width="1000"
                  height="1000"
                  mask="url(#mask-gun-right)"
                  preserveAspectRatio="xMidYMid slice"
                />
              </svg>

              {/* LAYER 3: S — COILED GOLDEN SERPENT FROM OFFICIAL LOGO */}
              <svg
                viewBox="0 0 1000 1000"
                className="tvs-layer-snake absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <mask id="mask-snake">
                    <rect width="1000" height="1000" fill="black" />
                    <path
                      className="tvs-snake-mask-stroke"
                      d="M595 360 C540 315 415 335 425 430 C435 515 625 530 635 615 C645 700 445 725 390 655"
                      stroke="white"
                      strokeWidth="125"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </mask>
                </defs>
                <image
                  href="/logo.png"
                  width="1000"
                  height="1000"
                  mask="url(#mask-snake)"
                  preserveAspectRatio="xMidYMid slice"
                />
              </svg>

              {/* LAYER 4: FULL OFFICIAL LOGO SCENE (CURTAINS + SMOKE + COUNCIL AT TABLE) */}
              <div className="tvs-crest-final absolute inset-0 ring-1 ring-[#E8C08C]/45 rounded-2xl overflow-hidden">
                <Image
                  src="/logo.png"
                  alt="The Velvet Syndicate Official Crest"
                  width={320}
                  height={320}
                  priority
                  placeholder="blur"
                  blurDataURL={VELVET_CREST_BLUR}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* STORY BEAT CAPTIONS */}
          <div className="relative h-24 w-full max-w-xl mt-4 flex items-center justify-center text-center pointer-events-none">
            <div className="tvs-beat-1 absolute inset-0 flex flex-col items-center justify-center space-y-1">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.28em] text-[#E8C08C]">
                01 · THE DAGGER (T)
              </p>
              <p className="font-serif-quote italic text-xl sm:text-2xl text-[#EAE0E0]">
                Cold killings in the dark. One silent contract signed before sunrise.
              </p>
            </div>

            <div className="tvs-beat-2 absolute inset-0 flex flex-col items-center justify-center space-y-1">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.28em] text-[#FFB3AE]">
                02 · THE CROSSFIRE (V)
              </p>
              <p className="font-serif-quote italic text-xl sm:text-2xl text-[#EAE0E0]">
                Intense debates, sharp allegations, and one wrong vote that hands over the room.
              </p>
            </div>

            <div className="tvs-beat-3 absolute inset-0 flex flex-col items-center justify-center space-y-1">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.28em] text-[#E8C08C]">
                03 · THE SERPENT (S)
              </p>
              <p className="font-serif-quote italic text-xl sm:text-2xl text-[#EAE0E0]">
                Manipulation, poison, hidden alliances, and twists nobody saw coming.
              </p>
            </div>
          </div>

          {/* FINAL PAYOFF: MONUMENTAL TITLE + HOST & INLINE 4-BOX JOIN */}
          <div className="tvs-final-reveal -mt-20 flex flex-col items-center text-center space-y-4 w-full">
            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold uppercase tracking-[0.14em] text-[#EAE0E0] leading-[1.04] drop-shadow-[0_12px_30px_rgba(0,0,0,0.9)]">
              THE VELVET SYNDICATE
            </h1>
            <p className="font-serif-quote italic text-lg sm:text-2xl text-[#DEBFBD] max-w-xl">
              “An invitation to belong. A temptation to betray.”
            </p>

            <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <Link
                href="/grimoire"
                prefetch
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 min-h-[54px] rounded-full bg-[#7E191B] hover:bg-[#961F22] text-[#FFDDB3] text-xs font-semibold uppercase tracking-[0.2em] shadow-[0_12px_36px_rgba(126,25,27,0.65)] active:scale-[0.98] transition"
              >
                <Flame className="w-4 h-4 text-[#E8C08C]" />
                <span>Host a Game</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <div className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#1F1A1A]/95 px-3.5 py-2 rounded-full ring-1 ring-[#E8C08C]/20 shadow-xl">
                <span className="font-mono-code text-[11px] uppercase tracking-widest text-[#E8C08C] pl-1">
                  JOIN:
                </span>
                <div className="flex items-center gap-1.5">
                  {codeDigits.map((ch, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        codeRefs.current[idx] = el;
                      }}
                      type="text"
                      maxLength={4}
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                      autoCapitalize="characters"
                      aria-label={`Room code character ${idx + 1}`}
                      placeholder={['V', 'L', 'V', 'T'][idx]}
                      value={ch}
                      onChange={(e) => handleCodeChange(idx, e.target.value)}
                      onKeyDown={(e) => handleCodeKeyDown(idx, e)}
                      className="w-9 h-10 text-center font-mono-code text-base font-bold uppercase bg-[#110D0D] text-[#E8C08C] placeholder:text-[#A68A88]/30 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#E8C08C]"
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleJoinSubmit}
                  className="px-4 py-2 min-h-[40px] rounded-full bg-[#E8C08C] hover:bg-[#FFDDB3] text-[#291800] text-[11px] font-semibold uppercase tracking-wider active:scale-95 transition"
                >
                  Enter
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
