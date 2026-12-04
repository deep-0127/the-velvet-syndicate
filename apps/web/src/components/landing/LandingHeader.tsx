'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Menu, Search, X } from 'lucide-react';
import { isCrestPoppedFromHeader } from '@/lib/crestFlight';

interface LandingHeaderProps {
  onOpenSearch: () => void;
  onOpenRules: () => void;
}

export function LandingHeader({ onOpenSearch, onOpenRules }: LandingHeaderProps) {
  const prefersReduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [crestPopped, setCrestPopped] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopShortcut, setDesktopShortcut] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setCrestPopped(!prefersReduced && isCrestPoppedFromHeader(y));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [prefersReduced]);

  useEffect(() => {
    // Only attach a keyboard shortcut badge on non-touch desktop environments
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (isCoarsePointer) {
      setDesktopShortcut(null);
      return;
    }
    const platform =
      (typeof navigator !== 'undefined' &&
        (navigator.platform || navigator.userAgent)) ||
      '';
    setDesktopShortcut(/Mac|iPhone|iPad|iPod/i.test(platform) ? '⌘K' : 'Ctrl K');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showStaticHeaderCrest = !mounted || Boolean(prefersReduced);

  return (
    <>
      <header
        data-crest-popped={String(crestPopped)}
        className={`sticky top-0 z-40 h-[78px] sm:h-[88px] md:h-[96px] w-full transition-colors duration-200 ${
          scrolled
            ? 'bg-[#070708]/95 backdrop-blur-md border-b border-[#D4B47C]/22'
            : 'bg-[#070708]/90 border-b border-[#F0ECE4]/12'
        }`}
      >
        <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-6 lg:px-10 flex items-center justify-between gap-2 sm:gap-4 md:gap-8 overflow-hidden">
          {/* Zone 1: Living Crest Cradle + Brand Wordmark */}
          <a
            href="#top"
            data-testid="header-brand-title"
            className="group relative flex items-center flex-1 md:flex-initial md:shrink-0 min-w-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
          >
            {/* Header Crest Dock: collapses smoothly once the living gold crest pops off on scroll */}
            <span
              data-tvs-dock="header-crest"
              data-tvs-kind="header"
              data-tvs-active={String(!crestPopped)}
              className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                crestPopped
                  ? 'w-0 h-0 mr-0 opacity-0'
                  : 'w-[42px] h-[42px] sm:w-[66px] sm:h-[66px] md:w-[74px] md:h-[74px] mr-2 sm:mr-3.5 opacity-100'
              }`}
            >
              {showStaticHeaderCrest && (
                <img
                  src="/tvs-crest.png"
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain drop-shadow-[0_4px_14px_rgba(242,202,118,0.45)] brightness-110"
                />
              )}
            </span>

            <span className="flex flex-col leading-none min-w-0">
              <span className="font-display text-[clamp(11px,3.3vw,14px)] sm:text-[18px] md:text-[20px] font-semibold tracking-[0.07em] sm:tracking-[0.14em] uppercase whitespace-nowrap text-[#F0ECE4] group-hover:text-[#D4B47C] transition-colors">
                The Velvet Syndicate
              </span>
              <span className="hidden sm:block mt-1 font-mono text-[9px] md:text-[10px] uppercase tracking-[0.26em] text-[#8E8A84]">
                Private Edition
              </span>
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8 text-[13px] tracking-[0.06em] text-[#A8A39B]"
          >
            <a
              href="#how-it-plays"
              className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#F0ECE4] transition-colors after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1px] after:bg-[#D4B47C] after:scale-x-0 hover:after:scale-x-100 after:origin-left after:transition-transform after:duration-200"
            >
              How It Plays
            </a>
            <a
              href="#dossiers"
              className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#F0ECE4] transition-colors after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1px] after:bg-[#D4B47C] after:scale-x-0 hover:after:scale-x-100 after:origin-left after:transition-transform after:duration-200"
            >
              The Dossiers
            </a>
            <button
              type="button"
              onClick={onOpenRules}
              className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#F0ECE4] transition-colors cursor-pointer after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1px] after:bg-[#D4B47C] after:scale-x-0 hover:after:scale-x-100 after:origin-left after:transition-transform after:duration-200"
            >
              Rules
            </button>
          </nav>

          {/* Zone 3: Single Clean Utility Action (Search) */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search roles, rules, or room code"
              className="inline-flex items-center justify-center gap-2.5 w-8 h-8 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-[2px] border border-[#F0ECE4]/16 hover:border-[#D4B47C]/55 bg-[#0D0D0F] hover:bg-[#131316] text-xs text-[#E4DFD6] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
            >
              <Search className="w-3.5 h-3.5 text-[#D4B47C]" aria-hidden="true" />
              <span className="hidden sm:inline tracking-[0.06em]">Search</span>
              {desktopShortcut && (
                <span className="hidden lg:inline font-mono text-[10px] text-[#8E8A84] pl-1 border-l border-[#F0ECE4]/14">
                  {desktopShortcut}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-[2px] border border-[#F0ECE4]/16 text-[#F0ECE4] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Broadsheet Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 top-[78px] z-[60] bg-[#070708] border-t border-[#F0ECE4]/12 md:hidden flex flex-col justify-between p-6"
        >
          <nav className="divide-y divide-[#F0ECE4]/12 border-b border-[#F0ECE4]/12">
            <a
              href="#how-it-plays"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between py-5 font-display text-2xl text-[#F0ECE4]"
            >
              <span>How It Plays</span>
              <span className="font-mono text-xs text-[#D4B47C]">01</span>
            </a>
            <a
              href="#dossiers"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between py-5 font-display text-2xl text-[#F0ECE4]"
            >
              <span>The Dossiers</span>
              <span className="font-mono text-xs text-[#D4B47C]">02</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenRules();
              }}
              className="w-full flex items-center justify-between py-5 font-display text-2xl text-[#F0ECE4] text-left cursor-pointer"
            >
              <span>Rules</span>
              <span className="font-mono text-xs text-[#D4B47C]">03</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSearch();
              }}
              className="w-full flex items-center justify-between py-5 font-display text-2xl text-[#F0ECE4] text-left cursor-pointer"
            >
              <span>Search Archive</span>
              <span className="font-mono text-xs text-[#D4B47C]">04</span>
            </button>
          </nav>

          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8E8A84]">
            The Velvet Syndicate · Private Edition
          </p>
        </div>
      )}
    </>
  );
}
