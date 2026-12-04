'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ROLE_LIST, type RoleDefinition, type RoleId } from '@velvet/engine';
import { ArrowRight, Menu, Search, X } from 'lucide-react';
import { playParlorSfx } from './ParlorAudioController';

interface BroadsheetHeaderProps {
  onSelectRoleFromSearch: (roleId: RoleId) => void;
  onOpenRules: () => void;
}

const RULE_ENTRIES = [
  {
    title: 'Phase I — The Secret Deal',
    summary: 'Every guest receives a private role with zero peeking. Scripts auto-balance for 4–20 players.',
    anchor: '#how-it-plays',
  },
  {
    title: 'Phase II — Midnight Resolution',
    summary: 'Night actions resolve in strict priority stages: Jail & Poison → Swaps & Frames → Defense → Kills → Investigations.',
    anchor: '#how-it-plays',
  },
  {
    title: 'Phase III — Dawn & The Trial',
    summary: 'The Midnight Gazette announces overnight casualties. Players debate, nominate, and vote Guilty, Innocent, or Abstain.',
    anchor: '#artifacts',
  },
  {
    title: 'Victory Conditions',
    summary: 'Town wins when all Syndicate & lethal Neutrals fall. Syndicate wins upon reaching living vote parity. Neutrals pursue secret goals.',
    anchor: '#dossiers',
  },
];

