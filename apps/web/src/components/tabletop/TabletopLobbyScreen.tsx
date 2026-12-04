'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Download,
  FolderOpen,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  MAX_PLAYERS,
  normalizePlayerName,
  useVelvetStore,
  type AddPlayersResult,
  type WorkspaceStep,
} from '@/lib/store';
import { deleteCloudRoster, upsertCloudRoster } from '@/lib/rostersSync';
import { claimTabletopHandoff } from '@/lib/tabletopSync';
import type { HostAuthState } from '@/lib/useHostAuth';
import { parlorAudio } from '@/lib/parlorAudio';
import { TABLETOP_STEPS } from '@/components/workspace/TabletopWorkspaceShell';

const MIN_PLAYERS = 4;

interface TabletopLobbyScreenProps {
  auth: HostAuthState;
  openAuthModal: () => void;
  stagedStep: WorkspaceStep | null;
  onSelectStep: (step: WorkspaceStep) => void;
  onDismissStagedStep: () => void;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently saved';
  const month = SHORT_MONTHS[date.getUTCMonth()] ?? 'Jan';
  return `${month} ${date.getUTCDate()}`;
}

function formatAddFeedback(res: AddPlayersResult): { tone: 'success' | 'warn'; text: string } | null {
  const parts: string[] = [];
  if (res.added.length > 0) {
    parts.push(`Added ${res.added.length} ${res.added.length === 1 ? 'guest' : 'guests'}`);
  }
  if (res.duplicates.length > 0) {
    parts.push(
      `${res.duplicates.length} ${res.duplicates.length === 1 ? 'duplicate' : 'duplicates'} skipped`
    );
  }
  if (res.capped > 0) {
    parts.push(`${res.capped} omitted (20-guest cap reached)`);
  }
  if (parts.length === 0) return null;
  return {
    tone: res.added.length > 0 ? 'success' : 'warn',
    text: parts.join(' · '),
  };
}

