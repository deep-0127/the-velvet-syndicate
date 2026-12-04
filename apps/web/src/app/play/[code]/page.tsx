'use client';

import Image from 'next/image';
import Link from 'next/link';
import { use, useCallback, useEffect, useRef, useState } from 'react';
import { getRoleDef, type NightActionType, type RoleId, type VoteChoice } from '@velvet/engine';
import {
  broadcastRoomPing,
  callRoomApi,
  fetchAuthorizedPlayerView,
  loadCachedPlayerView,
  loadGuestSession,
  normalizePin,
  saveCachedPlayerView,
  setPlayerRoomPin,
  subscribeToRoomPings,
  validatePin,
  type AuthorizedPlayerView,
} from '@/lib/roomApi';
import { VELVET_CREST_BLUR } from '@/lib/blurPlaceholders';
import { RoleEmblem } from '@/components/RoleEmblem';
import { RoleCodexModal, type CodexTarget } from '@/components/RoleCodexModal';
import { IssueReporterModal } from '@/components/IssueReporterModal';
import { PlayerHudSkeleton } from '@/components/NoirSkeleton';
import { useUndoToast } from '@/components/UndoToastProvider';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  EyeOff,
  Fingerprint,
  Flag,
  Flame,
  Gavel,
  Inbox,
  Lock,
  Moon,
  RefreshCw,
  Sun,
  Users,
} from 'lucide-react';

function actionTypeForPerceivedRole(roleId: RoleId): NightActionType | null {
  switch (roleId) {
    case 'jailer':
      return 'jail';
    case 'poisoner':
      return 'poison';
    case 'escort':
    case 'consort':
      return 'roleblock';
    case 'fixer':
      return 'swap';
    case 'puppeteer':
      return 'redirect';
    case 'framer':
      return 'frame';
    case 'janitor':
      return 'clean';
    case 'bailiff':
      return 'silence';
    case 'blackmailer':
      return 'blackmail';
    case 'veteran':
      return 'alert';
    case 'survivor':
      return 'vest';
    case 'doctor':
    case 'back_alley_doc':
      return 'protect';
    case 'bodyguard':
      return 'bodyguard';
    case 'godfather':
    case 'mafioso':
      return 'mafia_kill';
    case 'vigilante':
      return 'vigilante_shoot';
    case 'serial_killer':
      return 'serial_killer_stab';
    case 'arsonist':
      return 'arsonist_douse';
    case 'detective':
      return 'detective_investigate';
    case 'sheriff':
      return 'sheriff_investigate';
    case 'consigliere':
      return 'consigliere_investigate';
    case 'lookout':
      return 'lookout_watch';
    case 'tracker':
      return 'tracker_follow';
    default:
      return null;
  }
}

