'use client';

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
import { RoleCodexModal } from '@/components/RoleCodexModal';
import { IssueReporterModal } from '@/components/IssueReporterModal';
import {
  BookOpen,
  CheckCircle2,
  Fingerprint,
  Flag,
  Gavel,
  Inbox,
  Moon,
  RefreshCw,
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
  const [codexRole, setCodexRole] = useState<RoleId | null>(null);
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
      const pct = Math.min(100, ((now - startRef.current) / 600) * 100);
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
        <div className="velvet-card max-w-md w-full rounded-2xl p-6 text-center space-y-4">
          <h1 className="font-display text-xl text-[#E0C097]">SESSION EXPIRED OR MISSING</h1>
          <p className="text-xs text-[#A88B64]">{error}</p>
          <Link
            href={`/join/${roomCode}`}
            className="inline-block px-5 py-2.5 rounded-lg bg-[#8F2426] text-[#E0C097] text-xs uppercase tracking-widest"
          >
            Rejoin Room {roomCode}
          </Link>
        </div>
      </div>
    );
  }

  if (!view) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs text-[#A88B64] tracking-widest uppercase">
        Decrypting Private Dossier...
      </div>
    );
  }

  const perceivedRole = view.self.perceived_role as RoleId | null;
  const roleDef = perceivedRole ? getRoleDef(perceivedRole) : null;
  const nightActionType = perceivedRole ? actionTypeForPerceivedRole(perceivedRole) : null;
  const livingSeats = view.seats.filter((s) => s.alive);

  return (
    <div className="min-h-screen pb-12">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#0E0D0B]/90 backdrop-blur-md border-b velvet-hairline">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <div>
            <p className="text-[9px] uppercase tracking-[0.28em] text-[#A88B64]">
              ROOM {view.room.code} · ROUND {view.room.round}
            </p>
            <p className="font-display text-xs tracking-[0.18em] text-[#E0C097] uppercase">
              {view.self.nickname} · {view.room.phase.replace(/_/g, ' ')}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={refreshView}
              className="p-2 rounded-lg border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
              aria-label="Refresh"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCodexRole(perceivedRole ?? 'citizen')}
              className="p-2 rounded-lg border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
              aria-label="Open Role Codex"
            >
              <BookOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIssueOpen(true)}
              className="p-2 rounded-lg border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
              aria-label="Report an Issue"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Hold-to-Peek Private Role Card */}
        {roleDef ? (
          <div
            onPointerDown={startHold}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            className={`velvet-card rounded-2xl p-6 text-center select-none touch-none cursor-pointer transition ${
              peeking ? 'border-[#E0C097]' : 'border-[#A88B64]/30'
            }`}
          >
            {peeking ? (
              <div className="space-y-2.5">
                <div className="w-14 h-14 mx-auto rounded-full bg-[#0E0D0B] border border-[#E0C097]/50 flex items-center justify-center">
                  <RoleEmblem emblem={roleDef.emblem} faction={roleDef.faction} size={32} />
                </div>
                <p className="text-[10px] uppercase tracking-[0.26em] text-[#A88B64]">
                  {roleDef.faction === 'syndicate'
                    ? 'THE VELVET SYNDICATE'
                    : roleDef.faction.toUpperCase()}
                </p>
                <h2 className="font-display text-2xl tracking-wider text-[#E0C097]">
                  {roleDef.name}
                </h2>
                <p className="text-xs text-[#E0C097]/90 max-w-md mx-auto">{roleDef.ability}</p>

                {view.teammates.length > 0 && (
                  <div className="mt-3 p-3 rounded-lg bg-[#8F2426]/15 border border-[#8F2426]/50 text-xs">
                    <p className="text-[10px] uppercase tracking-widest text-[#F09A9B] mb-1">
                      SYNDICATE TEAMMATES
                    </p>
                    <p className="text-[#E0C097]">
                      {view.teammates
                        .map((t) => `${t.nickname} (${getRoleDef(t.role as RoleId).name})`)
                        .join(' · ')}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center gap-4 py-2">
                <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="rgba(168,139,100,0.25)"
                      strokeWidth="6"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="#E0C097"
                      strokeWidth="6"
                      strokeDasharray={263.89}
                      strokeDashoffset={263.89 * (1 - holdPct / 100)}
                    />
                  </svg>
                  <Fingerprint className="w-5 h-5 text-[#E0C097] absolute" />
                </div>
                <div className="text-left">
                  <p className="font-display text-sm tracking-widest text-[#E0C097]">
                    HOLD WAX SEAL TO PEEK ROLE
                  </p>
                  <p className="text-xs text-[#A88B64]">
                    {view.self.alive
                      ? 'Press & hold 0.6s · Release to hide from neighbors'
                      : 'Eliminated — Ghost Ballot ' +
                        (view.self.ghost_vote_used ? 'Used' : 'Available 👻')}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="velvet-card rounded-2xl p-6 text-center space-y-2">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#A88B64]">
              WAITING IN THE PARLOR
            </p>
            <h2 className="font-display text-xl text-[#E0C097]">
              SEATED AS {view.self.nickname.toUpperCase()}
            </h2>
            <p className="text-xs text-[#A88B64]">
              The Host will deal roles shortly. Keep this tab open—it updates automatically.
            </p>
          </div>
        )}

        {/* Night Action Selector */}
        {view.room.phase === 'night' && view.self.alive && nightActionType && (
          <div className="velvet-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-[#E0C097]" />
                <h3 className="font-display text-sm tracking-wider text-[#E0C097]">
                  NIGHT {view.room.round} ACTION
                </h3>
              </div>
              {actionLocked && (
                <span className="inline-flex items-center gap-1 text-xs text-[#86D3AE]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Locked In
                </span>
              )}
            </div>

            {nightActionType === 'alert' || nightActionType === 'vest' ? (
              <button
                type="button"
                onClick={() => handleLockNightAction(nightActionType)}
                className="w-full py-3 rounded-lg bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] text-xs font-semibold uppercase tracking-widest"
              >
                {nightActionType === 'alert' ? 'Activate Veteran Alert Tonight' : 'Equip Survivor Vest Tonight'}
              </button>
            ) : (
              <div className="space-y-3">
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full bg-[#0E0D0B] border velvet-hairline rounded-lg px-3 py-2.5 text-sm text-[#E0C097]"
                >
                  <option value="">Select target guest...</option>
                  {livingSeats.map((s) => (
                    <option key={s.id} value={s.id}>
                      Seat {s.seat_index + 1} · {s.nickname}
                    </option>
                  ))}
                </select>

                {(nightActionType === 'swap' || nightActionType === 'redirect') && (
                  <select
                    value={secondaryTargetId}
                    onChange={(e) => setSecondaryTargetId(e.target.value)}
                    className="w-full bg-[#0E0D0B] border velvet-hairline rounded-lg px-3 py-2.5 text-sm text-[#E0C097]"
                  >
                    <option value="">Select second target...</option>
                    {livingSeats.map((s) => (
                      <option key={s.id} value={s.id}>
                        Seat {s.seat_index + 1} · {s.nickname}
                      </option>
                    ))}
                  </select>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!targetId}
                    onClick={() => handleLockNightAction()}
                    className="flex-1 py-3 rounded-lg bg-[#E0C097] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest disabled:opacity-40"
                  >
                    Lock In Night Action
                  </button>
                  {perceivedRole === 'arsonist' && (
                    <button
                      type="button"
                      onClick={() => handleLockNightAction('arsonist_ignite')}
                      className="px-4 py-3 rounded-lg bg-[#8F2426] text-[#E0C097] text-xs font-semibold uppercase tracking-widest"
                    >
                      Ignite!
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Day Voting Panel (Living OR Ghost Ballot) */}
        {(view.room.phase === 'day_voting' || view.room.phase === 'day_discussion') &&
          (view.self.alive || !view.self.ghost_vote_used) && (
            <div className="velvet-card rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gavel className="w-4 h-4 text-[#E0C097]" />
                  <h3 className="font-display text-sm tracking-wider text-[#E0C097]">
                    DAY {view.room.round} BALLOT {!view.self.alive ? '(GHOST BALLOT 👻)' : ''}
                  </h3>
                </div>
                {voteLocked && (
                  <span className="text-xs text-[#86D3AE] uppercase">{voteLocked}</span>
                )}
              </div>

              <select
                value={nomineeId}
                onChange={(e) => setNomineeId(e.target.value)}
                className="w-full bg-[#0E0D0B] border velvet-hairline rounded-lg px-3 py-2 text-xs text-[#E0C097]"
              >
                <option value="">Select nominee on trial...</option>
                {livingSeats.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nickname}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-3 gap-2">
                {(['guilty', 'innocent', 'abstain'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    disabled={!nomineeId}
                    onClick={() => handleCastVote(c)}
                    className={`py-2.5 rounded-lg border text-xs uppercase tracking-widest disabled:opacity-35 ${
                      voteLocked === c
                        ? 'bg-[#8F2426] border-[#8F2426] text-[#E0C097]'
                        : 'velvet-hairline bg-[#0E0D0B] text-[#E0C097] hover:border-[#E0C097]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

        {statusMsg && <p className="text-xs text-center text-[#86D3AE]">{statusMsg}</p>}

        {/* Private Dossier Inbox */}
        <div className="velvet-card rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4 text-[#E0C097]" />
            <h3 className="font-display text-sm tracking-wider text-[#E0C097]">
              PRIVATE DOSSIER & MIDNIGHT GAZETTE
            </h3>
          </div>
          {view.events.length === 0 ? (
            <p className="text-xs text-[#A88B64]">No dispatches yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {[...view.events].reverse().map((evt) => (
                <div
                  key={evt.id}
                  className={`p-3 rounded-lg border text-xs space-y-0.5 ${
                    evt.visibility === 'private'
                      ? 'bg-[#2D6A4F]/15 border-[#2D6A4F]/45'
                      : evt.visibility === 'syndicate'
                      ? 'bg-[#8F2426]/15 border-[#8F2426]/45'
                      : 'bg-[#0E0D0B] velvet-hairline'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#E0C097]">{evt.title}</span>
                    <span className="text-[10px] uppercase tracking-wider text-[#A88B64]">
                      R{evt.round} · {evt.visibility}
                    </span>
                  </div>
                  <p className="text-[#A88B64]">{evt.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Public Table Seats */}
        <div className="velvet-card rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#E0C097]" />
            <h3 className="font-display text-sm tracking-wider text-[#E0C097]">
              TABLE SEATS ({livingSeats.length} ALIVE / {view.seats.length})
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {view.seats.map((s) => (
              <div
                key={s.id}
                className={`p-2.5 rounded-lg bg-[#0E0D0B] border velvet-hairline text-xs ${
                  s.alive ? '' : 'opacity-60'
                }`}
              >
                <p className={`font-medium truncate ${s.alive ? 'text-[#E0C097]' : 'line-through text-[#A88B64]'}`}>
                  {s.seat_index + 1}. {s.nickname}
                </p>
                <p className="text-[10px] text-[#A88B64]">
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
        roleId={codexRole}
        onSelectRole={(id) => setCodexRole(id)}
        onClose={() => setCodexRole(null)}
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