export function TabletopLobbyScreen({
  auth,
  openAuthModal,
  stagedStep,
  onSelectStep,
  onDismissStagedStep,
}: TabletopLobbyScreenProps) {
  const hostName = useVelvetStore((s) => s.hostName);
  const playerNames = useVelvetStore((s) => s.playerNames);
  const savedRosters = useVelvetStore((s) => s.savedRosters);
  const game = useVelvetStore((s) => s.game);

  const setHostName = useVelvetStore((s) => s.setHostName);
  const assignSeatAsHost = useVelvetStore((s) => s.assignSeatAsHost);
  const moveHostToSeat = useVelvetStore((s) => s.moveHostToSeat);
  const addPlayer = useVelvetStore((s) => s.addPlayer);
  const addPlayersBulk = useVelvetStore((s) => s.addPlayersBulk);
  const clearPlayers = useVelvetStore((s) => s.clearPlayers);
  const removePlayer = useVelvetStore((s) => s.removePlayer);
  const movePlayer = useVelvetStore((s) => s.movePlayer);
  const saveCurrentRoster = useVelvetStore((s) => s.saveCurrentRoster);
  const setSavedRosters = useVelvetStore((s) => s.setSavedRosters);
  const loadRoster = useVelvetStore((s) => s.loadRoster);
  const deleteRoster = useVelvetStore((s) => s.deleteRoster);
  const doCloseGameToLobby = useVelvetStore((s) => s.doCloseGameToLobby);
  const restoreTransferredGame = useVelvetStore((s) => s.restoreTransferredGame);

  const [mounted, setMounted] = useState(false);
  const [entryMode, setEntryMode] = useState<'single' | 'bulk'>('single');
  const [singleName, setSingleName] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [entryFeedback, setEntryFeedback] = useState<{
    tone: 'success' | 'warn';
    text: string;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDiscardGame, setConfirmDiscardGame] = useState(false);

  // Saved rosters form state
  const [rosterName, setRosterName] = useState('');
  const [savingRoster, setSavingRoster] = useState(false);
  const [rosterNotice, setRosterNotice] = useState<{
    tone: 'success' | 'warn';
    text: string;
  } | null>(null);

  // Device handoff claim state
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [handoffCode, setHandoffCode] = useState('');
  const [handoffLoading, setHandoffLoading] = useState(false);
  const [handoffMessage, setHandoffMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const singleInputRef = useRef<HTMLInputElement | null>(null);
  const bulkInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const seats = mounted ? playerNames : [];
  const rosters = mounted ? savedRosters : [];
  const activeHost = mounted ? hostName : '';
  const activeGame = mounted ? game : null;

  const isTableReady = seats.length >= MIN_PLAYERS && seats.length <= MAX_PLAYERS;
  const remainingNeeded = Math.max(0, MIN_PLAYERS - seats.length);
  const seatsAtCap = seats.length >= MAX_PLAYERS;

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizePlayerName(singleName);
    if (!cleaned) return;
    const res = addPlayer(cleaned);
    const fb = formatAddFeedback(res);
    setEntryFeedback(fb);
    if (res.added.length > 0) {
      parlorAudio.playFoley('paper');
      setSingleName('');
    }
    setConfirmClear(false);
    singleInputRef.current?.focus();
  };

  const handleAddBulk = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = bulkText
      .split(/[\n,]+/)
      .map((s) => normalizePlayerName(s))
      .filter(Boolean);
    if (parsed.length === 0) {
      setEntryFeedback({ tone: 'warn', text: 'Paste at least one guest name separated by commas or new lines.' });
      return;
    }
    const res = addPlayersBulk(parsed);
    const fb = formatAddFeedback(res);
    setEntryFeedback(fb);
    if (res.added.length > 0) {
      parlorAudio.playFoley('paper');
      setBulkText('');
    }
    setConfirmClear(false);
    bulkInputRef.current?.focus();
  };

  const handleMoveHostToSeat = () => {
    const res = moveHostToSeat();
    const fb = formatAddFeedback(res);
    if (fb) setEntryFeedback(fb);
    if (res.added.length > 0) {
      parlorAudio.playFoley('paper');
    }
  };

  const handleSaveRoster = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = normalizePlayerName(rosterName);
    if (!cleanName) {
      setRosterNotice({ tone: 'warn', text: 'Enter a roster name first.' });
      return;
    }
    if (seats.length === 0) {
      setRosterNotice({ tone: 'warn', text: 'Seat at least one guest before saving a roster.' });
      return;
    }

    setSavingRoster(true);
    setRosterNotice(null);
    const localResult = saveCurrentRoster(cleanName);
    parlorAudio.playFoley('brass');

    if (auth.user) {
      try {
        const cloudRes = await upsertCloudRoster(cleanName, seats);
        if (cloudRes.error) {
          setRosterNotice({
            tone: 'warn',
            text: `Saved "${cleanName}" locally. Cloud sync will retry when online.`,
          });
        } else if (cloudRes.saved) {
          const currentList = useVelvetStore.getState().savedRosters;
          const replaced = [
            cloudRes.saved,
            ...currentList.filter(
              (r) => r.name.trim().toLowerCase() !== cleanName.toLowerCase()
            ),
          ];
          setSavedRosters(replaced);
          setRosterNotice({
            tone: 'success',
            text:
              cloudRes.status === 'updated'
                ? `Updated "${cleanName}" locally and in cloud.`
                : `Saved "${cleanName}" locally and in cloud.`,
          });
        }
      } catch {
        setRosterNotice({
          tone: 'warn',
          text: `Saved "${cleanName}" on this device (offline).`,
        });
      }
    } else {
      setRosterNotice({
        tone: 'success',
        text:
          localResult === 'updated'
            ? `Updated "${cleanName}" on this device.`
            : `Saved "${cleanName}" on this device.`,
      });
    }

    setRosterName('');
    setSavingRoster(false);
  };

  const handleDeleteRoster = async (id: string, name: string) => {
    parlorAudio.playFoley('paper');
    deleteRoster(id);
    if (auth.user) {
      const { error } = await deleteCloudRoster(id);
      if (error) {
        setRosterNotice({
          tone: 'warn',
          text: `Removed "${name}" locally. Cloud removal failed while offline.`,
        });
        return;
      }
    }
    setRosterNotice({ tone: 'success', text: `Deleted roster "${name}".` });
  };

  const handleClaimHandoff = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = handoffCode.trim().toUpperCase();
    if (cleaned.length < 4) {
      setHandoffMessage({ tone: 'error', text: 'Enter a valid transfer code from the previous host device.' });
      return;
    }

    setHandoffLoading(true);
    setHandoffMessage(null);
    try {
      const claimed = await claimTabletopHandoff(cleaned);
      restoreTransferredGame(claimed.state, claimed.hostName);
      parlorAudio.playFoley('brass');
      setHandoffCode('');
      setHandoffMessage({
        tone: 'success',
        text: `Loaded transferred match (${claimed.state.players.length} guests, Round ${claimed.state.round}).`,
      });
    } catch (err) {
      setHandoffMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to claim transfer code.',
      });
    } finally {
      setHandoffLoading(false);
    }
  };

  const stagedStepMeta = stagedStep
    ? TABLETOP_STEPS.find((s) => s.id === stagedStep)
    : null;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Active Match Recovery Strip */}
      {activeGame && (
        <div
          role="region"
          aria-label="Active match in progress"
          className="bg-[#0F0F11] border border-[#D4B47C]/45 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
              Active Match Found
            </p>
            <p className="text-sm text-[#E4DFD6] tabular-nums">
              Round {activeGame.round} · {activeGame.phase.replace(/_/g, ' ')} ·{' '}
              {activeGame.players.length} guests seated
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('brass');
                onSelectStep('grimoire');
              }}
              className="min-h-[40px] px-4 py-2 rounded-[2px] bg-[#D4B47C] hover:bg-[#E2C693] text-[#070708] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Resume Active Match
            </button>

            {confirmDiscardGame ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    parlorAudio.playFoley('paper');
                    doCloseGameToLobby();
                    setConfirmDiscardGame(false);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  Confirm Discard
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscardGame(false)}
                  className="min-h-[40px] px-3 py-2 rounded-[2px] border border-[#F0ECE4]/18 text-xs text-[#A8A39B] hover:text-[#F0ECE4] cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDiscardGame(true)}
                className="min-h-[40px] px-4 py-2 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#E87C82]/60 text-xs text-[#CFC8BC] hover:text-[#F0ECE4] transition-colors cursor-pointer whitespace-nowrap"
              >
                Start Fresh Table
              </button>
            )}
          </div>
        </div>
      )}

      {/* Staged Next-Step Notice (Steps 2 & 3) */}
      {stagedStepMeta && stagedStepMeta.id !== 'lobby' && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#121114] border border-[#D4B47C]/55 px-5 py-4 flex items-start justify-between gap-4"
        >
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
              {stagedStepMeta.milestoneLabel} · {stagedStepMeta.label} Staged Next
            </p>
            {stagedStepMeta.id === 'composer' && isTableReady ? (
              <p className="text-sm text-[#F0ECE4] leading-relaxed">
                Your table of <span className="font-mono tabular-nums text-[#D4B47C]">{seats.length} guests</span>
                {activeHost.trim() ? ` hosted by ${activeHost.trim()}` : ''} is saved in clockwise order and ready for the{' '}
                <strong>Script Composer</strong> screen in Step 2.
              </p>
            ) : (
              <p className="text-sm text-[#CFC8BC] leading-relaxed">
                The <strong>{stagedStepMeta.label}</strong> screen is planned for {stagedStepMeta.milestoneLabel}. Finish assembling and saving your table here in the Lobby first.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onDismissStagedStep}
            aria-label="Dismiss next step notice"
            className="shrink-0 w-9 h-9 inline-flex items-center justify-center text-[#98938B] hover:text-[#F0ECE4] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Page Masthead */}
      <div className="pb-6 border-b border-[#F0ECE4]/12 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#98938B]">
            <span>Tabletop Mode</span>
            <span aria-hidden="true">·</span>
            <span>Single Host Device</span>
            <span aria-hidden="true">·</span>
            <span>Offline Ready</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#F0ECE4] [text-wrap:balance]">
            Tabletop Lobby &amp; Seating Ledger
          </h1>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#98938B]">
          <Link
            href="/host"
            className="hover:text-[#F0ECE4] transition-colors whitespace-nowrap"
          >
            Switch to Live Room Host
          </Link>
        </div>
      </div>

      {/* Primary Asymmetric 2-Column Workspace (1440px Desktop Presence) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (7 cols): Seating Ledger */}
        <section
          aria-labelledby="seating-ledger-heading"
          className="lg:col-span-7 bg-[#0F0F11] border border-[#F0ECE4]/12"
        >
          {/* Ledger Header */}
          <div className="px-5 sm:px-6 py-5 border-b border-[#F0ECE4]/12 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="seating-ledger-heading"
                className="font-display text-2xl text-[#F0ECE4]"
              >
                Seated Guests
              </h2>
              <p className="mt-1 font-mono text-xs text-[#98938B] tabular-nums">
                {seats.length} / {MAX_PLAYERS} seated · Minimum {MIN_PLAYERS} required · Clockwise order
              </p>
            </div>

            {seats.length > 0 && (
              <div className="flex items-center gap-2">
                {confirmClear ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        clearPlayers();
                        setConfirmClear(false);
                        setEntryFeedback({ tone: 'warn', text: 'Cleared all seated guests.' });
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-xs font-medium text-[#F0ECE4] cursor-pointer whitespace-nowrap"
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="min-h-[38px] px-3 py-1.5 rounded-[2px] border border-[#F0ECE4]/18 text-xs text-[#A8A39B] hover:text-[#F0ECE4] cursor-pointer whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="min-h-[38px] px-3 py-1.5 rounded-[2px] border border-[#F0ECE4]/16 hover:border-[#E87C82]/55 text-xs text-[#98938B] hover:text-[#F0ECE4] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Clear Table
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Guest Input Area (Single Add / Bulk Paste Toggle) */}
          <div className="px-5 sm:px-6 py-5 border-b border-[#F0ECE4]/12 bg-[#0B0B0D] space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="Guest input mode"
                className="inline-flex items-center p-1 bg-[#070708] border border-[#F0ECE4]/14"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={entryMode === 'single'}
                  onClick={() => {
                    setEntryMode('single');
                    setEntryFeedback(null);
                  }}
                  className={`min-h-[34px] px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    entryMode === 'single'
                      ? 'bg-[#1A191D] text-[#F0ECE4]'
                      : 'text-[#8E8A84] hover:text-[#CFC8BC]'
                  }`}
                >
                  Single Guest
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={entryMode === 'bulk'}
                  onClick={() => {
                    setEntryMode('bulk');
                    setEntryFeedback(null);
                  }}
                  className={`min-h-[34px] px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    entryMode === 'bulk'
                      ? 'bg-[#1A191D] text-[#F0ECE4]'
                      : 'text-[#8E8A84] hover:text-[#CFC8BC]'
                  }`}
                >
                  Bulk Paste
                </button>
              </div>

              <span className="font-mono text-[11px] text-[#8E8A84] tabular-nums hidden sm:inline">
                {MAX_PLAYERS - seats.length} {MAX_PLAYERS - seats.length === 1 ? 'seat' : 'seats'} open
              </span>
            </div>

            {entryMode === 'single' ? (
              <form
                onSubmit={handleAddSingle}
                suppressHydrationWarning
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <label htmlFor="single-guest-input" className="sr-only">
                  Guest name
                </label>
                <input
                  ref={singleInputRef}
                  id="single-guest-input"
                  type="text"
                  value={singleName}
                  disabled={seatsAtCap}
                  suppressHydrationWarning
                  onChange={(e) => setSingleName(e.target.value)}
                  placeholder={
                    seatsAtCap
                      ? 'Maximum 20 guests reached'
                      : 'Type guest name and press Enter...'
                  }
                  maxLength={32}
                  className="flex-1 min-w-0 min-h-[44px] px-4 py-2.5 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] text-sm text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  suppressHydrationWarning
                  disabled={seatsAtCap || !singleName.trim()}
                  className="min-h-[44px] px-5 py-2.5 rounded-[2px] border border-[#D4B47C]/65 hover:bg-[#D4B47C] text-xs font-semibold text-[#F0ECE4] hover:text-[#070708] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Guest</span>
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleAddBulk}
                suppressHydrationWarning
                className="space-y-3"
              >
                <label htmlFor="bulk-guest-textarea" className="sr-only">
                  Paste multiple guest names separated by commas or new lines
                </label>
                <textarea
                  ref={bulkInputRef}
                  id="bulk-guest-textarea"
                  rows={4}
                  value={bulkText}
                  disabled={seatsAtCap}
                  suppressHydrationWarning
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Paste names separated by new lines or commas (e.g. Elena, Marcus, Priya, Devon)..."
                  className="w-full px-4 py-3 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] text-sm text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none disabled:opacity-50"
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-[#8E8A84]">
                    Duplicates are skipped automatically; capped at 20 seats.
                  </p>
                  <button
                    type="submit"
                    suppressHydrationWarning
                    disabled={seatsAtCap || !bulkText.trim()}
                    className="min-h-[44px] px-5 py-2.5 rounded-[2px] border border-[#D4B47C]/65 hover:bg-[#D4B47C] text-xs font-semibold text-[#F0ECE4] hover:text-[#070708] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Add Guests</span>
                  </button>
                </div>
              </form>
            )}

            {entryFeedback && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center justify-between gap-3 text-xs pt-1"
              >
                <p
                  className={
                    entryFeedback.tone === 'success' ? 'text-[#D4B47C]' : 'text-[#E87C82]'
                  }
                >
                  {entryFeedback.text}
                </p>
                <button
                  type="button"
                  onClick={() => setEntryFeedback(null)}
                  aria-label="Dismiss entry feedback"
                  className="text-[#8E8A84] hover:text-[#F0ECE4] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Clockwise Seating List */}
          {seats.length === 0 ? (
            <div className="px-6 py-14 text-center space-y-4">
              <div className="w-11 h-11 mx-auto border border-[#F0ECE4]/16 flex items-center justify-center text-[#D4B47C]">
                <Users className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display text-xl text-[#F0ECE4]">
                  No Guests Seated Yet
                </h3>
                <p className="text-sm leading-relaxed text-[#98938B]">
                  Add between 4 and 20 guests in the order they sit clockwise around the room. Seating order is used by neighbor-sensitive roles such as Whisper-Sense.
                </p>
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEntryMode('single');
                    window.setTimeout(() => singleInputRef.current?.focus(), 20);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D4B47C]/55 hover:border-[#D4B47C] text-xs font-medium text-[#F0ECE4] cursor-pointer"
                >
                  Add First Guest
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntryMode('bulk');
                    window.setTimeout(() => bulkInputRef.current?.focus(), 20);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#F0ECE4]/40 text-xs text-[#CFC8BC] hover:text-[#F0ECE4] cursor-pointer"
                >
                  Paste a Group List
                </button>
              </div>
            </div>
          ) : (
            <ol
              aria-label="Clockwise guest seating order"
              className="divide-y divide-[#F0ECE4]/10"
            >
              {seats.map((name, idx) => (
                <li
                  key={`${name}-${idx}`}
                  className="px-4 sm:px-6 py-2.5 min-h-[58px] flex items-center justify-between gap-3 hover:bg-[#151418] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono text-xs text-[#D4B47C] tabular-nums w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm sm:text-[15px] font-medium text-[#F0ECE4] truncate">
                      {name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        movePlayer(idx, idx - 1);
                      }}
                      disabled={idx === 0}
                      aria-label={`Move ${name} up`}
                      className="w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/12 hover:border-[#D4B47C]/60 text-[#A8A39B] hover:text-[#F0ECE4] transition-colors cursor-pointer disabled:opacity-25 disabled:pointer-events-none"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        movePlayer(idx, idx + 1);
                      }}
                      disabled={idx === seats.length - 1}
                      aria-label={`Move ${name} down`}
                      className="w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/12 hover:border-[#D4B47C]/60 text-[#A8A39B] hover:text-[#F0ECE4] transition-colors cursor-pointer disabled:opacity-25 disabled:pointer-events-none"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        parlorAudio.playFoley('brass');
                        assignSeatAsHost(idx);
                        setEntryFeedback({
                          tone: 'success',
                          text: `${name} assigned to the Host chair.`,
                        });
                      }}
                      aria-label={`Assign ${name} as Host`}
                      title="Assign as Host"
                      className="h-10 px-2.5 sm:px-3 inline-flex items-center justify-center gap-1.5 border border-[#F0ECE4]/12 hover:border-[#D4B47C]/65 text-xs text-[#CFC8BC] hover:text-[#D4B47C] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="hidden sm:inline">Make Host</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        removePlayer(idx);
                      }}
                      aria-label={`Remove ${name}`}
                      className="w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/12 hover:border-[#E87C82]/60 text-[#98938B] hover:text-[#E87C82] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {/* Readiness & Primary Progression Footer */}
          <div className="px-5 sm:px-6 py-5 border-t border-[#F0ECE4]/12 bg-[#0B0B0D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-[#F0ECE4]">
                {isTableReady
                  ? 'Table ready for Script Composer'
                  : `Add ${remainingNeeded} more ${remainingNeeded === 1 ? 'guest' : 'guests'} to continue`}
              </p>
              <p className="font-mono text-xs text-[#98938B] tabular-nums">
                {seats.length} seated · {activeHost.trim() ? `Host: ${activeHost.trim()}` : 'Host name optional'}
              </p>
            </div>

            <button
              type="button"
              disabled={!isTableReady}
              onClick={() => {
                parlorAudio.playFoley('brass');
                onSelectStep('composer');
              }}
              className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none"
            >
              <span>Continue to Script Composer</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* RIGHT COLUMN (5 cols): Host Desk */}
        <aside aria-label="Host Desk" className="lg:col-span-5 space-y-6">
          {/* 01. Host Chair */}
          <section className="bg-[#0F0F11] border border-[#F0ECE4]/12 p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                01. Host Chair
              </p>
              <h2 className="font-display text-xl text-[#F0ECE4]">
                Game Moderator
              </h2>
              <p className="text-xs leading-relaxed text-[#98938B]">
                The Host narrates phases and records night actions without holding a secret player role.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="host-name-input"
                  className="block text-xs font-medium text-[#CFC8BC] mb-1.5"
                >
                  Host Name (Optional)
                </label>
                <input
                  id="host-name-input"
                  type="text"
                  value={activeHost}
                  suppressHydrationWarning
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder="Enter moderator name..."
                  maxLength={32}
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] text-sm text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none"
                />
              </div>

              {activeHost.trim() && (
                <button
                  type="button"
                  onClick={handleMoveHostToSeat}
                  disabled={seatsAtCap}
                  className="w-full min-h-[42px] px-4 py-2 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#D4B47C]/60 text-xs font-medium text-[#CFC8BC] hover:text-[#F0ECE4] transition-colors cursor-pointer disabled:opacity-40"
                >
                  Move {activeHost.trim()} Into a Player Seat
                </button>
              )}
            </div>
          </section>

          {/* 02. Saved Rosters Vault */}
          <section className="bg-[#0F0F11] border border-[#F0ECE4]/12">
            <div className="p-5 sm:p-6 border-b border-[#F0ECE4]/12 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                    02. Saved Rosters
                  </p>
                  <h2 className="font-display text-xl text-[#F0ECE4]">
                    Quick-Load Guest Lists
                  </h2>
                </div>
                {auth.user && (
                  <button
                    type="button"
                    onClick={() => {
                      parlorAudio.playFoley('paper');
                      void auth.refreshCloudRosters();
                    }}
                    disabled={auth.syncingRosters}
                    aria-label="Refresh cloud rosters"
                    className="w-9 h-9 inline-flex items-center justify-center border border-[#F0ECE4]/16 hover:border-[#D4B47C] text-[#A8A39B] hover:text-[#D4B47C] cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${auth.syncingRosters ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>

              {/* Clean unboxed sync status metadata */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#98938B]">
                <span>
                  {auth.user
                    ? auth.syncingRosters
                      ? 'Syncing cloud rosters...'
                      : auth.syncNote || `Synced to ${auth.displayName}`
                    : 'Saved locally on this device'}
                </span>
                {!auth.user && (
                  <button
                    type="button"
                    onClick={openAuthModal}
                    className="text-[#D4B47C] hover:text-[#F0ECE4] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Sign in to sync
                  </button>
                )}
              </div>

              {/* Save Current Roster Form */}
              <form
                onSubmit={handleSaveRoster}
                suppressHydrationWarning
                className="flex items-stretch gap-2"
              >
                <label htmlFor="save-roster-name" className="sr-only">
                  Roster name
                </label>
                <input
                  id="save-roster-name"
                  type="text"
                  value={rosterName}
                  suppressHydrationWarning
                  onChange={(e) => {
                    setRosterName(e.target.value);
                    if (rosterNotice) setRosterNotice(null);
                  }}
                  placeholder="Name this table (e.g. Friday Crew)"
                  maxLength={40}
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] text-sm text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none"
                />
                <button
                  type="submit"
                  suppressHydrationWarning
                  disabled={savingRoster || seats.length === 0 || !rosterName.trim()}
                  className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D4B47C]/60 hover:bg-[#D4B47C] text-xs font-semibold text-[#F0ECE4] hover:text-[#070708] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savingRoster ? 'Saving...' : 'Save'}</span>
                </button>
              </form>

              {rosterNotice && (
                <p
                  role="status"
                  className={`text-xs ${
                    rosterNotice.tone === 'success' ? 'text-[#D4B47C]' : 'text-[#E87C82]'
                  }`}
                >
                  {rosterNotice.text}
                </p>
              )}
            </div>

            {/* Saved Roster Rows */}
            {rosters.length === 0 ? (
              <div className="px-5 sm:px-6 py-8 text-center space-y-1.5">
                <FolderOpen className="w-5 h-5 mx-auto text-[#7E7971]" aria-hidden="true" />
                <p className="text-sm text-[#CFC8BC]">No saved rosters yet</p>
                <p className="text-xs text-[#8E8A84]">
                  Seat your regulars once and save them here for one-tap setup next time.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#F0ECE4]/10 max-h-[320px] overflow-y-auto">
                {rosters.map((roster) => (
                  <li
                    key={roster.id}
                    className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-[#151418] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F0ECE4] truncate">
                        {roster.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#98938B] tabular-nums">
                        {roster.playerNames.length}{' '}
                        {roster.playerNames.length === 1 ? 'guest' : 'guests'} ·{' '}
                        {formatShortDate(roster.updatedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          parlorAudio.playFoley('paper');
                          loadRoster(roster.id);
                          setEntryFeedback({
                            tone: 'success',
                            text: `Loaded "${roster.name}" (${roster.playerNames.length} guests).`,
                          });
                        }}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-[2px] border border-[#D4B47C]/50 hover:bg-[#D4B47C] text-xs font-medium text-[#F0ECE4] hover:text-[#070708] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteRoster(roster.id, roster.name)}
                        aria-label={`Delete roster ${roster.name}`}
                        className="w-9 h-9 inline-flex items-center justify-center border border-[#F0ECE4]/14 hover:border-[#E87C82]/60 text-[#8E8A84] hover:text-[#E87C82] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 03. Device Handoff Claim */}
          <section className="bg-[#0F0F11] border border-[#F0ECE4]/12">
            <button
              type="button"
              onClick={() => setHandoffOpen((v) => !v)}
              aria-expanded={handoffOpen}
              className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#151418] transition-colors"
            >
              <div className="space-y-0.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                  03. Device Handoff
                </p>
                <p className="text-sm font-medium text-[#F0ECE4]">
                  Claim a Transferred Tabletop Match
                </p>
              </div>
              {handoffOpen ? (
                <ChevronUp className="w-4 h-4 text-[#98938B] shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#98938B] shrink-0" aria-hidden="true" />
              )}
            </button>

            {handoffOpen && (
              <form
                onSubmit={handleClaimHandoff}
                suppressHydrationWarning
                className="px-5 sm:px-6 pb-5 pt-2 border-t border-[#F0ECE4]/10 space-y-3"
              >
                <p className="text-xs leading-relaxed text-[#98938B]">
                  Taking over moderation mid-game? Enter the short transfer code generated on the previous host&apos;s device.
                </p>
                <div className="flex items-stretch gap-2">
                  <label htmlFor="handoff-code-input" className="sr-only">
                    Transfer code
                  </label>
                  <input
                    id="handoff-code-input"
                    type="text"
                    value={handoffCode}
                    suppressHydrationWarning
                    onChange={(e) => {
                      setHandoffCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''));
                      if (handoffMessage) setHandoffMessage(null);
                    }}
                    placeholder="TRANSFER CODE"
                    maxLength={12}
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] font-mono text-xs uppercase tracking-[0.18em] text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none"
                  />
                  <button
                    type="submit"
                    suppressHydrationWarning
                    disabled={handoffLoading || !handoffCode.trim()}
                    className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D4B47C]/60 hover:bg-[#D4B47C] text-xs font-semibold text-[#F0ECE4] hover:text-[#070708] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{handoffLoading ? 'Claiming...' : 'Claim'}</span>
                  </button>
                </div>

                {handoffMessage && (
                  <p
                    role={handoffMessage.tone === 'error' ? 'alert' : 'status'}
                    className={`text-xs flex items-center gap-1.5 ${
                      handoffMessage.tone === 'success' ? 'text-[#D4B47C]' : 'text-[#E87C82]'
                    }`}
                  >
                    {handoffMessage.tone === 'success' && (
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{handoffMessage.text}</span>
                  </p>
                )}
              </form>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