export default function PlayerLiveHudPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const roomCode = code.toUpperCase();
  const { showToast } = useUndoToast();

  const [view, setView] = useState<AuthorizedPlayerView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [codexTarget, setCodexTarget] = useState<CodexTarget>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const [stealthDim, setStealthDim] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);

  // Recovery PIN drawer state
  const [pinDrawerOpen, setPinDrawerOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [pinSaving, setPinSaving] = useState(false);

  // Hold-to-Peek state
  const [holdPct, setHoldPct] = useState(0);
  const [peeking, setPeeking] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);

  // Night Action & Day Vote state
  const [targetId, setTargetId] = useState('');
  const [secondaryTargetId, setSecondaryTargetId] = useState('');
  const [actionLocked, setActionLocked] = useState(false);
  const [nomineeId, setNomineeId] = useState('');
  const [voteLocked, setVoteLocked] = useState<VoteChoice | null>(null);

  const refreshView = useCallback(async () => {
    const session = loadGuestSession(roomCode);
    if (!session) {
      setError('No guest session found for this room. Rejoin using your Name & PIN.');
      return;
    }
    try {
      const data = await fetchAuthorizedPlayerView(roomCode, session.guestTokenHash);
      if (data.error) {
        setError(data.error);
      } else {
        setView(data);
        saveCachedPlayerView(roomCode, data);
        setError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync room state.');
    }
  }, [roomCode]);

  useEffect(() => {
    const cached = loadCachedPlayerView(roomCode);
    if (cached) setView(cached);
    refreshView();
    const unsub = subscribeToRoomPings(roomCode, refreshView);
    const interval = setInterval(refreshView, 4500);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [roomCode, refreshView]);

  useEffect(() => {
    setActionLocked(false);
    setVoteLocked(null);
  }, [view?.room.round, view?.room.phase]);

  const handleSaveRecoveryPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const session = loadGuestSession(roomCode);
    if (!session) return;
    const clean = normalizePin(newPin);
    if (!validatePin(clean)) {
      showToast({
        id: 'pin-invalid',
        tone: 'crimson',
        message: 'PIN must be 4 to 6 digits.',
      });
      return;
    }
    setPinSaving(true);
    try {
      await setPlayerRoomPin({ session, pin: clean });
      setNewPin('');
      setPinDrawerOpen(false);
      showToast({
        id: 'pin-saved',
        tone: 'emerald',
        message: 'Recovery PIN saved for this room',
        detail: 'Reconnect anytime with your Name + PIN',
      });
      await refreshView();
    } catch (err) {
      showToast({
        id: 'pin-err',
        tone: 'crimson',
        message: err instanceof Error ? err.message : 'Could not save recovery PIN.',
      });
    } finally {
      setPinSaving(false);
    }
  };

  const startHold = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    startRef.current = performance.now();
    const tick = (now: number) => {
      if (startRef.current === null) return;
      const pct = Math.min(100, ((now - startRef.current) / 500) * 100);
      setHoldPct(pct);
      if (pct >= 100) {
        setPeeking(true);
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(25);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const stopHold = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    startRef.current = null;
    setHoldPct(0);
    setPeeking(false);
  };

  const handleLockNightAction = async (overrideType?: NightActionType) => {
    const session = loadGuestSession(roomCode);
    if (!session || !view?.self.perceived_role) return;
    const actionType =
      overrideType ?? actionTypeForPerceivedRole(view.self.perceived_role as RoleId);
    if (!actionType) return;

    const prevLocked = actionLocked;
    const prevTarget = targetId;
    setActionLocked(true);
    const targetName = view.seats.find((s) => s.id === targetId)?.nickname;
    showToast({
      id: 'night-action-lock',
      tone: 'emerald',
      message: targetName ? `Locked on ${targetName}` : 'Night action locked in',
      undoLabel: 'Change',
      onUndo: () => {
        setActionLocked(false);
        setTargetId(prevTarget);
      },
    });

    try {
      await callRoomApi({
        action: 'submit_night_action',
        room_code: roomCode,
        guest_token: session.guestToken,
        action_type: actionType,
        target_id: targetId || null,
        secondary_target_id: secondaryTargetId || null,
      });
      await broadcastRoomPing(roomCode);
    } catch (err) {
      setActionLocked(prevLocked);
      showToast({
        id: 'night-action-error',
        tone: 'crimson',
        message: err instanceof Error ? err.message : 'Failed to lock in action.',
      });
    }
  };

  const handleCastVote = useCallback(
    async (choice: VoteChoice) => {
      const session = loadGuestSession(roomCode);
      if (!session || !nomineeId || !view) return;
      const prevVote = voteLocked;
      setVoteLocked(choice);
      const nomineeName = view.seats.find((s) => s.id === nomineeId)?.nickname ?? 'Guest';
      showToast({
        id: 'day-vote-lock',
        tone: choice === 'guilty' ? 'crimson' : choice === 'innocent' ? 'emerald' : 'gold',
        message: `${choice.toUpperCase()} on ${nomineeName}`,
        undoLabel: 'Undo',
        onUndo: () => setVoteLocked(prevVote),
      });

      try {
        await callRoomApi({
          action: 'submit_day_vote',
          room_code: roomCode,
          guest_token: session.guestToken,
          nominee_id: nomineeId,
          choice,
        });
        await broadcastRoomPing(roomCode);
      } catch (err) {
        setVoteLocked(prevVote);
        showToast({
          id: 'day-vote-error',
          tone: 'crimson',
          message: err instanceof Error ? err.message : 'Failed to submit vote.',
        });
      }
    },
    [roomCode, nomineeId, view, voteLocked, showToast]
  );

  useEffect(() => {
    if (!view || !nomineeId) return;
    if (view.room.phase !== 'day_voting' && view.room.phase !== 'day_discussion') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'g') handleCastVote('guilty');
      else if (key === 'i') handleCastVote('innocent');
      else if (key === 'a') handleCastVote('abstain');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, nomineeId, handleCastVote]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 pt-safe pb-safe phase-night-ambient">
        <div className="velvet-card-crimson max-w-md w-full rounded-2xl p-6 text-center space-y-4">
          <h1 className="font-display text-2xl text-[#EAE0E0]">Session Interrupted</h1>
          <p className="text-xs text-[#DEBFBD]">{error}</p>
          <Link
            href={`/join/${roomCode}`}
            prefetch
            className="inline-flex items-center justify-center px-5 py-3 min-h-[48px] rounded-xl bg-[#7E191B] text-[#FFDDB3] text-xs font-semibold uppercase tracking-widest"
          >
            Rejoin Room {roomCode} With Name &amp; PIN
          </Link>
        </div>
      </div>
    );
  }

  if (!view) {
    return <PlayerHudSkeleton roomCode={roomCode} />;
  }

  const perceivedRole = view.self.perceived_role as RoleId | null;
  const roleDef = perceivedRole ? getRoleDef(perceivedRole) : null;
  const nightActionType = perceivedRole ? actionTypeForPerceivedRole(perceivedRole) : null;
  const livingSeats = view.seats.filter((s) => s.alive);
  const isNight = view.room.phase === 'night';
  const isTrial = view.room.phase === 'day_voting';
  const isDay =
    isTrial ||
    view.room.phase === 'day_discussion' ||
    view.room.phase === 'morning_gazette';
  const phaseAmbientClass = isNight
    ? 'phase-night-ambient'
    : isTrial
    ? 'phase-trial-ambient'
    : isDay
    ? 'phase-dawn-ambient'
    : 'velvet-surface';

  return (
    <div
      className={`min-h-screen pb-14 pb-safe transition-all duration-500 ${phaseAmbientClass} ${
        stealthDim ? 'brightness-[0.38]' : ''
      }`}
    >
      <header className="sticky top-0 z-30 bg-[#110D0D]/90 backdrop-blur-xl pt-safe shadow-[0_4px_24px_rgba(0,0,0,0.45)]">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 ring-1 ring-[#E8C08C]/40">
              <Image
                src="/logo.png"
                alt="TVS"
                width={32}
                height={32}
                placeholder="blur"
                blurDataURL={VELVET_CREST_BLUR}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="font-mono-code text-[10px] tracking-[0.2em] text-[#E8C08C] uppercase truncate tabular-nums">
                #{view.room.code} · R{view.room.round}
              </p>
              <p className="font-display text-sm text-[#EAE0E0] truncate leading-tight">
                {view.self.nickname}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono-code uppercase tracking-wider ${
                isNight
                  ? 'bg-[#7E191B]/45 text-[#FFB3AE]'
                  : isDay
                  ? 'bg-[#E8C08C]/15 text-[#E8C08C]'
                  : 'bg-[#231E1E] text-[#A68A88]'
              }`}
            >
              {isNight ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
              <span>{isNight ? 'Night' : isTrial ? 'Trial' : isDay ? 'Dawn' : 'Lobby'}</span>
            </span>
            <button
              type="button"
              onClick={() => setPinDrawerOpen((v) => !v)}
              className={`p-2 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition ${
                pinDrawerOpen || view.self.has_pin
                  ? 'text-[#E8C08C] hover:bg-white/5'
                  : 'text-[#FFB3AE] bg-[#7E191B]/30'
              }`}
              aria-label="Room Recovery PIN"
              title={view.self.has_pin ? 'Update Room PIN' : 'Set Room Recovery PIN'}
            >
              <Lock className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setStealthDim((v) => !v)}
              className={`p-2 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition ${
                stealthDim ? 'bg-[#7E191B] text-[#FFDDB3]' : 'text-[#A68A88] hover:text-[#E8C08C]'
              }`}
              aria-label="Toggle Stealth Screen Dimmer"
              title="Stealth Dimmer"
            >
              <EyeOff className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCodexTarget('browse')}
              className="p-2 min-w-[40px] min-h-[40px] rounded-xl text-[#E8C08C] hover:bg-white/5 flex items-center justify-center transition"
              aria-label="Open Role Codex"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={refreshView}
              className="p-2 min-w-[40px] min-h-[40px] rounded-xl text-[#A68A88] hover:text-[#EAE0E0] flex items-center justify-center transition"
              aria-label="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIssueOpen(true)}
              className="p-2 min-w-[40px] min-h-[40px] rounded-xl text-[#A68A88] hover:text-[#EAE0E0] flex items-center justify-center transition"
              aria-label="Report an Issue"
            >
              <Flag className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-5 space-y-5">
        {/* Inline Recovery PIN Update Drawer */}
        {pinDrawerOpen && (
          <form
            onSubmit={handleSaveRecoveryPin}
            className="bg-[#1F1A1A] border border-[#E8C08C]/35 rounded-2xl p-4 space-y-3 animate-reveal-pop"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#E8C08C]">
                {view.self.has_pin ? 'UPDATE ROOM RECOVERY PIN' : 'SET ROOM RECOVERY PIN'}
              </p>
              <button
                type="button"
                onClick={() => setPinDrawerOpen(false)}
                className="text-[11px] text-[#A68A88] hover:text-[#EAE0E0]"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-[#DEBFBD]">
              If your connection drops, reopen <code className="text-[#E8C08C]">/join/{roomCode}</code>{' '}
              and enter <strong className="text-[#EAE0E0]">{view.self.nickname}</strong> + your PIN.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(normalizePin(e.target.value))}
                placeholder="4–6 digit PIN"
                className="flex-1 bg-[#110D0D] border velvet-hairline rounded-xl px-3 py-2 text-sm font-mono-code tracking-[0.25em] text-[#EAE0E0] focus:outline-none focus:border-[#E8C08C]"
              />
              <button
                type="submit"
                disabled={pinSaving}
                className="px-4 py-2 rounded-xl bg-[#E8C08C] text-[#110D0D] text-xs font-semibold uppercase tracking-wider disabled:opacity-50"
              >
                {pinSaving ? 'Saving...' : 'Save PIN'}
              </button>
            </div>
          </form>
        )}

        {/* Visual-First Centerpiece: Hold Wax Seal to Peek */}
        {roleDef ? (
          <div
            onPointerDown={startHold}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            className={`rounded-2xl p-6 text-center select-none touch-none cursor-pointer transition-all ${
              peeking
                ? roleDef.faction === 'syndicate'
                  ? 'bg-gradient-to-b from-[#2f1214] to-[#171010] ring-1 ring-[#FFB3AE]/40 shadow-[0_0_50px_rgba(126,25,27,0.45)]'
                  : roleDef.faction === 'town'
                  ? 'bg-gradient-to-b from-[#16212e] to-[#131518] ring-1 ring-[#9CC2E8]/35'
                  : 'bg-gradient-to-b from-[#292016] to-[#171310] ring-1 ring-[#E8C08C]/40'
                : 'bg-[#1F1A1A] shadow-[0_18px_45px_rgba(0,0,0,0.5)]'
            }`}
          >
            {peeking ? (
              <div className="space-y-3 animate-reveal-pop">
                <div className="w-16 h-16 mx-auto rounded-full bg-[#110D0D] ring-1 ring-[#E8C08C]/45 flex items-center justify-center">
                  <RoleEmblem emblem={roleDef.emblem} faction={roleDef.faction} size={32} />
                </div>
                <p className="font-mono-code text-[10px] uppercase tracking-[0.26em] text-[#E8C08C]">
                  {roleDef.faction === 'syndicate' ? 'THE VELVET SYNDICATE' : roleDef.faction}
                </p>
                <h2 className="font-display text-3xl tracking-wider text-[#EAE0E0]">
                  {roleDef.name}
                </h2>
                <p className="text-sm text-[#DEBFBD] max-w-sm mx-auto leading-relaxed">
                  {roleDef.ability}
                </p>

                {view.teammates.length > 0 && (
                  <div className="mt-3 p-3 rounded-xl bg-[#7E191B]/30 text-xs">
                    <p className="font-mono-code text-[10px] uppercase tracking-widest text-[#FFB3AE] mb-1">
                      SYNDICATE ALLIES
                    </p>
                    <p className="text-[#EAE0E0] font-medium">
                      {view.teammates
                        .map((t) => `${t.nickname} · ${getRoleDef(t.role as RoleId).name}`)
                        .join('  /  ')}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3.5 py-2">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="none"
                      stroke="rgba(232,192,140,0.18)"
                      strokeWidth="4"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="none"
                      stroke="#E8C08C"
                      strokeWidth="4"
                      strokeDasharray={276.46}
                      strokeDashoffset={276.46 * (1 - holdPct / 100)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-3 rounded-full bg-gradient-to-br from-[#9C1E21] to-[#5B0E11] ring-1 ring-[#FFB3AE]/35 flex items-center justify-center animate-seal-pulse shadow-xl">
                    <Fingerprint className="w-8 h-8 text-[#FFDDB3]" />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <p className="font-display text-lg tracking-wider text-[#EAE0E0]">
                    Hold Seal to Reveal Role
                  </p>
                  <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#A68A88]">
                    {view.self.alive
                      ? 'Tilt screen down · Snaps shut on release'
                      : `Eliminated · Ghost Ballot ${view.self.ghost_vote_used ? 'Used' : 'Ready'}`}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#1F1A1A] rounded-2xl p-7 text-center space-y-2 shadow-xl">
            <p className="font-mono-code text-[10px] uppercase tracking-[0.28em] text-[#E8C08C]">
              SEAT {String(view.self.seat_index + 1).padStart(2, '0')} · WAITING FOR DEAL
            </p>
            <h2 className="font-display text-2xl text-[#EAE0E0]">{view.self.nickname}</h2>
            <p className="font-editorial italic text-base text-[#DEBFBD]">
              Your sealed dossier will appear the moment the Host deals the table.
            </p>
          </div>
        )}

        {/* Night Action */}
        {view.room.phase === 'night' && view.self.alive && nightActionType && (
          <div className="bg-[#1F1A1A] rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg tracking-wide text-[#EAE0E0] flex items-center gap-2">
                <Moon className="w-4 h-4 text-[#FFB3AE]" />
                Night {view.room.round} Move
              </h3>
              {actionLocked && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2D6A4F]/30 text-[11px] font-mono-code text-[#86D3AE]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> SEALED
                </span>
              )}
            </div>

            {nightActionType === 'alert' || nightActionType === 'vest' ? (
              <button
                type="button"
                onClick={() => handleLockNightAction(nightActionType)}
                className="w-full py-4 min-h-[54px] rounded-xl bg-[#7E191B] hover:bg-[#961F22] text-[#FFDDB3] font-display text-base font-semibold tracking-wider uppercase active:scale-[0.98] transition"
              >
                {nightActionType === 'alert' ? 'Activate Veteran Alert' : 'Equip Survivor Vest'}
              </button>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  {livingSeats.map((s) => {
                    const selected = targetId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setTargetId(s.id)}
                        className={`p-3 min-h-[56px] rounded-xl text-left transition active:scale-[0.97] flex items-center gap-3 ${
                          selected
                            ? 'bg-[#2E2929] ring-1 ring-[#FFB3AE]/60 text-[#EAE0E0]'
                            : 'bg-[#231E1E] text-[#DEBFBD] hover:bg-[#2E2929]'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-lg font-mono-code text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums ${
                            selected
                              ? 'bg-[#7E191B] text-[#FFDDB3]'
                              : 'bg-[#110D0D] text-[#E8C08C]'
                          }`}
                        >
                          {String(s.seat_index + 1).padStart(2, '0')}
                        </span>
                        <span className="text-sm font-medium truncate flex-1">{s.nickname}</span>
                        {selected && <Check className="w-4 h-4 text-[#FFB3AE] shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {(nightActionType === 'swap' || nightActionType === 'redirect') && (
                  <div className="space-y-2">
                    <p className="font-mono-code text-[10px] uppercase tracking-[0.22em] text-[#E8C08C]">
                      Second Seat
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {livingSeats.map((s) => {
                        const selected = secondaryTargetId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSecondaryTargetId(s.id)}
                            className={`p-3 min-h-[52px] rounded-xl text-left transition active:scale-[0.97] flex items-center gap-3 ${
                              selected
                                ? 'bg-[#2E2929] ring-1 ring-[#E8C08C]/60 text-[#EAE0E0]'
                                : 'bg-[#231E1E] text-[#DEBFBD]'
                            }`}
                          >
                            <span className="w-8 h-8 rounded-lg bg-[#110D0D] text-[#E8C08C] font-mono-code text-xs flex items-center justify-center shrink-0 tabular-nums">
                              {String(s.seat_index + 1).padStart(2, '0')}
                            </span>
                            <span className="text-sm font-medium truncate flex-1">
                              {s.nickname}
                            </span>
                            {selected && <Check className="w-4 h-4 text-[#E8C08C] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!targetId}
                    onClick={() => handleLockNightAction()}
                    className="flex-1 py-4 min-h-[54px] rounded-xl bg-[#7E191B] hover:bg-[#961F22] text-[#FFDDB3] font-display text-base font-semibold tracking-wider uppercase disabled:opacity-35 active:scale-[0.98] transition shadow-lg"
                  >
                    Seal Night Move
                  </button>
                  {perceivedRole === 'arsonist' && (
                    <button
                      type="button"
                      onClick={() => handleLockNightAction('arsonist_ignite')}
                      className="px-4 py-4 min-h-[54px] rounded-xl bg-[#E8C08C] text-[#110D0D] font-display text-sm font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                    >
                      <Flame className="w-4 h-4" /> Ignite
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Day Verdict */}
        {(view.room.phase === 'day_voting' || view.room.phase === 'day_discussion') &&
          (view.self.alive || !view.self.ghost_vote_used) && (
            <div className="bg-[#1F1A1A] rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg tracking-wide text-[#EAE0E0] flex items-center gap-2">
                  <Gavel className="w-4 h-4 text-[#E8C08C]" />
                  Day {view.room.round} Verdict {!view.self.alive ? '· Ghost' : ''}
                </h3>
                {voteLocked && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#7E191B]/40 text-[10px] font-mono-code text-[#FFB3AE] uppercase">
                    {voteLocked}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {livingSeats.map((s) => {
                  const selected = nomineeId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setNomineeId(s.id)}
                      className={`p-3 min-h-[52px] rounded-xl text-left transition active:scale-[0.97] flex items-center gap-2.5 ${
                        selected
                          ? 'bg-[#2E2929] ring-1 ring-[#E8C08C]/65 text-[#EAE0E0]'
                          : 'bg-[#231E1E] text-[#DEBFBD]'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-lg bg-[#110D0D] text-[#E8C08C] font-mono-code text-xs flex items-center justify-center shrink-0 tabular-nums">
                        {String(s.seat_index + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-medium truncate flex-1">{s.nickname}</span>
                      {selected && <Check className="w-4 h-4 text-[#E8C08C] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { choice: 'guilty', kbd: 'G' },
                    { choice: 'innocent', kbd: 'I' },
                    { choice: 'abstain', kbd: 'A' },
                  ] as const
                ).map(({ choice, kbd }) => (
                  <button
                    key={choice}
                    type="button"
                    disabled={!nomineeId}
                    onClick={() => handleCastVote(choice)}
                    className={`py-3.5 min-h-[52px] rounded-xl font-display text-sm uppercase tracking-wider disabled:opacity-35 active:scale-[0.97] transition inline-flex items-center justify-center gap-1.5 ${
                      voteLocked === choice
                        ? choice === 'guilty'
                          ? 'bg-[#7E191B] text-[#FFDDB3]'
                          : choice === 'innocent'
                          ? 'bg-[#2D6A4F] text-[#EAE0E0]'
                          : 'bg-[#E8C08C] text-[#110D0D]'
                        : 'bg-[#231E1E] text-[#EAE0E0] hover:bg-[#2E2929]'
                    }`}
                  >
                    <span>{choice}</span>
                    <kbd className="hidden md:inline-flex px-1.5 py-0.5 rounded bg-black/35 text-[9px] font-mono text-[#A68A88]">
                      {kbd}
                    </kbd>
                  </button>
                ))}
              </div>
            </div>
          )}

        {/* Collapsible Gazette & Private Clues Drawer */}
        <div className="bg-[#1F1A1A] rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setInboxOpen((v) => !v)}
            className="w-full px-5 py-4 min-h-[54px] flex items-center justify-between text-left hover:bg-white/[0.02] transition"
          >
            <span className="inline-flex items-center gap-2.5 font-display text-base text-[#EAE0E0]">
              <Inbox className="w-4 h-4 text-[#E8C08C]" />
              Gazette &amp; Clues
              {view.events.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#2E2929] font-mono-code text-[10px] text-[#E8C08C] tabular-nums">
                  {view.events.length}
                </span>
              )}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#A68A88] transition-transform ${
                inboxOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {inboxOpen && (
            <div className="px-4 pb-4 space-y-2 max-h-72 overflow-y-auto">
              {view.events.length === 0 ? (
                <p className="text-xs text-[#A68A88] px-1">No dispatches yet.</p>
              ) : (
                [...view.events].reverse().map((evt) => (
                  <div
                    key={evt.id}
                    className={`p-3.5 rounded-xl text-xs space-y-1 ${
                      evt.visibility === 'private'
                        ? 'bg-[#192820] text-[#EAE0E0]'
                        : evt.visibility === 'syndicate'
                        ? 'bg-[#2B1415] text-[#EAE0E0]'
                        : 'bg-[#EFE5D2] text-[#1A1513]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{evt.title}</span>
                      <span className="font-mono-code text-[10px] uppercase opacity-70 tabular-nums">
                        R{evt.round}
                      </span>
                    </div>
                    <p className="opacity-90 leading-relaxed">{evt.message}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Collapsible Table Roster */}
        <div className="bg-[#1F1A1A] rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setRosterOpen((v) => !v)}
            className="w-full px-5 py-4 min-h-[54px] flex items-center justify-between text-left hover:bg-white/[0.02] transition"
          >
            <span className="inline-flex items-center gap-2.5 font-display text-base text-[#EAE0E0] tabular-nums">
              <Users className="w-4 h-4 text-[#E8C08C]" />
              Seated Guests ({livingSeats.length}/{view.seats.length} Alive)
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#A68A88] transition-transform ${
                rosterOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {rosterOpen && (
            <div className="px-4 pb-4 grid grid-cols-2 gap-2">
              {view.seats.map((s) => (
                <div
                  key={s.id}
                  className={`p-3 rounded-xl bg-[#231E1E] text-xs ${s.alive ? '' : 'opacity-50'}`}
                >
                  <p
                    className={`font-medium truncate tabular-nums ${
                      s.alive ? 'text-[#EAE0E0]' : 'line-through text-[#A68A88]'
                    }`}
                  >
                    {String(s.seat_index + 1).padStart(2, '0')}. {s.nickname}
                  </p>
                  <p className="text-[10px] text-[#A68A88] mt-0.5">
                    {s.revealed_role
                      ? getRoleDef(s.revealed_role as RoleId).name
                      : s.cleaned_by_janitor
                      ? 'Cleaned Scene'
                      : s.alive
                      ? 'Alive'
                      : 'Eliminated'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <RoleCodexModal
        roleId={codexTarget}
        onSelectRole={(id) => setCodexTarget(id)}
        onClose={() => setCodexTarget(null)}
      />
      <IssueReporterModal
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        phase={`live_${view.room.phase}_r${view.room.round}`}
        consoleErrors={[]}
      />
    </div>
  );
}