export function BroadsheetHeader({
  onSelectRoleFromSearch,
  onOpenRules,
}: BroadsheetHeaderProps) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K or '/' opens Search, Escape closes overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  const cleanCode = query.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const isRoomCode = cleanCode.length === 4;

  const matchedRoles = useMemo<RoleDefinition[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ROLE_LIST.slice(0, 8);
    return ROLE_LIST.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.faction.toLowerCase().includes(q) ||
        r.ability.toLowerCase().includes(q) ||
        r.tagline.toLowerCase().includes(q)
    ).slice(0, 10);
  }, [query]);

  const matchedRules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return RULE_ENTRIES;
    return RULE_ENTRIES.filter(
      (r) => r.title.toLowerCase().includes(q) || r.summary.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <>
      <header
        className={`sticky top-0 z-50 w-full transition-colors duration-200 ${
          scrolled
            ? 'bg-[#070708]/92 backdrop-blur-md border-b border-[#F0ECE4]/14'
            : 'bg-[#070708]/60 backdrop-blur-sm border-b border-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-14 md:h-[68px] flex items-center justify-between gap-8">
          {/* Zone 1 — Brand Mark (Left) */}
          <a
            href="#top"
            className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
          >
            <div className="w-[34px] h-[34px] rounded-[2px] border border-[#D4B47C]/35 overflow-hidden shrink-0">
              <Image
                src="/logo.png"
                alt="The Velvet Syndicate crest"
                width={34}
                height={34}
                priority
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-[#F0ECE4]">
              THE VELVET SYNDICATE
            </span>
          </a>

          {/* Zone 2 — Navigation Links (Center, desktop md+) */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-[13px] tracking-[0.06em] text-[#A8A39B]"
          >
            <a
              href="#how-it-plays"
              className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#F0ECE4] transition-colors duration-150 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-0 after:bg-[#D4B47C] hover:after:w-full after:transition-all after:duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
            >
              How It Plays
            </a>
            <a
              href="#dossiers"
              className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#F0ECE4] transition-colors duration-150 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-0 after:bg-[#D4B47C] hover:after:w-full after:transition-all after:duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
            >
              The Dossiers
            </a>
            <button
              type="button"
              onClick={() => {
                playParlorSfx('paper');
                onOpenRules();
              }}
              className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#F0ECE4] transition-colors duration-150 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-0 after:bg-[#D4B47C] hover:after:w-full after:transition-all after:duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
            >
              Rules
            </button>
          </nav>

          {/* Zone 3 — Search Trigger (Right) + Mobile Menu */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                playParlorSfx('click');
                setSearchOpen(true);
              }}
              className="inline-flex items-center gap-2.5 px-3 py-1.5 min-h-[38px] rounded-[2px] border border-[#F0ECE4]/14 hover:border-[#D4B47C]/50 text-[#A8A39B] hover:text-[#F0ECE4] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
              aria-label="Search roles, rules, or enter a room code"
            >
              <Search className="w-3.5 h-3.5 text-[#D4B47C]" />
              <span className="text-[12px] tracking-[0.06em]">Search</span>
              <kbd className="hidden sm:inline-block tabular-mono text-[10px] text-[#8E8A84] pl-1 border-l border-[#F0ECE4]/12">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-[2px] border border-[#F0ECE4]/14 text-[#F0ECE4] hover:border-[#D4B47C]/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Obsidian Broadsheet Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="fixed inset-0 z-[70] bg-[#070708] flex flex-col justify-between p-6"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#F0ECE4]/14">
            <span className="tabular-mono text-[11px] uppercase tracking-[0.22em] text-[#D4B47C]">
              INDEX · THE VELVET SYNDICATE
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="w-11 h-11 inline-flex items-center justify-center border border-[#F0ECE4]/18 text-[#F0ECE4]"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="divide-y divide-[#F0ECE4]/12 my-auto">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSearchOpen(true);
              }}
              className="w-full py-6 flex items-center justify-between text-left font-display text-3xl text-[#F0ECE4]"
            >
              <span>Search Archive</span>
              <Search className="w-5 h-5 text-[#D4B47C]" />
            </button>
            <a
              href="#how-it-plays"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-6 flex items-center justify-between font-display text-3xl text-[#F0ECE4]"
            >
              <span>How It Plays</span>
              <ArrowRight className="w-5 h-5 text-[#8E8A84]" />
            </a>
            <a
              href="#dossiers"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-6 flex items-center justify-between font-display text-3xl text-[#F0ECE4]"
            >
              <span>The Dossiers</span>
              <span className="tabular-mono text-xs text-[#D4B47C]">{ROLE_LIST.length} FILES</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenRules();
              }}
              className="w-full py-6 flex items-center justify-between text-left font-display text-3xl text-[#F0ECE4]"
            >
              <span>Rules Reference</span>
              <ArrowRight className="w-5 h-5 text-[#8E8A84]" />
            </button>
          </div>

          <div className="pt-4 border-t border-[#F0ECE4]/14 tabular-mono text-[11px] uppercase tracking-[0.18em] text-[#8E8A84]">
            4–20 GUESTS · LIVE QR OR OFFLINE TABLETOP
          </div>
        </div>
      )}

      {/* Instant Brutalist Search Overlay (Roles + Rules + Direct 4-Letter Room Code Jump) */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search roles, rules, or room code"
          className="fixed inset-0 z-[80] bg-[#070708]/88 backdrop-blur-md flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#0C0C0E] border border-[#F0ECE4]/18 rounded-[2px] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#F0ECE4]/14">
              <Search className="w-4 h-4 text-[#D4B47C] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && isRoomCode) {
                    setSearchOpen(false);
                    router.push(`/join/${cleanCode}`);
                  }
                }}
                placeholder={`Search ${ROLE_LIST.length} dossiers, rules, or type a 4-letter room code…`}
                className="w-full bg-transparent text-sm text-[#F0ECE4] placeholder:text-[#8E8A84] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="tabular-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8A84] hover:text-[#F0ECE4] px-2 py-1 border border-[#F0ECE4]/14"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[62vh] overflow-y-auto divide-y divide-[#F0ECE4]/10">
              {isRoomCode && (
                <button
                  type="button"
                  onClick={() => {
                    playParlorSfx('click');
                    setSearchOpen(false);
                    router.push(`/join/${cleanCode}`);
                  }}
                  className="w-full px-5 py-4 bg-[#A61C26]/18 hover:bg-[#A61C26]/28 flex items-center justify-between text-left transition-colors"
                >
                  <div>
                    <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                      DIRECT ROOM CODE JUMP
                    </p>
                    <p className="text-sm text-[#F0ECE4] mt-0.5">
                      Enter Live Room <span className="tabular-mono font-semibold text-[#D4B47C]">{cleanCode}</span>
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#F0ECE4]" />
                </button>
              )}

              <div className="px-5 py-2.5 bg-[#0A0A0C] tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]">
                THE DOSSIERS ({matchedRoles.length} SHOWN OF {ROLE_LIST.length})
              </div>
              {matchedRoles.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => {
                    playParlorSfx('paper');
                    setSearchOpen(false);
                    onSelectRoleFromSearch(role.id);
                    const el = document.getElementById('dossiers');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="w-full px-5 py-3.5 hover:bg-[#141417] flex items-center justify-between gap-4 text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F0ECE4]">{role.name}</p>
                    <p className="text-xs text-[#8E8A84] truncate mt-0.5">{role.tagline}</p>
                  </div>
                  <span className="tabular-mono text-[10px] uppercase tracking-[0.16em] text-[#D4B47C] shrink-0">
                    {role.faction} · TIER {role.tier}
                  </span>
                </button>
              ))}

              {matchedRules.length > 0 && (
                <>
                  <div className="px-5 py-2.5 bg-[#0A0A0C] tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]">
                    RULES &amp; MECHANICS
                  </div>
                  {matchedRules.map((rule) => (
                    <a
                      key={rule.title}
                      href={rule.anchor}
                      onClick={() => setSearchOpen(false)}
                      className="block px-5 py-3.5 hover:bg-[#141417] transition-colors"
                    >
                      <p className="text-sm text-[#F0ECE4]">{rule.title}</p>
                      <p className="text-xs text-[#8E8A84] mt-0.5">{rule.summary}</p>
                    </a>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

interface ChooseModeModalProps {
  open: boolean;
  onClose: () => void;
}

export function ChooseModeModal({ open, onClose }: ChooseModeModalProps) {
  const router = useRouter();
  const [code, setCode] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose Your Mode"
      className="fixed inset-0 z-[85] bg-[#070708]/90 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#0C0C0E] border border-[#F0ECE4]/18 rounded-[2px] overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-[#F0ECE4]/14">
          <div>
            <p className="tabular-mono text-[10px] uppercase tracking-[0.24em] text-[#D4B47C]">
              SELECT STAGING FORMAT
            </p>
            <h2 className="font-display text-2xl sm:text-3xl text-[#F0ECE4] mt-1">
              Choose Your Mode
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/16 text-[#A8A39B] hover:text-[#F0ECE4] hover:border-[#D4B47C]"
            aria-label="Close mode selector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#F0ECE4]/14">
          {/* Left — Live Room */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="tabular-mono text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
                01 / LIVE ROOM · MULTI-DEVICE
              </p>
              <h3 className="font-display text-2xl text-[#F0ECE4]">
                Every Guest on Their Own Phone
              </h3>
              <p className="text-sm text-[#A8A39B] leading-relaxed">
                Each guest plays on their own phone via QR or 4-letter code. Zero app download,
                zero signup for players, and server-enforced private dossiers.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  playParlorSfx('click');
                  onClose();
                  router.push('/room/host');
                }}
                className="w-full py-3.5 px-5 min-h-[48px] rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.18em] transition-colors"
              >
                Create Live Room
              </button>

              <div className="flex items-stretch border border-[#F0ECE4]/18 bg-[#070708]">
                <input
                  type="text"
                  value={clean}
                  maxLength={4}
                  autoCapitalize="characters"
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && clean.length === 4) {
                      onClose();
                      router.push(`/join/${clean}`);
                    }
                  }}
                  placeholder="4-LETTER CODE (E.G. VLVT)"
                  className="flex-1 bg-transparent px-4 py-3 tabular-mono text-xs uppercase tracking-[0.2em] text-[#F0ECE4] placeholder:text-[#8E8A84]/70 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    playParlorSfx('click');
                    onClose();
                    router.push(clean.length === 4 ? `/join/${clean}` : '/join');
                  }}
                  className="px-4 py-3 border-l border-[#F0ECE4]/18 hover:bg-[#161518] tabular-mono text-[11px] uppercase tracking-[0.16em] text-[#D4B47C] transition-colors"
                >
                  Join →
                </button>
              </div>
            </div>
          </div>

          {/* Right — Tabletop Mode */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="tabular-mono text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
                02 / TABLETOP MODE · SINGLE DEVICE
              </p>
              <h3 className="font-display text-2xl text-[#F0ECE4]">
                One Host Phone Runs the Table
              </h3>
              <p className="text-sm text-[#A8A39B] leading-relaxed">
                Pass one device for shoulder-safe role peeks, then guide spoken night phases,
                seating ring, and morning headlines completely offline.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                playParlorSfx('click');
                onClose();
                router.push('/grimoire');
              }}
              className="w-full py-3.5 px-5 min-h-[48px] rounded-[2px] border border-[#D4B47C]/55 hover:bg-[#D4B47C] text-[#F0ECE4] hover:text-[#070708] text-xs font-semibold uppercase tracking-[0.18em] transition-colors"
            >
              Launch Tabletop Host
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RulesReferenceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rules Reference"
      className="fixed inset-0 z-[85] bg-[#070708]/90 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#0C0C0E] border border-[#F0ECE4]/18 rounded-[2px] overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F0ECE4]/14">
          <div>
            <p className="tabular-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
              HOUSE RULES · 4–20 GUESTS
            </p>
            <h2 className="font-display text-2xl text-[#F0ECE4] mt-1">
              How The Velvet Syndicate Plays
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/16 text-[#A8A39B] hover:text-[#F0ECE4]"
            aria-label="Close rules"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-[#F0ECE4]/12">
          {RULE_ENTRIES.map((item, idx) => (
            <div key={item.title} className="px-6 py-5 space-y-1.5">
              <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                0{idx + 1}
              </p>
              <h3 className="font-display text-xl text-[#F0ECE4]">{item.title}</h3>
              <p className="text-sm text-[#A8A39B] leading-relaxed">{item.summary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
