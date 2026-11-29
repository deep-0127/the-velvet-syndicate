'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MAX_PLAYERS,
  normalizePlayerName,
  useVelvetStore,
  type AddPlayersResult,
} from '@/lib/store';
import { getSupabaseClient } from '@/lib/supabase';
import {
  deleteCloudRoster,
  fetchCloudRosters,
  upsertCloudRoster,
} from '@/lib/rostersSync';
import { claimTabletopHandoff } from '@/lib/tabletopSync';
import { AuthRosterBar } from './AuthRosterBar';
import { useUndoToast } from './UndoToastProvider';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  CheckCircle2,
  Crown,
  ListPlus,
  Smartphone,
  Trash2,
  UserPlus,
  Users,
  ArrowRight,
} from 'lucide-react';

export function LobbyStep() {
  const {
    hostName,
    playerNames,
    savedRosters,
    setHostName,
    assignSeatAsHost,
    moveHostToSeat,
    addPlayer,
    addPlayersBulk,
    clearPlayers,
    removePlayer,
    movePlayer,
    setSavedRosters,
    saveCurrentRoster,
    loadRoster,
    deleteRoster,
    generateScript,
    setActiveStep,
    restoreTransferredGame,
  } = useVelvetStore();

  const { showToast } = useUndoToast();
  const [newName, setNewName] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [rosterName, setRosterName] = useState('');
  const [transferCode, setTransferCode] = useState('');
  const [transferErr, setTransferErr] = useState<string | null>(null);
  const [claimingTransfer, setClaimingTransfer] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);
  const [rosterFeedback, setRosterFeedback] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(
    null
  );
  const [savingRoster, setSavingRoster] = useState(false);

  const syncFromCloud = useCallback(async () => {
    const res = await fetchCloudRosters();
    if (res.signedIn && !res.error) {
      setSavedRosters(res.rosters);
    }
  }, [setSavedRosters]);

  useEffect(() => {
    syncFromCloud();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        syncFromCloud();
      } else if (event === 'SIGNED_OUT') {
        setSavedRosters([]);
      }
    });
    return () => subscription.unsubscribe();
  }, [syncFromCloud, setSavedRosters]);

  const reportAddResult = (res: AddPlayersResult) => {
    const parts: string[] = [];
    if (res.added.length > 0) {
      parts.push(`Seated ${res.added.length} guest${res.added.length === 1 ? '' : 's'}`);
    }
    if (res.duplicates.length > 0) {
      const uniqueDups = Array.from(new Set(res.duplicates));
      parts.push(
        `skipped ${res.duplicates.length} duplicate${res.duplicates.length === 1 ? '' : 's'} (${uniqueDups.slice(0, 4).join(', ')}${uniqueDups.length > 4 ? '…' : ''})`
      );
    }
    if (res.capped > 0) {
      parts.push(`table is full at ${MAX_PLAYERS} seats (${res.capped} not added)`);
    }
    if (parts.length > 0) {
      setFeedback({
        tone: res.duplicates.length > 0 || res.capped > 0 ? 'warn' : 'ok',
        text: parts.join(' · ') + '.',
      });
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalizePlayerName(newName)) return;
    const res = addPlayer(newName);
    reportAddResult(res);
    if (res.added.length > 0) setNewName('');
  };

  const handleBulkAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = bulkInput
      .split(/[\n,]+/)
      .map(normalizePlayerName)
      .filter(Boolean);
    if (parsed.length === 0) return;
    const res = addPlayersBulk(parsed);
    reportAddResult(res);
    if (res.added.length > 0 || res.duplicates.length > 0) setBulkInput('');
  };

  const handleSaveRoster = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizePlayerName(rosterName);
    if (!clean || playerNames.length === 0 || savingRoster) return;

    setSavingRoster(true);
    setRosterFeedback(null);
    try {
      const cloudRes = await upsertCloudRoster(clean, playerNames);
      if (cloudRes.signedIn) {
        if (cloudRes.error) {
          setRosterFeedback({ tone: 'warn', text: `Could not save roster: ${cloudRes.error}` });
        } else if (cloudRes.saved) {
          await syncFromCloud();
          setRosterFeedback({
            tone: 'ok',
            text: cloudRes.status === 'updated' ? `Updated "${clean}".` : `Saved "${clean}".`,
          });
          setRosterName('');
        }
      } else {
        const status = saveCurrentRoster(clean);
        if (status) {
          setRosterFeedback({
            tone: 'ok',
            text: status === 'updated' ? `Updated "${clean}".` : `Saved "${clean}".`,
          });
          setRosterName('');
        }
      }
    } finally {
      setSavingRoster(false);
    }
  };

  const handleDeleteRoster = async (id: string) => {
    deleteRoster(id);
    const { error } = await deleteCloudRoster(id);
    if (error) {
      setRosterFeedback({ tone: 'warn', text: `Could not delete roster: ${error}` });
      await syncFromCloud();
    }
  };

  const bulkStats = useMemo(() => {
    const existing = new Set(playerNames.map((n) => normalizePlayerName(n).toLowerCase()));
    const seen = new Set<string>();
    let newCount = 0;
    let dupCount = 0;
    for (const raw of bulkInput.split(/[\n,]+/)) {
      const clean = normalizePlayerName(raw);
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (existing.has(key) || seen.has(key)) {
        dupCount += 1;
      } else {
        seen.add(key);
        newCount += 1;
      }
    }
    return { newCount, dupCount };
  }, [bulkInput, playerNames]);

  const singleIsDuplicate = useMemo(() => {
    const clean = normalizePlayerName(newName).toLowerCase();
    if (!clean) return false;
    return playerNames.some((n) => normalizePlayerName(n).toLowerCase() === clean);
  }, [newName, playerNames]);

  return (
    <div className="space-y-6">
      <AuthRosterBar />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Seating Order & Roster */}
        <div className="lg:col-span-7 velvet-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b velvet-hairline pb-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#A88B64]">
                SEATING GEOMETRY (CLOCKWISE)
              </p>
              <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
                GUEST ROSTER ({playerNames.length}/{MAX_PLAYERS})
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-[#A88B64] tabular-nums">
                Min 4 · Max {MAX_PLAYERS}
              </span>
              {playerNames.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const snapshot = [...playerNames];
                    clearPlayers();
                    setFeedback(null);
                    showToast({
                      id: 'lobby-clear-all',
                      tone: 'crimson',
                      message: `Cleared ${snapshot.length} guests from the table`,
                      onUndo: () => addPlayersBulk(snapshot),
                    });
                  }}
                  className="text-[11px] text-[#A88B64] hover:text-[#F09A9B] underline underline-offset-4 py-1 px-1"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Tonight's Host / Moderator (independent of signed-in account) */}
          <div className="p-3 rounded-lg bg-[#0E0D0B] border border-[#E0C097]/30 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Crown className="w-4 h-4 text-[#E0C097] shrink-0" />
              <input
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="Tonight’s Host / Moderator (optional — excluded from player seats)"
                className="flex-1 min-w-[180px] bg-transparent text-xs text-[#E0C097] placeholder:text-[#A88B64]/55 focus:outline-none"
              />
            </div>
            {normalizePlayerName(hostName) && (
              <button
                type="button"
                onClick={() => {
                  const res = moveHostToSeat();
                  reportAddResult(res);
                }}
                className="px-2.5 py-1 rounded border velvet-hairline text-[10px] uppercase tracking-wider text-[#E0C097] hover:bg-white/5"
              >
                Play Instead
              </button>
            )}
          </div>

          {/* Single-Name Input */}
          <form onSubmit={handleAdd} className="space-y-1.5">
            <div className="flex gap-2">
              <input
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (feedback) setFeedback(null);
                }}
                placeholder="Add one member name..."
                className={`flex-1 bg-[#0E0D0B] border rounded-md px-3 py-2 text-sm text-[#E0C097] placeholder:text-[#A88B64]/50 focus:outline-none ${
                  singleIsDuplicate
                    ? 'border-[#8F2426] focus:border-[#F09A9B]'
                    : 'velvet-hairline focus:border-[#E0C097]'
                }`}
              />
              <button
                type="submit"
                disabled={singleIsDuplicate || !normalizePlayerName(newName)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#E0C097] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest hover:bg-[#ebd1ad] disabled:opacity-40"
              >
                <UserPlus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {singleIsDuplicate && (
              <p className="text-[11px] text-[#F09A9B]">
                “{normalizePlayerName(newName)}” is already seated at the table.
              </p>
            )}
          </form>

          {/* Bulk Add (Comma or Newline Separated) */}
          <form
            onSubmit={handleBulkAdd}
            className="p-3.5 rounded-lg bg-[#0E0D0B] border velvet-hairline space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
                BULK SEAT GUESTS (COMMA OR NEWLINE SEPARATED)
              </label>
              {(bulkStats.newCount > 0 || bulkStats.dupCount > 0) && (
                <span className="text-[11px] tabular-nums">
                  {bulkStats.newCount > 0 && (
                    <span className="text-[#86D3AE]">{bulkStats.newCount} new</span>
                  )}
                  {bulkStats.newCount > 0 && bulkStats.dupCount > 0 && (
                    <span className="text-[#A88B64]"> · </span>
                  )}
                  {bulkStats.dupCount > 0 && (
                    <span className="text-[#F09A9B]">
                      {bulkStats.dupCount} duplicate{bulkStats.dupCount === 1 ? '' : 's'} will be
                      skipped
                    </span>
                  )}
                </span>
              )}
            </div>
            <textarea
              rows={3}
              value={bulkInput}
              onChange={(e) => {
                setBulkInput(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder={
                'Paste or type names separated by commas or new lines...\ne.g. Alex, Sam, Maya, Dev'
              }
              className="w-full bg-[#141210] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097] placeholder:text-[#A88B64]/45 focus:outline-none focus:border-[#E0C097]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={bulkStats.newCount === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md border border-[#E0C097]/50 text-xs font-medium uppercase tracking-widest text-[#E0C097] hover:bg-[#E0C097]/10 disabled:opacity-35 transition"
              >
                <ListPlus className="w-3.5 h-3.5" />
                Seat {bulkStats.newCount > 0 ? `${bulkStats.newCount} Guests` : 'All'}
              </button>
            </div>
          </form>

          {feedback && (
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-md border text-xs ${
                feedback.tone === 'warn'
                  ? 'bg-[#8F2426]/15 border-[#8F2426]/50 text-[#F09A9B]'
                  : 'bg-[#2D6A4F]/15 border-[#2D6A4F]/50 text-[#86D3AE]'
              }`}
            >
              {feedback.tone === 'warn' ? (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <p className="text-xs text-[#A88B64]">
            Order matters for circular neighbor roles like{' '}
            <strong className="text-[#E0C097]">Whisper-Sense</strong>. Tap{' '}
            <strong className="text-[#E0C097]">Host</strong> on any guest if someone else is
            moderating tonight.
          </p>

          <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
            {playerNames.length === 0 ? (
              <div className="py-8 px-4 rounded-lg bg-[#0E0D0B] border border-dashed velvet-hairline text-center text-xs text-[#A88B64]">
                No guests seated yet. Add at least 4 unique member names above to compose a script.
              </div>
            ) : (
              playerNames.map((name, idx) => (
                <div
                  key={`${name}-${idx}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0E0D0B] border velvet-hairline"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full border border-[#A88B64]/50 flex items-center justify-center text-[11px] text-[#A88B64] tabular-nums shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-sm text-[#E0C097] truncate">{name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        assignSeatAsHost(idx);
                        setFeedback({
                          tone: 'ok',
                          text: `${name} is now tonight’s Host (removed from player seats).`,
                        });
                      }}
                      className="px-2 py-1 rounded border velvet-hairline text-[10px] uppercase tracking-wider text-[#A88B64] hover:text-[#E0C097] hover:border-[#E0C097]/50"
                      title={`Assign ${name} as tonight’s Host`}
                    >
                      Host
                    </button>
                    <button
                      type="button"
                      onClick={() => movePlayer(idx, idx - 1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded text-[#A88B64] hover:text-[#E0C097] disabled:opacity-30"
                      aria-label="Move seat up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePlayer(idx, idx + 1)}
                      disabled={idx === playerNames.length - 1}
                      className="p-1.5 rounded text-[#A88B64] hover:text-[#E0C097] disabled:opacity-30"
                      aria-label="Move seat down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removePlayer(idx);
                        showToast({
                          id: `remove-${name}`,
                          tone: 'gold',
                          message: `Removed ${name} from Seat ${idx + 1}`,
                          onUndo: () => addPlayer(name),
                        });
                      }}
                      className="p-2 min-w-[38px] min-h-[38px] rounded-lg text-[#A88B64] hover:text-[#F09A9B] flex items-center justify-center"
                      aria-label={`Remove ${name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Saved Rosters + Next Step */}
        <div className="lg:col-span-5 space-y-5">
          <div className="velvet-card rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b velvet-hairline pb-3">
              <Users className="w-4 h-4 text-[#E0C097]" />
              <h3 className="font-display text-base tracking-wider text-[#E0C097]">
                SAVED ROSTERS
              </h3>
            </div>

            <form onSubmit={handleSaveRoster} className="flex gap-2">
              <input
                value={rosterName}
                onChange={(e) => {
                  setRosterName(e.target.value);
                  if (rosterFeedback) setRosterFeedback(null);
                }}
                placeholder="Save current table as..."
                className="flex-1 bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-1.5 text-xs text-[#E0C097] placeholder:text-[#A88B64]/50 focus:outline-none focus:border-[#E0C097]"
              />
              <button
                type="submit"
                disabled={playerNames.length === 0 || !normalizePlayerName(rosterName) || savingRoster}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#E0C097]/40 text-xs text-[#E0C097] hover:bg-[#E0C097]/10 disabled:opacity-40"
              >
                <BookmarkPlus className="w-3.5 h-3.5" /> {savingRoster ? 'Saving...' : 'Save'}
              </button>
            </form>

            {rosterFeedback && (
              <p
                className={`text-[11px] ${
                  rosterFeedback.tone === 'warn' ? 'text-[#F09A9B]' : 'text-[#86D3AE]'
                }`}
              >
                {rosterFeedback.text}
              </p>
            )}

            <div className="space-y-2">
              {savedRosters.length === 0 ? (
                <p className="text-xs text-[#A88B64] py-4 text-center">
                  No saved rosters yet. Add guests and save your own group above.
                </p>
              ) : (
                savedRosters.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-[#0E0D0B] border velvet-hairline"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        loadRoster(r.id);
                        setFeedback({
                          tone: 'ok',
                          text: `Loaded "${r.name}" (${r.playerNames.length} seats).`,
                        });
                      }}
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="text-xs font-medium text-[#E0C097] truncate">{r.name}</p>
                      <p className="text-[11px] text-[#A88B64] tabular-nums">
                        {r.playerNames.length} seats · {r.playerNames.slice(0, 3).join(', ')}
                        {r.playerNames.length > 3 ? '...' : ''}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRoster(r.id)}
                      className="p-1.5 text-[#A88B64] hover:text-[#F09A9B]"
                      aria-label={`Delete ${r.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={playerNames.length < 4}
            onClick={() => {
              generateScript();
              setActiveStep('composer');
            }}
            className="w-full py-3.5 px-5 rounded-xl bg-[#E0C097] text-[#0E0D0B] font-display text-sm font-semibold tracking-[0.18em] uppercase hover:bg-[#ebd1ad] disabled:opacity-40 flex items-center justify-center gap-2 transition"
          >
            Compose Balanced Script <ArrowRight className="w-4 h-4" />
          </button>

          {/* Resume Mode A Game From Another Device */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const clean = transferCode.trim().toUpperCase();
              if (clean.length !== 4 || claimingTransfer) return;
              setClaimingTransfer(true);
              setTransferErr(null);
              try {
                const { hostName: hName, state } = await claimTabletopHandoff(clean);
                restoreTransferredGame(state, hName);
                setTransferCode('');
              } catch (err) {
                setTransferErr(err instanceof Error ? err.message : 'Transfer code not found.');
              } finally {
                setClaimingTransfer(false);
              }
            }}
            className="velvet-card rounded-xl p-4 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-xs text-[#E0C097]">
              <Smartphone className="w-3.5 h-3.5 text-[#A88B64]" />
              <span className="font-display tracking-wider uppercase text-xs">
                Move Game From Another Device
              </span>
            </div>
            <div className="flex gap-2">
              <input
                value={transferCode}
                onChange={(e) => setTransferCode(e.target.value.toUpperCase().slice(0, 4))}
                placeholder="4-char code"
                maxLength={4}
                className="flex-1 bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-1.5 text-xs tracking-[0.28em] uppercase text-[#E0C097] placeholder:tracking-normal placeholder:text-[#A88B64]/50 focus:outline-none focus:border-[#E0C097]"
              />
              <button
                type="submit"
                disabled={transferCode.trim().length !== 4 || claimingTransfer}
                className="px-3 py-1.5 rounded-md border border-[#E0C097]/40 text-xs text-[#E0C097] hover:bg-[#E0C097]/10 disabled:opacity-40"
              >
                {claimingTransfer ? 'Loading...' : 'Resume'}
              </button>
            </div>
            {transferErr && <p className="text-[11px] text-[#F09A9B]">{transferErr}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
