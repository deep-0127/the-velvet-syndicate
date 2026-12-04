'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getRoleDef, type RoleId } from '@velvet/engine';
import {
  clearGuestSession,
  fetchAuthorizedPlayerView,
  joinRoomWithPin,
  loadCachedPlayerView,
  loadGuestSession,
  normalizeGuestName,
  normalizePin,
  normalizeRoomCode,
  rejoinRoomWithPin,
  RoomPinError,
  saveCachedPlayerView,
  setPlayerRoomPin,
  subscribeToRoomPings,
  validatePin,
  type AuthorizedPlayerView,
  type GuestSession,
} from '@/lib/roomApi';

type EntryTab = 'join' | 'rejoin';

interface JoinRoomClientProps {
  initialRoomCode?: string;
}

function safeRoleDef(roleId: string | null | undefined) {
  if (!roleId) return null;
  try {
    return getRoleDef(roleId as RoleId);
  } catch {
    return null;
  }
}

export function JoinRoomClient({ initialRoomCode = '' }: JoinRoomClientProps) {
  const [tab, setTab] = useState<EntryTab>('join');
  const [roomCode, setRoomCode] = useState(() => normalizeRoomCode(initialRoomCode));
  const [nickname, setNickname] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const [savedSession, setSavedSession] = useState<GuestSession | null>(null);
  const [activeSession, setActiveSession] = useState<GuestSession | null>(null);
  const [view, setView] = useState<AuthorizedPlayerView | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Secret role hold-to-peek state
  const [peeking, setPeeking] = useState(false);

  // In-room recovery PIN update panel
  const [pinDrawerOpen, setPinDrawerOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [showNewPin, setShowNewPin] = useState(false);
  const [pinSaving, setPinSaving] = useState(false);
  const [pinNotice, setPinNotice] = useState<string | null>(null);

  // Detect any locally stored session whenever the 4-letter room code changes
  useEffect(() => {
    if (roomCode.length === 4) {
      const existing = loadGuestSession(roomCode);
      setSavedSession(existing);
    } else {
      setSavedSession(null);
    }
  }, [roomCode]);

  const refreshPlayerView = useCallback(
    async (session: GuestSession) => {
      setSyncing(true);
      try {
        const nextView = await fetchAuthorizedPlayerView(
          session.roomCode,
          session.guestTokenHash
        );
        if (nextView.error) {
          // Session token is no longer valid — drop into Name + PIN rejoin with fields prefilled
          setActiveSession(null);
          setView(null);
          setTab('rejoin');
          setRoomCode(session.roomCode);
          setNickname(session.nickname);
          setErrorCode(nextView.error);
          setErrorMsg(
            nextView.error === 'room_not_found'
              ? 'This room is no longer active.'
              : 'Your connection token expired. Enter your Name & PIN to reclaim your seat.'
          );
          return;
        }
        setView(nextView);
        saveCachedPlayerView(session.roomCode, nextView);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Connection interrupted. You can retry or rejoin with your Name & PIN.'
        );
      } finally {
        setSyncing(false);
      }
    },
    []
  );

  // Auto-resume if arriving directly at /join/[code] with a valid saved session
  useEffect(() => {
    const clean = normalizeRoomCode(initialRoomCode);
    if (clean.length !== 4) return;
    const existing = loadGuestSession(clean);
    if (!existing) return;
    setActiveSession(existing);
    const cached = loadCachedPlayerView(clean);
    if (cached) setView(cached);
    void refreshPlayerView(existing);
  }, [initialRoomCode, refreshPlayerView]);

  // Realtime room ping subscription while seated
  useEffect(() => {
    if (!activeSession) return;
    const unsubscribe = subscribeToRoomPings(activeSession.roomCode, () => {
      void refreshPlayerView(activeSession);
    });
    return unsubscribe;
  }, [activeSession, refreshPlayerView]);

  const handleResumeSaved = () => {
    if (!savedSession) return;
    setErrorMsg(null);
    setErrorCode(null);
    setActiveSession(savedSession);
    const cached = loadCachedPlayerView(savedSession.roomCode);
    if (cached) setView(cached);
    void refreshPlayerView(savedSession);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setErrorCode(null);

    const cleanCode = normalizeRoomCode(roomCode);
    const cleanName = normalizeGuestName(nickname);
    const cleanPin = normalizePin(pin);

    if (cleanCode.length !== 4) {
      setErrorMsg('Enter a 4-character room code.');
      return;
    }
    if (!cleanName) {
      setErrorMsg('Enter your guest name for this room.');
      return;
    }
    if (!validatePin(cleanPin)) {
      setErrorMsg('Choose a 4 to 6 digit numeric PIN so you can rejoin anytime.');
      return;
    }

    setSubmitting(true);
    try {
      const session =
        tab === 'join'
          ? await joinRoomWithPin({ roomCode: cleanCode, nickname: cleanName, pin: cleanPin })
          : await rejoinRoomWithPin({ roomCode: cleanCode, nickname: cleanName, pin: cleanPin });

      setActiveSession(session);
      setPin('');
      await refreshPlayerView(session);
    } catch (err) {
      if (err instanceof RoomPinError) {
        setErrorCode(err.code);
        setErrorMsg(err.message);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to enter room.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    setPinNotice(null);

    const cleanNewPin = normalizePin(newPin);
    if (!validatePin(cleanNewPin)) {
      setPinNotice('PIN must be 4 to 6 digits.');
      return;
    }

    setPinSaving(true);
    try {
      const updated = await setPlayerRoomPin({ session: activeSession, pin: cleanNewPin });
      setActiveSession(updated);
      setNewPin('');
      setPinNotice('Recovery PIN updated for this room.');
      await refreshPlayerView(updated);
    } catch (err) {
      setPinNotice(err instanceof Error ? err.message : 'Could not update PIN.');
    } finally {
      setPinSaving(false);
    }
  };

  const handleLeaveLocalSeat = () => {
    if (!activeSession) return;
    clearGuestSession(activeSession.roomCode);
    setRoomCode(activeSession.roomCode);
    setNickname(activeSession.nickname);
    setActiveSession(null);
    setView(null);
    setSavedSession(null);
    setTab('rejoin');
    setErrorMsg(null);
    setErrorCode(null);
  };

  const myRoleDef = useMemo(
    () => safeRoleDef(view?.self.perceived_role),
    [view?.self.perceived_role]
  );

  const hasPin = Boolean(view?.self.has_pin ?? activeSession?.hasPin);

  return (
    <div className="min-h-screen bg-[#070708] text-[#F0ECE4] noir-grain flex flex-col">
      {/* Minimal Broadsheet Top Bar */}
      <header className="sticky top-0 z-30 bg-[#070708]/92 backdrop-blur-md border-b border-[#F0ECE4]/12">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 border border-[#F0ECE4]/20 overflow-hidden shrink-0">
              <Image
                src="/logo.png"
                alt="The Velvet Syndicate"
                width={32}
                height={32}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display text-sm sm:text-base tracking-[0.14em] uppercase text-[#F0ECE4] group-hover:text-[#D4B47C] transition-colors">
              The Velvet Syndicate
            </span>
          </Link>

          <div className="flex items-center gap-4 font-mono tabular-nums text-[11px] uppercase tracking-[0.18em]">
            {activeSession ? (
              <>
                <span className="text-[#D4B47C]">ROOM {activeSession.roomCode}</span>
                <button
                  type="button"
                  onClick={() => {
                    setPinNotice(null);
                    setPinDrawerOpen((v) => !v);
                  }}
                  className="px-3 py-1.5 border border-[#D4B47C]/45 text-[#D4B47C] hover:bg-[#D4B47C] hover:text-[#070708] transition-colors"
                >
                  {hasPin ? 'PIN Set · Edit' : 'Set Recovery PIN'}
                </button>
              </>
            ) : (
              <Link
                href="/"
                className="text-[#8E8A84] hover:text-[#F0ECE4] transition-colors"
              >
                ← Back to Broadsheet
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1180px] w-full mx-auto px-5 sm:px-8 py-10 sm:py-14">
        {!activeSession ? (
          /* ── ENTRY GATE: JOIN WITH PIN OR REJOIN WITH NAME + PIN ── */
          <div className="max-w-[540px] mx-auto space-y-6">
            <div className="space-y-2 pb-5 border-b border-[#F0ECE4]/14">
              <p className="font-mono tabular-nums text-[11px] uppercase tracking-[0.22em] text-[#D4B47C]">
                LIVE ROOM ADMISSION · NAME + PIN RECOVERY
              </p>
              <h1 className="font-display [text-wrap:balance] text-4xl sm:text-5xl text-[#F0ECE4] leading-[1.02]">
                {tab === 'join' ? 'Claim Your Seat' : 'Rejoin Your Seat'}
              </h1>
              <p className="text-sm text-[#A8A39B] leading-relaxed">
                {tab === 'join'
                  ? 'Set a personal 4–6 digit PIN for this room. If your connection drops or you switch devices, your Name + PIN brings you right back to your exact seat and secret role.'
                  : 'Lost connection or switched phones? Enter the Room Code, your exact Guest Name, and the PIN you set for this room.'}
              </p>
            </div>

            {/* One-click resume banner if a local session exists for this code */}
            {savedSession && (
              <div className="p-4 border border-[#D4B47C]/45 bg-[#121114] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                    SAVED SEAT ON THIS DEVICE
                  </p>
                  <p className="text-sm text-[#F0ECE4] mt-0.5">
                    Room <span className="font-mono tabular-nums">{savedSession.roomCode}</span> ·{' '}
                    <span className="font-medium">{savedSession.nickname}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResumeSaved}
                  className="px-4 py-2 bg-[#D4B47C] text-[#070708] font-mono tabular-nums text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-[#E2C794] transition-colors shrink-0"
                >
                  Resume Seat →
                </button>
              </div>
            )}

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 border border-[#F0ECE4]/16 bg-[#0F0F11]">
              <button
                type="button"
                onClick={() => {
                  setTab('join');
                  setErrorMsg(null);
                  setErrorCode(null);
                }}
                className={`py-3 px-4 font-mono tabular-nums text-[11px] uppercase tracking-[0.18em] transition-colors border-r border-[#F0ECE4]/14 ${
                  tab === 'join'
                    ? 'bg-[#161518] text-[#F0ECE4] border-b-2 border-b-[#D4B47C]'
                    : 'text-[#8E8A84] hover:text-[#F0ECE4]'
                }`}
              >
                01 / New Guest
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('rejoin');
                  setErrorMsg(null);
                  setErrorCode(null);
                }}
                className={`py-3 px-4 font-mono tabular-nums text-[11px] uppercase tracking-[0.18em] transition-colors ${
                  tab === 'rejoin'
                    ? 'bg-[#161518] text-[#F0ECE4] border-b-2 border-b-[#A61C26]'
                    : 'text-[#8E8A84] hover:text-[#F0ECE4]'
                }`}
              >
                02 / Rejoin With PIN
              </button>
            </div>

            {/* Form Card */}
            <form
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 border border-[#F0ECE4]/14 bg-[#0F0F11] space-y-5"
            >
              <div className="space-y-2">
                <label
                  htmlFor="room-code-input"
                  className="block font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]"
                >
                  ROOM CODE (4 CHARACTERS)
                </label>
                <input
                  id="room-code-input"
                  type="text"
                  inputMode="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  maxLength={4}
                  value={roomCode}
                  onChange={(e) => setRoomCode(normalizeRoomCode(e.target.value))}
                  placeholder="ABCD"
                  className="w-full px-4 py-3 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] focus:outline-none font-mono tabular-nums text-xl tracking-[0.3em] uppercase text-[#F0ECE4] placeholder:text-[#8E8A84]/40"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="guest-name-input"
                  className="block font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]"
                >
                  GUEST NAME
                </label>
                <input
                  id="guest-name-input"
                  type="text"
                  autoComplete="nickname"
                  maxLength={32}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g. Elena"
                  className="w-full px-4 py-3 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] focus:outline-none text-base text-[#F0ECE4] placeholder:text-[#8E8A84]/40"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="guest-pin-input"
                    className="block font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]"
                  >
                    {tab === 'join' ? 'SET ROOM PIN (4–6 DIGITS)' : 'YOUR ROOM PIN (4–6 DIGITS)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    className="font-mono tabular-nums text-[10px] uppercase tracking-[0.16em] text-[#D4B47C] hover:text-[#F0ECE4]"
                  >
                    {showPin ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  id="guest-pin-input"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(normalizePin(e.target.value))}
                  placeholder="••••"
                  className="w-full px-4 py-3 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] focus:outline-none font-mono tabular-nums text-xl tracking-[0.35em] text-[#F0ECE4] placeholder:text-[#8E8A84]/40"
                />
                <p className="text-xs text-[#8E8A84]">
                  {tab === 'join'
                    ? 'Scoped only to this room and hashed with SHA-256 before leaving your device.'
                    : 'Must match the Name and PIN you chose when entering this room.'}
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 border border-[#A61C26]/70 bg-[#A61C26]/12 text-sm text-[#F0ECE4] space-y-2"
                >
                  <p>{errorMsg}</p>
                  {tab === 'join' &&
                    (errorCode === 'nickname_taken' || errorCode === 'room_already_started') && (
                      <button
                        type="button"
                        onClick={() => {
                          setTab('rejoin');
                          setErrorMsg(null);
                          setErrorCode(null);
                        }}
                        className="font-mono tabular-nums text-[11px] uppercase tracking-[0.16em] text-[#D4B47C] underline underline-offset-4 hover:text-[#F0ECE4]"
                      >
                        Switch to Rejoin With PIN →
                      </button>
                    )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 bg-[#A61C26] hover:bg-[#C42430] disabled:opacity-50 text-[#F0ECE4] font-mono tabular-nums text-xs uppercase tracking-[0.2em] font-medium transition-colors"
              >
                {submitting
                  ? tab === 'join'
                    ? 'Seating Guest…'
                    : 'Verifying Name & PIN…'
                  : tab === 'join'
                  ? 'Enter Parlor With PIN'
                  : 'Rejoin Seat With Name & PIN'}
              </button>
            </form>
          </div>
        ) : (
          /* ── SEATED PLAYER VIEW ── */
          <div className="space-y-8">
            {/* Inline Recovery PIN Update Drawer */}
            {pinDrawerOpen && (
              <form
                onSubmit={handleUpdatePin}
                className="p-5 sm:p-6 border border-[#D4B47C]/45 bg-[#121114] flex flex-col md:flex-row md:items-end justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <p className="font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                    ROOM RECOVERY PIN · {activeSession.nickname}
                  </p>
                  <p className="text-xs text-[#A8A39B]">
                    If you ever lose signal or close this tab, reopen{' '}
                    <span className="font-mono tabular-nums text-[#F0ECE4]">
                      /join/{activeSession.roomCode}
                    </span>{' '}
                    and enter your Name + PIN to reclaim Seat{' '}
                    {String((view?.self.seat_index ?? 0) + 1).padStart(2, '0')}.
                  </p>
                  <div className="flex items-center gap-2 pt-2 max-w-xs">
                    <input
                      type={showNewPin ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      value={newPin}
                      onChange={(e) => setNewPin(normalizePin(e.target.value))}
                      placeholder="New 4–6 digit PIN"
                      className="flex-1 px-3 py-2 bg-[#070708] border border-[#F0ECE4]/20 focus:border-[#D4B47C] focus:outline-none font-mono tabular-nums text-sm tracking-[0.25em] text-[#F0ECE4]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPin((v) => !v)}
                      className="px-2.5 py-2 border border-[#F0ECE4]/16 font-mono tabular-nums text-[10px] uppercase text-[#8E8A84] hover:text-[#F0ECE4]"
                    >
                      {showNewPin ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {pinNotice && (
                    <p className="text-xs text-[#D4B47C] pt-1">{pinNotice}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="submit"
                    disabled={pinSaving}
                    className="px-4 py-2 bg-[#D4B47C] text-[#070708] font-mono tabular-nums text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-[#E2C794] disabled:opacity-50"
                  >
                    {pinSaving ? 'Saving…' : 'Save PIN'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPinDrawerOpen(false)}
                    className="px-3 py-2 border border-[#F0ECE4]/18 font-mono tabular-nums text-[11px] uppercase tracking-[0.16em] text-[#8E8A84] hover:text-[#F0ECE4]"
                  >
                    Close
                  </button>
                </div>
              </form>
            )}

            {/* Room Masthead */}
            <div className="pb-6 border-b border-[#F0ECE4]/14 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="font-mono tabular-nums text-[11px] uppercase tracking-[0.22em] text-[#D4B47C]">
                  SEAT {String((view?.self.seat_index ?? 0) + 1).padStart(2, '0')} ·{' '}
                  {view?.room.phase?.toUpperCase() ?? 'SYNCING'} · ROUND {view?.room.round ?? 1}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl text-[#F0ECE4] mt-1">
                  {activeSession.nickname}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px] uppercase tracking-[0.16em]">
                <button
                  type="button"
                  onClick={() => void refreshPlayerView(activeSession)}
                  disabled={syncing}
                  className="px-3.5 py-2 border border-[#F0ECE4]/18 text-[#F0ECE4] hover:border-[#D4B47C] disabled:opacity-50 transition-colors"
                >
                  {syncing ? 'Syncing…' : 'Refresh State ↻'}
                </button>
                <button
                  type="button"
                  onClick={handleLeaveLocalSeat}
                  className="px-3.5 py-2 border border-[#F0ECE4]/14 text-[#8E8A84] hover:text-[#F0ECE4] transition-colors"
                >
                  Sign Out Device
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-4 border border-[#A61C26]/70 bg-[#A61C26]/12 text-sm text-[#F0ECE4]"
              >
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Shoulder-Safe Secret Role Dossier */}
              <div className="lg:col-span-5 space-y-6">
                <div
                  onPointerDown={() => setPeeking(true)}
                  onPointerUp={() => setPeeking(false)}
                  onPointerLeave={() => setPeeking(false)}
                  onPointerCancel={() => setPeeking(false)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setPeeking(true);
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') setPeeking(false);
                  }}
                  className="p-6 sm:p-8 border border-[#D4B47C]/40 bg-[#0F0F11] select-none cursor-pointer space-y-5"
                >
                  <div className="flex items-center justify-between font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                    <span>PRIVATE DOSSIER</span>
                    <span>{peeking ? 'RELEASE TO CONCEAL' : 'HOLD TO PEEK'}</span>
                  </div>

                  {!view?.self.perceived_role ? (
                    <div className="py-6 space-y-2">
                      <p className="font-display text-2xl text-[#F0ECE4]">Awaiting the Deal</p>
                      <p className="text-sm text-[#8E8A84]">
                        You are seated in Room{' '}
                        <span className="font-mono tabular-nums text-[#F0ECE4]">
                          {activeSession.roomCode}
                        </span>
                        . Your secret role will appear here once the Host deals the script.
                      </p>
                    </div>
                  ) : peeking ? (
                    <div className="py-4 space-y-3">
                      <p className="font-mono tabular-nums text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
                        {myRoleDef?.faction ?? 'CLASSIFIED'}
                      </p>
                      <h2 className="font-display text-3xl sm:text-4xl text-[#F0ECE4]">
                        {myRoleDef?.name ?? view.self.perceived_role}
                      </h2>
                      {myRoleDef?.ability && (
                        <p className="text-sm text-[#D8D3CA] leading-relaxed">
                          {myRoleDef.ability}
                        </p>
                      )}

                      {view.teammates.length > 0 && (
                        <div className="pt-4 border-t border-[#F0ECE4]/14 space-y-1.5">
                          <p className="font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#E0525E]">
                            SYNDICATE CONFEDERATES
                          </p>
                          {view.teammates.map((tm) => (
                            <p key={tm.player_id} className="text-xs text-[#F0ECE4]">
                              {tm.nickname}{' '}
                              <span className="font-mono tabular-nums text-[#8E8A84]">
                                · {safeRoleDef(tm.role)?.name ?? tm.role}
                              </span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-8 text-center border border-dashed border-[#F0ECE4]/16 bg-[#070708] space-y-2">
                      <p className="font-display text-2xl text-[#F0ECE4]">Dossier Sealed</p>
                      <p className="font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]">
                        PRESS &amp; HOLD TO VIEW YOUR ROLE
                      </p>
                    </div>
                  )}
                </div>

                {/* Seated Roster */}
                <div className="border border-[#F0ECE4]/14 bg-[#0F0F11]">
                  <div className="px-5 py-3.5 border-b border-[#F0ECE4]/12 flex items-center justify-between font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]">
                    <span>TABLE ROSTER</span>
                    <span>{view?.seats.length ?? 0} SEATED</span>
                  </div>
                  <ul className="divide-y divide-[#F0ECE4]/10">
                    {(view?.seats ?? []).map((seat) => (
                      <li
                        key={seat.id}
                        className="px-5 py-3 flex items-center justify-between text-sm"
                      >
                        <span className="flex items-center gap-3">
                          <span className="font-mono tabular-nums text-[11px] text-[#8E8A84]">
                            {String(seat.seat_index + 1).padStart(2, '0')}
                          </span>
                          <span
                            className={
                              seat.alive ? 'text-[#F0ECE4]' : 'text-[#8E8A84] line-through'
                            }
                          >
                            {seat.nickname}
                            {seat.id === activeSession.playerId ? ' (You)' : ''}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[10px] uppercase tracking-[0.16em] text-[#8E8A84]">
                          {seat.alive
                            ? 'ALIVE'
                            : seat.cleaned_by_janitor
                            ? 'CLEANED'
                            : seat.revealed_role ?? 'ELIMINATED'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right Column: Midnight Gazette & Private Inbox */}
              <div className="lg:col-span-7 border border-[#F0ECE4]/14 bg-[#0F0F11] flex flex-col">
                <div className="px-6 py-4 border-b border-[#F0ECE4]/12 flex items-center justify-between font-mono tabular-nums text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
                  <span>THE MIDNIGHT GAZETTE &amp; PRIVATE DISPATCHES</span>
                  <span>{view?.events.length ?? 0} ENTRIES</span>
                </div>

                {!view || view.events.length === 0 ? (
                  <div className="p-8 text-sm text-[#8E8A84]">
                    No dispatches yet. Public morning headlines and private night results will
                    appear here automatically.
                  </div>
                ) : (
                  <div className="divide-y divide-[#F0ECE4]/10">
                    {view.events.map((evt) => (
                      <article key={evt.id} className="p-5 sm:p-6 space-y-1.5">
                        <div className="flex items-center justify-between font-mono tabular-nums text-[10px] uppercase tracking-[0.18em]">
                          <span
                            className={
                              evt.visibility === 'private'
                                ? 'text-[#D4B47C]'
                                : evt.visibility === 'syndicate'
                                ? 'text-[#E0525E]'
                                : 'text-[#8E8A84]'
                            }
                          >
                            {evt.visibility} · ROUND {evt.round} · {evt.phase}
                          </span>
                        </div>
                        <h3 className="font-display text-xl text-[#F0ECE4]">{evt.title}</h3>
                        <p className="text-sm text-[#A8A39B] leading-relaxed">{evt.message}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
