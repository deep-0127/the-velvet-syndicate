'use client';

import Image from 'next/image';
import Link from 'next/link';
import { use, useCallback, useEffect, useRef, useState } from 'react';
import { getRoleDef, type NightActionType, type RoleId, type VoteChoice } from '@velvet/engine';
import {
  broadcastRoomPing,
  callRoomApi,
  fetchAuthorizedPlayerView,
  loadGuestSession,
  subscribeToRoomPings,
  type AuthorizedPlayerView,
} from '@/lib/roomApi';
import { RoleEmblem } from '@/components/RoleEmblem';
import { RoleCodexModal, type CodexTarget } from '@/components/RoleCodexModal';
import { IssueReporterModal } from '@/components/IssueReporterModal';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Fingerprint,
  Flag,
  Flame,
  Gavel,
  Inbox,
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

  const [view, setView] = useState<AuthorizedPlayerView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [codexTarget, setCodexTarget] = useState<CodexTarget>(null);
  const [issueOpen, setIssueOpen] = useState(false);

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
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const refreshView = useCallback(async () => {
    const session = loadGuestSession(roomCode);
    if (!session) {
      setError('No guest session found for this room.');
      return;
    }
    try {
      const data = await fetchAuthorizedPlayerView(roomCode, session.guestTokenHash);
      if (data.error) {
        setError(data.error);
      } else {
        setView(data);
        setError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync room state.');
    }
  }, [roomCode]);

  useEffect(() => {
    refreshView();
    const unsub = subscribeToRoomPings(roomCode, refreshView);
    const interval = setInterval(refreshView, 4500);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [roomCode, refreshView]);

  // Reset lock flags when round or phase changes
  useEffect(() => {
    setActionLocked(false);
    setVoteLocked(null);
    setStatusMsg(null);
  }, [view?.room.round, view?.room.phase]);

  const startHold = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    startRef.current = performance.now();
    const tick = (now: number) => {
      if (startRef.current === null) return;
      const pct = Math.min(100, ((now - startRef.current) / 550) * 100);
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

    try {
      await callRoomApi({
        action: 'submit_night_action',
        room_code: roomCode,
        guest_token: session.guestToken,
        action_type: actionType,
        target_id: targetId || null,
        secondary_target_id: secondaryTargetId || null,
      });
      setActionLocked(true);
      setStatusMsg('Night action locked in.');
      await broadcastRoomPing(roomCode);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to lock in action.');
    }
  };

  const handleCastVote = async (choice: VoteChoice) => {
    const session = loadGuestSession(roomCode);
    if (!session || !nomineeId) return;
    try {
      await callRoomApi({
        action: 'submit_day_vote',
        room_code: roomCode,
        guest_token: session.guestToken,
        nominee_id: nomineeId,
        choice,
      });
      setVoteLocked(choice);
      setStatusMsg(`Ballot locked: ${choice.toUpperCase()}.`);
      await broadcastRoomPing(roomCode);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to submit vote.');
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="velvet-card-crimson max-w-md w-full rounded-2xl p-6 text-center space-y-4">
          <h1 className="font-display text-xl text-[#F2DAB5]">SESSION EXPIRED OR MISSING</h1>
          <p className="text-xs text-[#A88B64]">{error}</p>
          <Link
            href={`/join/${roomCode}`}
            className="inline-block px-5 py-3 rounded-xl bg-[#8F2426] text-[#F2DAB5] text-xs font-semibold uppercase tracking-widest"
          >
            Rejoin Room {roomCode}
          </Link>
        </div>
      </div>
    );
  }

  if (!view) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-xs text-[#A88B64] tracking-widest uppercase">
        <div className="w-12 h-12 rounded-2xl overflow-hidden border border-[#E0C097]/40 animate-pulse">
          <Image src="/logo.png" alt="TVS" width={48} height={48} className="w-full h-full object-cover" />
        </div>
        <span>Decrypting Private Dossier...</span>
      </div>
    );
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
    : '';

  return (
    <div className={`min-h-screen pb-14 pb-safe transition-colors duration-700 ${phaseAmbientClass}`}>
      {/* Sticky Atmospheric Phase Header */}
      <header className="sticky top-0 z-30 bg-[#0b0a09]/90 backdrop-blur-md border-b velvet-hairline">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#E0C097]/35 shrink-0">
              <Image src="/logo.png" alt="TVS" width={32} height={32} className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-[0.26em] text-[#A88B64] truncate">
                ROOM {view.room.code} · ROUND {view.room.round}
              </p>
              <p className="font-display text-xs tracking-[0.16em] text-[#F2DAB5] uppercase truncate">
                {view.self.nickname}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider border ${
                isNight
                  ? 'border-[#8F2426]/65 bg-[#8F2426]/20 text-[#F09A9B]'
                  : isDay
                  ? 'border-[#E0C097]/45 bg-[#E0C097]/12 text-[#F2DAB5]'
                  : 'velvet-hairline bg-[#141210] text-[#A88B64]'
              }`}
            >
              {isNight ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
              <span className="hidden xs:inline">{view.room.phase.replace(/_/g, ' ')}</span>
            </span>
            <button
              type="button"
              onClick={refreshView}
              className="p-2 min-w-[36px] min-h-[36px] rounded-xl border velvet-hairline text-[#A88B64] hover:text-[#E0C097] flex items-center justify-center"
              aria-label="Refresh"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCodexTarget('browse')}
              className="p-2 min-w-[36px] min-h-[36px] rounded-xl border border-[#E0C097]/30 text-[#E0C097] hover:border-[#E0C097]/70 flex items-center justify-center"
              aria-label="Open Role Codex"
            >
              <BookOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIssueOpen(true)}
              className="p-2 min-w-[36px] min-h-[36px] rounded-xl border velvet-hairline text-[#A88B64] hover:text-[#E0C097] flex items-center justify-center"
              aria-label="Report an Issue"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-5">
        {(isNight || isDay) && (
          <div
            className={`rounded-xl px-4 py-3 border text-center space-y-0.5 ${
              isNight
                ? 'border-[#8F2426]/60 bg-[#1a0b0c]/85'
                : isTrial
                ? 'border-[#b83235]/60 bg-[#211011]/85'
                : 'border-[#E0C097]/35 bg-[#191511]/85'
            }`}
          >
            <p className="font-display text-[11px] sm:text-xs tracking-[0.22em] text-[#F2DAB5] uppercase">
              {isNight
                ? `NIGHT ${view.room.round} · LIGHTS OUT`
                : isTrial
                ? `DAY ${view.room.round} · THE GAVEL IS RAISED`
                : `DAY ${view.room.round} · DAWN IN THE PARLOR`}
            </p>
            <p className="font-editorial italic text-xs sm:text-sm text-[#D6BE9B]">
              {isNight
                ? 'Keep your eyes down and your secrets veiled.'
                : isTrial
                ? 'Someone at this table is lying. Cast your verdict.'
                : 'Read the Midnight Gazette and question every alibi.'}
            </p>
          </div>
        )}
        {/* Hold-to-Peek Private Role Card */}
        {roleDef ? (
          <div
            onPointerDown={startHold}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            className={`rounded-2xl p-6 text-center select-none touch-none cursor-pointer transition-all border ${
              peeking
                ? roleDef.faction === 'syndicate'
                  ? 'border-[#b83235] bg-gradient-to-b from-[#2a1213] to-[#120c0c] shadow-[0_0_45px_rgba(143,36,38,0.38)]'
                  : roleDef.faction === 'town'
                  ? 'border-[#5b86b5] bg-gradient-to-b from-[#131d29] to-[#0f1114] shadow-[0_0_45px_rgba(61,96,133,0.3)]'
                  : 'border-[#E0C097] bg-gradient-to-b from-[#241d15] to-[#120f0c] shadow-[0_0_45px_rgba(224,192,151,0.24)]'
                : 'velvet-card-crimson'
            }`}
          >
            {peeking ? (
              <div className="space-y-3 animate-reveal-pop">
                <div className="w-16 h-16 mx-auto rounded-full bg-[#0b0a09] border border-[#E0C097]/55 flex items-center justify-center shadow-lg">
                  <RoleEmblem emblem={roleDef.emblem} faction={roleDef.faction} size={34} />
                </div>
                <p className="text-[10px] uppercase tracking-[0.26em] text-[#A88B64]">
                  {roleDef.faction === 'syndicate'
                    ? 'THE VELVET SYNDICATE'
                    : roleDef.faction.toUpperCase()}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl tracking-wider text-[#F2DAB5]">
                  {roleDef.name}
                </h2>
                <p className="text-xs sm:text-sm text-[#E0C097]/90 max-w-md mx-auto leading-relaxed">
                  {roleDef.ability}
                </p>

                {view.teammates.length > 0 && (
                  <div className="mt-3 p-3 rounded-xl bg-[#8F2426]/25 border border-[#8F2426]/60 text-xs">
                    <p className="text-[10px] uppercase tracking-widest text-[#F09A9B] mb-1">
                      SYNDICATE TEAMMATES
                    </p>
                    <p className="text-[#F2DAB5] font-medium">
                      {view.teammates
                        .map((t) => `${t.nickname} (${getRoleDef(t.role as RoleId).name})`)
                        .join(' · ')}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 py-2">
                <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="43"
                      fill="none"
                      stroke="rgba(168,139,100,0.25)"
                      strokeWidth="5"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="43"
                      fill="none"
                      stroke="#E0C097"
                      strokeWidth="5"
                      strokeDasharray={270.18}
                      strokeDashoffset={270.18 * (1 - holdPct / 100)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-2.5 rounded-full bg-gradient-to-br from-[#a82b2e] to-[#681417] border border-[#E0C097]/55 flex items-center justify-center animate-seal-pulse">
                    <Fingerprint className="w-7 h-7 text-[#F2DAB5]" />
                  </div>
                </div>
                <div className="text-center sm:text-left space-y-1">
                  <p className="font-display text-sm sm:text-base tracking-[0.2em] text-[#F2DAB5]">
                    HOLD WAX SEAL TO PEEK ROLE
                  </p>
                  <p className="text-xs text-[#A88B64]">
                    {view.self.alive
                      ? 'Press & hold 0.5s · Snaps shut on release'
                      : 'Eliminated — Ghost Ballot ' +
                        (view.self.ghost_vote_used ? 'Used' : 'Available 👻')}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="velvet-card-gold rounded-2xl p-6 text-center space-y-2.5">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#E0C097]">
              WAITING IN THE PARLOR
            </p>
            <h2 className="font-display text-xl sm:text-2xl text-[#F2DAB5]">
              SEATED AS {view.self.nickname.toUpperCase()}
            </h2>
            <p className="text-xs sm:text-sm text-[#A88B64] max-w-sm mx-auto">
              The Host will deal roles shortly. Keep this screen open—your secret dossier will
              appear automatically.
            </p>
          </div>
        )}

        {/* Night Action Selector — Tactile Tap-to-Select Cards on Mobile! */}
        {view.room.phase === 'night' && view.self.alive && nightActionType && (
          <div className="velvet-card-crimson rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-[#F09A9B]" />
                <h3 className="font-display text-sm tracking-[0.18em] text-[#F2DAB5]">
                  NIGHT {view.room.round} ACTION
                </h3>
              </div>
              {actionLocked && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2D6A4F]/25 border border-[#2D6A4F] text-[11px] text-[#86D3AE]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Locked In
                </span>
              )}
            </div>

            {nightActionType === 'alert' || nightActionType === 'vest' ? (
              <button
                type="button"
                onClick={() => handleLockNightAction(nightActionType)}
                className="w-full py-4 min-h-[50px] rounded-xl bg-gradient-to-r from-[#8F2426] to-[#a82b2e] text-[#F2DAB5] font-display text-xs font-semibold uppercase tracking-[0.2em] shadow-lg active:scale-[0.98] transition"
              >
                {nightActionType === 'alert'
                  ? 'Activate Veteran Alert Tonight'
                  : 'Equip Survivor Vest Tonight'}
              </button>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
                    Tap a Guest to Target
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {livingSeats.map((s) => {
                      const selected = targetId === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setTargetId(s.id)}
                          className={`p-3 min-h-[48px] rounded-xl border text-left transition active:scale-[0.97] flex items-center justify-between gap-2 ${
                            selected
                              ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#F2DAB5]'
                              : 'velvet-hairline bg-[#0b0a09] text-[#E0C097]/85 hover:border-[#A88B64]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">{s.nickname}</p>
                            <p className="text-[10px] text-[#A88B64]">Seat {s.seat_index + 1}</p>
                          </div>
                          {selected && <Check className="w-4 h-4 text-[#E0C097] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(nightActionType === 'swap' || nightActionType === 'redirect') && (
                  <div className="space-y-2">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
                      Tap Second Guest
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {livingSeats.map((s) => {
                        const selected = secondaryTargetId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSecondaryTargetId(s.id)}
                            className={`p-3 min-h-[48px] rounded-xl border text-left transition active:scale-[0.97] flex items-center justify-between gap-2 ${
                              selected
                                ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#F2DAB5]'
                                : 'velvet-hairline bg-[#0b0a09] text-[#E0C097]/85 hover:border-[#A88B64]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium truncate">{s.nickname}</p>
                              <p className="text-[10px] text-[#A88B64]">Seat {s.seat_index + 1}</p>
                            </div>
                            {selected && <Check className="w-4 h-4 text-[#E0C097] shrink-0" />}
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
                    className="flex-1 py-3.5 min-h-[48px] rounded-xl bg-[#E0C097] hover:bg-[#f0d6b0] text-[#0b0a09] font-display text-xs font-semibold uppercase tracking-[0.18em] disabled:opacity-35 active:scale-[0.98] transition"
                  >
                    Lock In Night Action
                  </button>
                  {perceivedRole === 'arsonist' && (
                    <button
                      type="button"
                      onClick={() => handleLockNightAction('arsonist_ignite')}
                      className="px-4 py-3.5 min-h-[48px] rounded-xl bg-[#8F2426] text-[#F2DAB5] font-display text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-1.5"
                    >
                      <Flame className="w-4 h-4" /> Ignite!
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Day Voting Panel — Tactile Nominee Chips + Bold Verdict Buttons */}
        {(view.room.phase === 'day_voting' || view.room.phase === 'day_discussion') &&
          (view.self.alive || !view.self.ghost_vote_used) && (
            <div className="velvet-card-gold rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gavel className="w-4 h-4 text-[#E0C097]" />
                  <h3 className="font-display text-sm tracking-[0.18em] text-[#F2DAB5]">
                    DAY {view.room.round} BALLOT {!view.self.alive ? '(GHOST 👻)' : ''}
                  </h3>
                </div>
                {voteLocked && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#2D6A4F]/25 border border-[#2D6A4F] text-[11px] text-[#86D3AE] uppercase">
                    {voteLocked}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
                  Tap Guest on Trial
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {livingSeats.map((s) => {
                    const selected = nomineeId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setNomineeId(s.id)}
                        className={`p-3 min-h-[44px] rounded-xl border text-left text-xs font-medium transition active:scale-[0.97] flex items-center justify-between gap-2 ${
                          selected
                            ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#F2DAB5]'
                            : 'velvet-hairline bg-[#0b0a09] text-[#E0C097]/85'
                        }`}
                      >
                        <span className="truncate">{s.nickname}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#E0C097] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['guilty', 'innocent', 'abstain'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    disabled={!nomineeId}
                    onClick={() => handleCastVote(c)}
                    className={`py-3.5 min-h-[46px] rounded-xl border font-display text-xs uppercase tracking-widest disabled:opacity-35 active:scale-[0.97] transition ${
                      voteLocked === c
                        ? c === 'guilty'
                          ? 'bg-[#8F2426] border-[#b83235] text-[#F2DAB5]'
                          : c === 'innocent'
                          ? 'bg-[#2D6A4F] border-[#429b73] text-[#F2DAB5]'
                          : 'bg-[#E0C097]/20 border-[#E0C097] text-[#F2DAB5]'
                        : 'velvet-hairline bg-[#0b0a09] text-[#E0C097] hover:border-[#E0C097]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

        {statusMsg && (
          <p className="text-xs text-center text-[#86D3AE] font-medium">{statusMsg}</p>
        )}

        {/* Private Dossier Inbox */}
        <div className="velvet-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4 text-[#E0C097]" />
            <h3 className="font-display text-sm tracking-[0.16em] text-[#F2DAB5]">
              PRIVATE DOSSIER &amp; MIDNIGHT GAZETTE
            </h3>
          </div>
          {view.events.length === 0 ? (
            <p className="text-xs text-[#A88B64]">No dispatches yet.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {[...view.events].reverse().map((evt) => (
                <div
                  key={evt.id}
                  className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                    evt.visibility === 'private'
                      ? 'bg-[#2D6A4F]/15 border-[#2D6A4F]/50'
                      : evt.visibility === 'syndicate'
                      ? 'bg-[#8F2426]/15 border-[#8F2426]/50'
                      : 'bg-[#0b0a09] velvet-hairline'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#F2DAB5]">{evt.title}</span>
                    <span className="text-[10px] uppercase tracking-wider text-[#A88B64]">
                      R{evt.round} · {evt.visibility}
                    </span>
                  </div>
                  <p className="text-[#E0C097]/80 leading-relaxed">{evt.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Public Table Seats */}
        <div className="velvet-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#E0C097]" />
            <h3 className="font-display text-sm tracking-[0.16em] text-[#F2DAB5]">
              TABLE SEATS ({livingSeats.length} ALIVE / {view.seats.length})
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {view.seats.map((s) => (
              <div
                key={s.id}
                className={`p-3 rounded-xl bg-[#0b0a09] border velvet-hairline text-xs ${
                  s.alive ? '' : 'opacity-55'
                }`}
              >
                <p
                  className={`font-medium truncate ${
                    s.alive ? 'text-[#F2DAB5]' : 'line-through text-[#A88B64]'
                  }`}
                >
                  {s.seat_index + 1}. {s.nickname}
                </p>
                <p className="text-[10px] text-[#A88B64] mt-0.5">
                  {s.revealed_role
                    ? getRoleDef(s.revealed_role as RoleId).name
                    : s.cleaned_by_janitor
                    ? 'Cleaned Scene'
                    : s.alive
                    ? 'Seated'
                    : 'Eliminated'}
                </p>
              </div>
            ))}
          </div>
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
