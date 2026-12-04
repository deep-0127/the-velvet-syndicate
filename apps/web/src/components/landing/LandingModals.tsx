'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { ROLE_LIST, type Faction, type RoleDefinition } from '@velvet/engine';
import {
  filterRoles,
  formatTierRoman,
  getFactionAccent,
  getFactionLabel,
  getRoleStillPlate,
  isValidRoomCode,
  LANDING_RULES_CHAPTERS,
  sanitizeRoomCode,
} from '@/lib/landingData';
import { parlorAudio } from '@/lib/parlorAudio';
import { RoleIcon } from './RoleIcon';
import { SyndicateHoloCard } from './SyndicateHoloCard';

let bodyScrollLockCount = 0;
let savedBodyOverflow = '';

function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    if (bodyScrollLockCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    bodyScrollLockCount += 1;
    return () => {
      bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1);
      if (bodyScrollLockCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
      }
    };
  }, [locked]);
}

interface FloatingRoleCardModalProps {
  role: RoleDefinition | null;
  list: RoleDefinition[];
  onClose: () => void;
  onSelectRole: (role: RoleDefinition) => void;
  onOpenDetailedDossier: (role: RoleDefinition, list: RoleDefinition[]) => void;
}

export function FloatingRoleCardModal({
  role,
  list,
  onClose,
  onSelectRole,
  onOpenDetailedDossier,
}: FloatingRoleCardModalProps) {
  const [flipped, setFlipped] = useState(false);
  useBodyScrollLock(Boolean(role));

  useEffect(() => {
    setFlipped(false);
  }, [role?.id]);

  useEffect(() => {
    if (!role) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && list.length > 1) {
        const idx = list.findIndex((r) => r.id === role.id);
        const nextRole = list[(idx + 1) % list.length];
        if (nextRole) onSelectRole(nextRole);
      }
      if (e.key === 'ArrowLeft' && list.length > 1) {
        const idx = list.findIndex((r) => r.id === role.id);
        const prevRole = list[(idx - 1 + list.length) % list.length];
        if (prevRole) onSelectRole(prevRole);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [role, list, onClose, onSelectRole]);

  if (!role) return null;

  const globalIdx = Math.max(1, ROLE_LIST.findIndex((r) => r.id === role.id) + 1);
  const listIdx = Math.max(0, list.findIndex((r) => r.id === role.id));
  const accent = getFactionAccent(role.faction);

  const goPrev = () => {
    parlorAudio.playFoley('paper');
    const prevRole = list[(listIdx - 1 + list.length) % list.length];
    if (prevRole) onSelectRole(prevRole);
  };

  const goNext = () => {
    parlorAudio.playFoley('paper');
    const nextRole = list[(listIdx + 1) % list.length];
    if (nextRole) onSelectRole(nextRole);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="floating-role-card-title"
      data-testid="floating-role-card-modal"
      className="fixed inset-0 z-[60] bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <h2 id="floating-role-card-title" className="sr-only">
        {role.name}
      </h2>

      {/* Subtle Floating Close Button in Top-Right Viewport Corner */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close floating role card"
        className="fixed top-3 right-3 sm:top-5 sm:right-5 z-[61] w-10 h-10 rounded-full border border-[#D4B47C]/45 bg-[#0A090D]/90 hover:border-[#D4B47C] hover:bg-[#141219] text-[#D4B47C] hover:text-[#F0ECE4] inline-flex items-center justify-center transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>

      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex flex-col items-center my-auto w-full max-w-[340px] sm:max-w-[420px] py-10 sm:py-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {/* Warm Candlelight Glow Floating Behind the Pure Card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[340px] h-[380px] sm:h-[440px] rounded-full blur-3xl opacity-35"
          style={{
            background: `radial-gradient(circle, ${accent}66 0%, rgba(212,180,124,0.22) 48%, transparent 74%)`,
          }}
        />

        {/* Pure Unboxed Floating Holographic Card (Identical to Hero Card) */}
        <div className="relative z-10 w-full">
          <SyndicateHoloCard
            role={role}
            dossierIndex={globalIdx}
            totalRoles={ROLE_LIST.length}
            flipped={flipped}
            onToggleFlip={() => {
              parlorAudio.playFoley('paper');
              setFlipped((f) => !f);
            }}
          />
        </div>

        {/* Single-Line Navigation + Flip Row, Followed by Primary Detailed Dossier Action */}
        <div className="relative z-10 mt-3 flex flex-col items-center gap-2.5 w-full max-w-[300px] sm:max-w-[320px]">
          <div
            data-testid="floating-card-nav-row"
            className="flex flex-nowrap items-center justify-center gap-2 w-full"
          >
            {list.length > 1 && (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous role card"
                className="shrink-0 w-10 h-10 rounded-[2px] border border-[#F0ECE4]/22 hover:border-[#D4B47C] bg-[#0A090D]/85 text-[#C8C2B8] hover:text-[#F0ECE4] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('paper');
                setFlipped((f) => !f);
              }}
              className="flex-1 min-w-0 h-10 inline-flex items-center justify-center gap-1.5 px-4 rounded-[2px] border border-[#F0ECE4]/22 hover:border-[#D4B47C] bg-[#0A090D]/85 font-mono text-[10px] sm:text-[10.5px] uppercase tracking-[0.15em] text-[#E4DFD6] hover:text-[#F0ECE4] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 text-[#D4B47C] shrink-0" aria-hidden="true" />
              <span>{flipped ? 'Front Plate' : 'Flip Card'}</span>
            </button>

            {list.length > 1 && (
              <button
                type="button"
                onClick={goNext}
                aria-label="Next role card"
                className="shrink-0 w-10 h-10 rounded-[2px] border border-[#F0ECE4]/22 hover:border-[#D4B47C] bg-[#0A090D]/85 text-[#C8C2B8] hover:text-[#F0ECE4] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            data-testid="open-detailed-dossier-btn"
            onClick={() => {
              parlorAudio.playFoley('paper');
              onOpenDetailedDossier(role, list);
            }}
            className="w-full h-10 inline-flex items-center justify-center gap-2 px-5 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] font-mono text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.16em] shadow-[0_8px_24px_rgba(166,28,38,0.45)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Open Detailed Dossier</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

interface PlayModeModalProps {
  open: boolean;
  initialIntent?: 'join' | 'host';
  onClose: () => void;
  onLaunchLiveHost: () => void;
  onJoinRoomCode: (code: string) => void;
  onLaunchTabletop: () => void;
}

export function PlayModeModal({
  open,
  initialIntent = 'host',
  onClose,
  onLaunchLiveHost,
  onJoinRoomCode,
  onLaunchTabletop,
}: PlayModeModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    if (initialIntent === 'join') {
      window.setTimeout(() => {
        document.getElementById('modal-room-code')?.focus();
      }, 30);
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, initialIntent, onClose]);

  if (!open) return null;

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeRoomCode(code);
    if (!isValidRoomCode(cleaned)) {
      setError('Enter a 4-character room code (letters or numbers).');
      return;
    }
    setError('');
    parlorAudio.playFoley('brass');
    onJoinRoomCode(cleaned);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="play-mode-title"
      data-testid="play-mode-modal"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-[#0B0B0D] border border-[#D4B47C]/45 shadow-[0_32px_90px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Pinned Header Bar — Always Reachable on Mobile & Desktop */}
        <div className="shrink-0 px-4 sm:px-8 py-3.5 sm:py-5 border-b border-[#F0ECE4]/12 flex items-center justify-between gap-3 bg-[#08080A]">
          <div className="min-w-0">
            <p className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
              <span className="hidden sm:inline">The Velvet Syndicate · </span>Choose Your Mode
            </p>
            <h2
              id="play-mode-title"
              className="mt-0.5 sm:mt-1 font-display text-xl sm:text-3xl leading-tight text-[#F0ECE4]"
            >
              How Are You Staging Tonight?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mode selector"
            className="shrink-0 w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center border border-[#F0ECE4]/20 hover:border-[#D4B47C] text-[#A8A39B] hover:text-[#F0ECE4] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Mode Body — Fits Mobile Cleanly with Zero Cut-Off */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#F0ECE4]/12">
          {/* Live Multi-Device Room */}
          <div className="p-4 sm:p-7 lg:p-8 flex flex-col justify-between gap-4 sm:gap-6 bg-[#0D0D10]">
            <div>
              <p className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                01 · Live Room (Multi-Device)
              </p>
              <h3 className="mt-1.5 sm:mt-2 font-display text-xl sm:text-2xl leading-snug text-[#F0ECE4]">
                Every Guest on Their Own Phone
              </h3>
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm leading-relaxed text-[#A8A39B]">
                Share a QR code or 4-letter Room Code. Zero downloads, zero
                guest signups, strictly private roles, and real-time midnight
                actions.
              </p>
            </div>

            <div className="space-y-3.5 sm:space-y-4">
              <button
                type="button"
                onClick={() => {
                  parlorAudio.playFoley('brass');
                  onLaunchLiveHost();
                  onClose();
                }}
                className="w-full py-3 sm:py-3.5 px-5 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.18em] transition-colors cursor-pointer"
              >
                Create Live Room
              </button>

              <form
                onSubmit={handleJoin}
                suppressHydrationWarning
                className="space-y-1.5 sm:space-y-2"
              >
                <label
                  htmlFor="modal-room-code"
                  className="block font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.18em] text-[#98938B]"
                >
                  Or Join an Existing Room
                </label>
                <div className="flex items-stretch border border-[#F0ECE4]/18 bg-[#070708] focus-within:border-[#D4B47C]">
                  <input
                    id="modal-room-code"
                    type="text"
                    value={code}
                    suppressHydrationWarning
                    onChange={(e) => {
                      setCode(sanitizeRoomCode(e.target.value));
                      if (error) setError('');
                    }}
                    placeholder="4-LETTER CODE"
                    maxLength={4}
                    className="flex-1 min-w-0 px-3 sm:px-3.5 py-2.5 sm:py-3 bg-transparent font-mono text-xs uppercase tracking-[0.2em] text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3.5 sm:px-4 py-2.5 sm:py-3 border-l border-[#F0ECE4]/16 font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.16em] text-[#D4B47C] hover:bg-[#141418] hover:text-[#F0ECE4] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Join Room
                  </button>
                </div>
                {error && (
                  <p role="alert" className="font-mono text-[11px] text-[#E87C82]">
                    {error}
                  </p>
                )}
              </form>
            </div>
          </div>

          {/* Offline Tabletop Mode */}
          <div className="p-4 sm:p-7 lg:p-8 flex flex-col justify-between gap-4 sm:gap-6 bg-[#09090B]">
            <div>
              <p className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                02 · Tabletop Mode (Single Device)
              </p>
              <h3 className="mt-1.5 sm:mt-2 font-display text-xl sm:text-2xl leading-snug text-[#F0ECE4]">
                One Host Device. Zero Signal Needed.
              </h3>
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm leading-relaxed text-[#A8A39B]">
                Run a 4 to 20 guest party from one phone or tablet. Pass-and-play
                shoulder-safe reveals, spoken narrator scripts, live Velvet Table
                seating ring, and instant Undo/Rewind.
              </p>
            </div>

            <div className="space-y-3">
              <ul className="space-y-1 sm:space-y-1.5 font-mono text-[10.5px] sm:text-[11px] text-[#98938B] border-t border-[#F0ECE4]/10 pt-3 sm:pt-4">
                <li>· Saved local rosters &amp; custom house rules</li>
                <li>· Works completely offline</li>
                <li>· Auto-balanced scripts in one tap</li>
              </ul>

              <button
                type="button"
                onClick={() => {
                  parlorAudio.playFoley('brass');
                  onLaunchTabletop();
                  onClose();
                }}
                className="w-full py-3 sm:py-3.5 px-5 rounded-[2px] border border-[#D4B47C]/65 hover:bg-[#D4B47C] text-[#F0ECE4] hover:text-[#070708] text-xs font-semibold uppercase tracking-[0.18em] transition-colors cursor-pointer"
              >
                Launch Tabletop Host
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectRole: (role: RoleDefinition) => void;
  onOpenRules: () => void;
  onJoinRoomCode: (code: string) => void;
}

export function CommandSearchModal({
  open,
  onClose,
  onSelectRole,
  onOpenRules,
  onJoinRoomCode,
}: CommandSearchModalProps) {
  const [query, setQuery] = useState('');
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const roleMatches = useMemo(
    () => filterRoles(ROLE_LIST, { query }).slice(0, 8),
    [query]
  );

  const ruleMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANDING_RULES_CHAPTERS;
    return LANDING_RULES_CHAPTERS.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.entries.some(
          (e) =>
            e.label.toLowerCase().includes(q) ||
            e.detail.toLowerCase().includes(q)
        )
    );
  }, [query]);

  const trimmedCode = sanitizeRoomCode(query);
  const looksLikeRoomCode =
    query.trim().length === 4 && isValidRoomCode(trimmedCode);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search The Velvet Syndicate archive"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-start justify-center pt-4 sm:pt-[10vh] p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[calc(100dvh-2rem)] sm:max-h-[78dvh] flex flex-col bg-[#0B0B0D] border border-[#D4B47C]/45 shadow-[0_32px_90px_rgba(0,0,0,0.92)] overflow-hidden">
        <div className="shrink-0 flex items-center gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#F0ECE4]/14">
          <Search className="w-4 h-4 text-[#D4B47C] shrink-0" aria-hidden="true" />
          <label htmlFor="global-archive-search" className="sr-only">
            Search roles, abilities, rules, or enter a 4-letter room code
          </label>
          <input
            id="global-archive-search"
            autoFocus
            type="text"
            value={query}
            suppressHydrationWarning
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 39 roles, rules, or 4-letter Room Code..."
            className="flex-1 min-w-0 bg-transparent text-sm text-[#F0ECE4] placeholder:text-[#78726B] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="shrink-0 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#98938B] hover:text-[#F0ECE4] border border-[#F0ECE4]/14 cursor-pointer"
          >
            Esc
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[#F0ECE4]/10">
          {looksLikeRoomCode && (
            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('brass');
                onJoinRoomCode(trimmedCode);
                onClose();
              }}
              className="w-full px-4 sm:px-5 py-3.5 sm:py-4 text-left bg-[#161214] hover:bg-[#1E1618] flex items-center justify-between transition-colors cursor-pointer"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                  Direct Room Jump
                </p>
                <p className="mt-1 text-sm text-[#F0ECE4]">
                  Join Live Room <span className="font-mono font-semibold">{trimmedCode}</span>
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#D4B47C]" />
            </button>
          )}

          {/* Role Matches */}
          <div>
            <p className="px-4 sm:px-5 py-2.5 bg-[#08080A] font-mono text-[10px] uppercase tracking-[0.2em] text-[#98938B]">
              The Dossiers ({roleMatches.length} shown)
            </p>
            {roleMatches.length === 0 ? (
              <p className="px-4 sm:px-5 py-4 text-xs text-[#8E8A84]">
                No matching roles found.
              </p>
            ) : (
              <div className="divide-y divide-[#F0ECE4]/8">
                {roleMatches.map((role) => {
                  const accent = getFactionAccent(role.faction);
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        onSelectRole(role);
                        onClose();
                      }}
                      className="w-full px-4 sm:px-5 py-3 sm:py-3.5 text-left hover:bg-[#131317] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-10 h-11 rounded-[2px] border overflow-hidden shrink-0 bg-[#070709]"
                          style={{
                            borderColor: `${accent}70`,
                          }}
                        >
                          <img
                            src={getRoleStillPlate(role)}
                            alt={`${role.name} cinema portrait`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="font-display text-base sm:text-lg leading-tight text-[#F0ECE4]">
                            {role.name}
                          </p>
                          <p className="text-xs leading-snug text-[#98938B] mt-0.5">{role.tagline}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.14em] text-[#D4B47C] whitespace-nowrap shrink-0">
                        {role.faction} · T{formatTierRoman(role.tier)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Rules Matches */}
          {ruleMatches.length > 0 && (
            <div>
              <p className="px-4 sm:px-5 py-2.5 bg-[#08080A] font-mono text-[10px] uppercase tracking-[0.2em] text-[#98938B]">
                Official Rules
              </p>
              <div className="divide-y divide-[#F0ECE4]/8">
                {ruleMatches.map((chap) => (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => {
                      parlorAudio.playFoley('paper');
                      onOpenRules();
                      onClose();
                    }}
                    className="w-full px-4 sm:px-5 py-3 sm:py-3.5 text-left hover:bg-[#131317] flex items-center justify-between gap-4 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F0ECE4]">
                        {chap.index}. {chap.title}
                      </p>
                      <p className="text-xs leading-relaxed text-[#98938B] mt-0.5">
                        {chap.summary}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#D4B47C] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface CaseFileModalProps {
  role: RoleDefinition | null;
  list: RoleDefinition[];
  onClose: () => void;
  onSelectRole: (role: RoleDefinition) => void;
}

export function CaseFileModal({
  role,
  list,
  onClose,
  onSelectRole,
}: CaseFileModalProps) {
  const [flipped, setFlipped] = useState(false);
  useBodyScrollLock(Boolean(role));

  useEffect(() => {
    setFlipped(false);
  }, [role?.id]);

  useEffect(() => {
    if (!role) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && list.length > 1) {
        const idx = list.findIndex((r) => r.id === role.id);
        const nextRole = list[(idx + 1) % list.length];
        if (nextRole) onSelectRole(nextRole);
      }
      if (e.key === 'ArrowLeft' && list.length > 1) {
        const idx = list.findIndex((r) => r.id === role.id);
        const prevRole = list[(idx - 1 + list.length) % list.length];
        if (prevRole) onSelectRole(prevRole);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [role, list, onClose, onSelectRole]);

  if (!role) return null;

  const globalIdx = Math.max(1, ROLE_LIST.findIndex((r) => r.id === role.id) + 1);
  const listIdx = Math.max(0, list.findIndex((r) => r.id === role.id));
  const accent = getFactionAccent(role.faction);

  const goPrev = () => {
    parlorAudio.playFoley('paper');
    const prevRole = list[(listIdx - 1 + list.length) % list.length];
    if (prevRole) onSelectRole(prevRole);
  };
  const goNext = () => {
    parlorAudio.playFoley('paper');
    const nextRole = list[(listIdx + 1) % list.length];
    if (nextRole) onSelectRole(nextRole);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-file-title"
      data-testid="case-file-modal"
      className="fixed inset-0 z-[60] bg-black/84 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-[#0B0B0D] border border-[#D4B47C]/45 shadow-[0_32px_90px_rgba(0,0,0,0.92)] overflow-hidden">
        <div
          aria-hidden="true"
          className="hidden sm:block casebook-pages absolute inset-y-0 right-0 w-[8px] opacity-60 pointer-events-none"
        />

        {/* Pinned Top Case File Bar */}
        <div className="shrink-0 px-4 sm:px-8 py-3.5 sm:py-4 border-b border-[#F0ECE4]/12 flex items-center justify-between gap-3 bg-[#08080A]">
          <p className="font-mono text-[9px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.18em] text-[#D4B47C] tabular-nums">
            Case File #{String(globalIdx).padStart(2, '0')} ·{' '}
            {getFactionLabel(role.faction)} · Tier {formatTierRoman(role.tier)}
          </p>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {list.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous dossier"
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 border border-[#F0ECE4]/16 hover:border-[#D4B47C] font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8C2B8] hover:text-[#F0ECE4] cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span className="hidden sm:inline">Prev</span>
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next dossier"
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 border border-[#F0ECE4]/16 hover:border-[#D4B47C] font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8C2B8] hover:text-[#F0ECE4] cursor-pointer"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close case file"
              className="w-9 h-9 inline-flex items-center justify-center border border-[#F0ECE4]/16 hover:border-[#D4B47C] text-[#A8A39B] hover:text-[#F0ECE4] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Case File Spread */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 p-4 sm:p-8 bg-[#09090B] lg:border-r border-[#F0ECE4]/12 flex flex-col justify-between gap-5">
            <SyndicateHoloCard
              role={role}
              dossierIndex={globalIdx}
              totalRoles={ROLE_LIST.length}
              flipped={flipped}
              onToggleFlip={() => {
                parlorAudio.playFoley('paper');
                setFlipped((f) => !f);
              }}
              compact
            />

            <dl className="grid grid-cols-2 border border-[#F0ECE4]/14 divide-x divide-y divide-[#F0ECE4]/12 font-mono tabular-nums">
              <div className="p-3">
                <dt className="text-[9.5px] uppercase tracking-[0.18em] text-[#8E8A84]">
                  Night Priority
                </dt>
                <dd className="mt-1 text-xs sm:text-sm text-[#F0ECE4]">
                  {role.nightPriority === 0 ? 'Daytime / Passive' : `Stage ${role.nightPriority}`}
                </dd>
              </div>
              <div className="p-3">
                <dt className="text-[9.5px] uppercase tracking-[0.18em] text-[#8E8A84]">
                  Passive Defense
                </dt>
                <dd className="mt-1 text-xs sm:text-sm text-[#F0ECE4]">Tier {role.passiveDefense}</dd>
              </div>
              <div className="p-3">
                <dt className="text-[9.5px] uppercase tracking-[0.18em] text-[#8E8A84]">
                  Physical Visitor
                </dt>
                <dd className="mt-1 text-xs sm:text-sm text-[#F0ECE4]">
                  {role.isPhysicalVisitor ? 'Leaves Home' : 'Stays Indoors'}
                </dd>
              </div>
              <div className="p-3">
                <dt className="text-[9.5px] uppercase tracking-[0.18em] text-[#8E8A84]">
                  Balance Weight
                </dt>
                <dd className="mt-1 text-xs sm:text-sm text-[#D4B47C]">
                  {role.powerWeight > 0 ? '+' : ''}
                  {role.powerWeight.toFixed(1)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7 p-4 sm:p-9 space-y-5 sm:space-y-6">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <span
                className="relative w-14 h-16 sm:w-16 sm:h-[72px] rounded-[2px] border overflow-hidden shrink-0 mt-0.5 bg-[#070709]"
                style={{
                  borderColor: `${accent}78`,
                }}
              >
                <img
                  src={getRoleStillPlate(role)}
                  alt={`${role.name} cinema portrait`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                <span
                  className="absolute bottom-1 right-1 w-5 h-5 rounded-[2px] bg-[#070709]/90 border flex items-center justify-center"
                  style={{
                    borderColor: `${accent}75`,
                    color: accent,
                  }}
                >
                  <RoleIcon emblem={role.emblem} className="w-3 h-3" />
                </span>
              </span>
              <div className="min-w-0">
                <h2
                  id="case-file-title"
                  className="font-display text-2xl sm:text-4xl text-[#F0ECE4]"
                >
                  {role.name}
                </h2>
                <p className="mt-1 font-display italic text-lg sm:text-xl text-[#CFC8BC]">
                  “{role.tagline}”
                </p>
              </div>
            </div>

            <div className="pt-4 sm:pt-5 border-t border-[#F0ECE4]/12">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                01 · Ability &amp; Mandate
              </p>
              <p className="mt-2 text-sm leading-[1.7] text-[#E4DFD6]">{role.ability}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 pt-4 sm:pt-5 border-t border-[#F0ECE4]/12">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                  02 · How to Bluff
                </p>
                <p className="mt-2 text-xs leading-[1.7] text-[#B8B2A8]">
                  {role.howToBluff}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                  03 · How to Counter
                </p>
                <p className="mt-2 text-xs leading-[1.7] text-[#B8B2A8]">
                  {role.howToCounter}
                </p>
              </div>
            </div>

            <div className="pt-4 sm:pt-5 border-t border-[#F0ECE4]/12">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
                04 · Special Rulings &amp; Interactions
              </p>
              <ol className="mt-3 space-y-2.5">
                {role.edgeCases.map((edge, idx) => (
                  <li
                    key={edge}
                    className="flex items-baseline gap-3 text-xs leading-[1.65] text-[#CFC8BC]"
                  >
                    <span className="font-mono text-[10px] text-[#98938B] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{edge}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  useBodyScrollLock(open);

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
      aria-labelledby="rules-modal-title"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[86dvh] flex flex-col bg-[#0B0B0D] border border-[#D4B47C]/45 shadow-[0_32px_90px_rgba(0,0,0,0.92)] overflow-hidden">
        <div className="shrink-0 px-4 sm:px-8 py-4 sm:py-5 border-b border-[#F0ECE4]/12 flex items-center justify-between gap-3 bg-[#08080A]">
          <div>
            <p className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
              House Protocol · Official Rulebook
            </p>
            <h2
              id="rules-modal-title"
              className="mt-1 font-display text-xl sm:text-3xl text-[#F0ECE4]"
            >
              Official House Rules
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules manual"
            className="shrink-0 w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center border border-[#F0ECE4]/16 hover:border-[#D4B47C] text-[#A8A39B] hover:text-[#F0ECE4] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[#F0ECE4]/12">
          {LANDING_RULES_CHAPTERS.map((chap) => (
            <section key={chap.id} className="p-4 sm:p-8 space-y-3.5 sm:space-y-4">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#D4B47C] tabular-nums">
                  {chap.index}.
                </span>
                <h3 className="font-display text-xl sm:text-2xl text-[#F0ECE4]">
                  {chap.title}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#A8A39B] max-w-[65ch]">
                {chap.summary}
              </p>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 pt-1">
                {chap.entries.map((entry) => (
                  <div
                    key={entry.label}
                    className="p-3.5 sm:p-4 bg-[#08080A] border border-[#F0ECE4]/12"
                  >
                    <dt className="font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.14em] text-[#D4B47C]">
                      {entry.label}
                    </dt>
                    <dd className="mt-1.5 text-xs leading-relaxed text-[#CFC8BC]">
                      {entry.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

interface IssueReportModalProps {
  open: boolean;
  onClose: () => void;
}

export function IssueReportModal({ open, onClose }: IssueReportModalProps) {
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (summary.trim().length < 4) {
      setError('Please enter a short summary of the issue.');
      return;
    }
    setError('');
    parlorAudio.playFoley('brass');
    setSubmitted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-modal-title"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain bg-[#0B0B0D] border border-[#D4B47C]/45 p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#F0ECE4]/12 pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
              Syndicate Desk · Spoiler-Safe Report
            </p>
            <h2
              id="issue-modal-title"
              className="mt-1 font-display text-2xl text-[#F0ECE4]"
            >
              Report an Issue
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close issue reporter"
            className="shrink-0 w-9 h-9 inline-flex items-center justify-center border border-[#F0ECE4]/16 text-[#A8A39B] hover:text-[#F0ECE4] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-10 h-10 mx-auto border border-[#D4B47C] flex items-center justify-center text-[#D4B47C]">
              <Check className="w-5 h-5" />
            </div>
            <p className="font-display text-xl text-[#F0ECE4]">
              Dispatched to the Syndicate Desk
            </p>
            <p className="text-xs text-[#A8A39B]">
              Thank you. Your note has been recorded without exposing any active
              game secrets.
            </p>
            <button
              type="button"
              onClick={() => {
                setSummary('');
                setDetails('');
                setSubmitted(false);
                onClose();
              }}
              className="px-6 py-2.5 bg-[#D4B47C] text-[#070708] font-mono text-[11px] font-semibold uppercase tracking-[0.16em] cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            suppressHydrationWarning
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="issue-summary"
                className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#98938B]"
              >
                Summary
              </label>
              <input
                id="issue-summary"
                type="text"
                value={summary}
                suppressHydrationWarning
                onChange={(e) => {
                  setSummary(e.target.value);
                  if (error) setError('');
                }}
                placeholder="What went sideways?"
                className="mt-1.5 w-full px-3.5 py-2.5 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] text-sm text-[#F0ECE4] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="issue-details"
                className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#98938B]"
              >
                Details (Optional)
              </label>
              <textarea
                id="issue-details"
                rows={3}
                value={details}
                suppressHydrationWarning
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Steps to reproduce, device, or role interaction..."
                className="mt-1.5 w-full px-3.5 py-2.5 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] text-sm text-[#F0ECE4] focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="font-mono text-[11px] text-[#E87C82]">
                {error}
              </p>
            )}

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 border border-[#F0ECE4]/16 font-mono text-[11px] uppercase tracking-[0.16em] text-[#A8A39B] hover:text-[#F0ECE4] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#A61C26] hover:bg-[#C42430] font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F0ECE4] cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

interface SuspectArchiveModalProps {
  open: boolean;
  initialFaction: Faction | 'all';
  paused?: boolean;
  onClose: () => void;
  onOpenFloatingCard: (role: RoleDefinition, list: RoleDefinition[]) => void;
}

export function SuspectArchiveModal({
  open,
  initialFaction,
  paused = false,
  onClose,
  onOpenFloatingCard,
}: SuspectArchiveModalProps) {
  const [selectedFaction, setSelectedFaction] = useState<Faction | 'all'>(initialFaction);
  const [selectedTier, setSelectedTier] = useState<1 | 2 | 3 | 'all'>('all');
  const [query, setQuery] = useState('');

  useBodyScrollLock(open);

  useEffect(() => {
    if (open) {
      setSelectedFaction(initialFaction);
      setSelectedTier('all');
      setQuery('');
    }
  }, [open, initialFaction]);

  useEffect(() => {
    if (!open || paused) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, paused, onClose]);

  const filteredRoles = useMemo(
    () =>
      filterRoles(ROLE_LIST, {
        faction: selectedFaction,
        tier: selectedTier,
        query,
      }),
    [selectedFaction, selectedTier, query]
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="suspect-archive-title"
      data-testid="suspect-archive-modal"
      className="fixed inset-0 z-50 bg-black/86 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-6xl max-h-[calc(100dvh-1.25rem)] sm:max-h-[90dvh] flex flex-col bg-[#0B0B0D] border border-[#D4B47C]/45 shadow-[0_32px_90px_rgba(0,0,0,0.94)] overflow-hidden">
        {/* Pinned Header Bar */}
        <div className="shrink-0 px-4 sm:px-8 py-3.5 sm:py-5 border-b border-[#F0ECE4]/12 flex items-center justify-between gap-3 bg-[#08080A]">
          <div className="min-w-0">
            <p className="font-mono text-[9.5px] sm:text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
              The Velvet Syndicate · Complete Archive
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h2
                id="suspect-archive-title"
                className="font-display text-xl sm:text-3xl leading-tight text-[#F0ECE4]"
              >
                All Suspect Dossiers
              </h2>
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#8E8A84] tabular-nums">
                Showing {filteredRoles.length} of {ROLE_LIST.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close suspect archive"
            className="shrink-0 w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/20 hover:border-[#D4B47C] text-[#A8A39B] hover:text-[#F0ECE4] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pinned Search & Filter Toolbar */}
        <div className="shrink-0 px-4 sm:px-8 py-3.5 border-b border-[#F0ECE4]/12 bg-[#0A0A0D] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-3.5 h-3.5 text-[#D4B47C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="archive-modal-search" className="sr-only">
              Filter dossiers by name, ability, or bluff
            </label>
            <input
              id="archive-modal-search"
              type="text"
              value={query}
              suppressHydrationWarning
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 39 roles by name, ability, or bluff..."
              className="w-full pl-9 pr-4 py-2 bg-[#070708] border border-[#F0ECE4]/16 focus:border-[#D4B47C] rounded-[2px] text-xs text-[#F0ECE4] placeholder:text-[#746F68] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-[#070708] p-1 border border-[#F0ECE4]/12">
              {(['all', 'town', 'syndicate', 'neutral'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    parlorAudio.playFoley('brass');
                    setSelectedFaction(f);
                  }}
                  className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap ${
                    selectedFaction === f
                      ? 'bg-[#D4B47C] text-[#070708] font-semibold'
                      : 'text-[#98938B] hover:text-[#F0ECE4]'
                  }`}
                >
                  {f === 'all' ? 'All Factions' : f}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-[#070708] p-1 border border-[#F0ECE4]/12">
              {(['all', 1, 2, 3] as const).map((t) => (
                <button
                  key={String(t)}
                  type="button"
                  onClick={() => {
                    parlorAudio.playFoley('brass');
                    setSelectedTier(t);
                  }}
                  className={`px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap ${
                    selectedTier === t
                      ? 'bg-[#F0ECE4] text-[#070708] font-semibold'
                      : 'text-[#98938B] hover:text-[#F0ECE4]'
                  }`}
                >
                  {t === 'all' ? 'All Tiers' : `T${formatTierRoman(t)}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Full Role Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8 bg-[#08080A]">
          {filteredRoles.length === 0 ? (
            <div className="py-12 text-center border border-[#F0ECE4]/12 bg-[#0B0B0D]">
              <p className="font-mono text-xs text-[#98938B]">
                No dossiers match “{query}”.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedFaction('all');
                  setSelectedTier('all');
                }}
                className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4B47C] underline cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredRoles.map((role) => {
                const accent = getFactionAccent(role.faction);
                return (
                  <button
                    key={role.id}
                    type="button"
                    data-testid={`role-roster-btn-${role.id}`}
                    onClick={() => {
                      parlorAudio.playFoley('flip');
                      onOpenFloatingCard(
                        role,
                        filteredRoles.length > 0 ? filteredRoles : ROLE_LIST
                      );
                    }}
                    className="group relative text-left bg-[#0B0B0E] hover:bg-[#121116] border border-[#F0ECE4]/12 hover:border-[#D4B47C]/65 transition-all duration-200 cursor-pointer flex items-stretch overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
                  >
                    <span
                      className="relative shrink-0 w-[82px] sm:w-[90px] min-h-[102px] border-r overflow-hidden bg-[#070709]"
                      style={{
                        borderColor: `${accent}55`,
                      }}
                    >
                      <img
                        src={getRoleStillPlate(role)}
                        alt={`${role.name} cinema portrait`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.06]"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
                      />
                      <span
                        className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-[2px] bg-[#070709]/90 border flex items-center justify-center"
                        style={{
                          borderColor: `${accent}75`,
                          color: accent,
                        }}
                      >
                        <RoleIcon emblem={role.emblem} className="w-3 h-3" />
                      </span>
                    </span>

                    <div className="min-w-0 flex-1 p-3.5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-lg leading-tight text-[#F0ECE4] group-hover:text-white">
                            {role.name}
                          </span>
                          <span
                            className="font-mono text-[9.5px] uppercase tracking-[0.14em] shrink-0"
                            style={{ color: accent }}
                          >
                            T{formatTierRoman(role.tier)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-snug text-[#98938B]">
                          {role.tagline}
                        </p>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.16em]">
                        <span className="text-[#78726B]">
                          {getFactionLabel(role.faction)}
                        </span>
                        <span className="text-[#D4B47C] opacity-80 group-hover:opacity-100 inline-flex items-center gap-1">
                          <span>Inspect</span>
                          <ArrowRight
                            className="w-3 h-3 transition-transform duration-150 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
