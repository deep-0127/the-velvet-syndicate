'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Gavel,
  Pause,
  Play,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  getEffectiveVoteWeight,
  getRoleDef,
  ROLES,
  type GameState,
  type RoleId,
  type VoteChoice,
} from '@velvet/engine';
import { parlorAudio } from '@/lib/parlorAudio';

interface DayTribunalPanelProps {
  game: GameState;
  rolesHidden: boolean;
  onAdvanceToDayDiscussion: () => void;
  onAdvanceToDayVoting: () => void;
  onAdvanceToNight: () => void;
  onRevealMagistrate: (playerId: string) => void;
  onProsecutorCallout: (prosecutorId: string, targetId: string, guessedRole: RoleId) => void;
  onResolveDayVote: (params: {
    nominatorId: string | null;
    nomineeId: string;
    votes: Record<string, VoteChoice>;
    magistrateVetoById?: string;
    moderatorTieBreakExecute?: boolean;
  }) => void;
  onResolveFinalContract: (guessedPlayerId: string) => void;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function DayTribunalPanel({
  game,
  rolesHidden,
  onAdvanceToDayDiscussion,
  onAdvanceToDayVoting,
  onAdvanceToNight,
  onRevealMagistrate,
  onProsecutorCallout,
  onResolveDayVote,
  onResolveFinalContract,
}: DayTribunalPanelProps) {
  const orderedPlayers = useMemo(
    () => [...game.players].sort((a, b) => a.seatIndex - b.seatIndex),
    [game.players]
  );
  const livingPlayers = useMemo(() => orderedPlayers.filter((p) => p.alive), [orderedPlayers]);

  const initialSeconds =
    game.phase === 'final_contract'
      ? 30
      : game.phase === 'day_voting'
      ? game.settings.dayVotingAndWin.votingSeconds
      : game.settings.dayVotingAndWin.discussionSeconds;

  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    const targetSecs =
      game.phase === 'final_contract'
        ? 30
        : game.phase === 'day_voting'
        ? game.settings.dayVotingAndWin.votingSeconds
        : game.settings.dayVotingAndWin.discussionSeconds;
    setSecondsLeft(targetSecs);
    setTimerRunning(game.phase === 'final_contract');
  }, [
    game.phase,
    game.round,
    game.settings.dayVotingAndWin.discussionSeconds,
    game.settings.dayVotingAndWin.votingSeconds,
  ]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const livingUnspentProsecutors = livingPlayers.filter(
    (p) => p.role === 'prosecutor' && !p.prosecutorUsed
  );
  const [prosecutorTargetId, setProsecutorTargetId] = useState('');
  const [prosecutorGuessedRole, setProsecutorGuessedRole] = useState<RoleId>('mafioso');

  const livingUnrevealedMagistrates = livingPlayers.filter(
    (p) => p.role === 'magistrate' && !p.magistrateRevealed
  );
  const vetoCapableMagistrate = livingPlayers.find(
    (p) => p.role === 'magistrate' && p.magistrateRevealed && !p.magistrateVetoUsed
  );

  const [nomineeId, setNomineeId] = useState<string>(() => livingPlayers[0]?.id ?? '');
  const [nominatorId, setNominatorId] = useState<string>('');
  const [votes, setVotes] = useState<Record<string, VoteChoice>>({});
  const [invokeMagistrateVeto, setInvokeMagistrateVeto] = useState(false);
  const [moderatorTieExecute, setModeratorTieExecute] = useState(false);

  const [finalContractTargetId, setFinalContractTargetId] = useState<string>(
    () =>
      livingPlayers.find((p) => getRoleDef(p.role).faction !== 'syndicate')?.id ??
      livingPlayers[0]?.id ??
      ''
  );

  useEffect(() => {
    if (!livingPlayers.some((p) => p.id === nomineeId)) {
      setNomineeId(livingPlayers[0]?.id ?? '');
    }
    const nextVotes: Record<string, VoteChoice> = {};
    for (const p of orderedPlayers) {
      if (p.alive) {
        nextVotes[p.id] = 'abstain';
      }
    }
    setVotes(nextVotes);
    setInvokeMagistrateVeto(false);
  }, [game.round, game.phase, livingPlayers, orderedPlayers, nomineeId]);

  const ballotTally = useMemo(() => {
    let guilty = 0;
    let innocent = 0;
    let abstain = 0;

    for (const p of orderedPlayers) {
      const choice = votes[p.id] ?? 'abstain';
      let weight = 0;
      if (p.alive) {
        weight = getEffectiveVoteWeight(p, game.round);
      } else if (
        game.settings.dayVotingAndWin.ghostBallots &&
        !p.ghostVoteUsed &&
        choice !== 'abstain'
      ) {
        weight = 1;
      }
      if (weight <= 0) continue;
      if (choice === 'guilty') guilty += weight;
      else if (choice === 'innocent') innocent += weight;
      else abstain += weight;
    }

    return { guilty, innocent, abstain };
  }, [orderedPlayers, votes, game.round, game.settings.dayVotingAndWin.ghostBallots]);

  const roundEvents = useMemo(
    () => game.events.filter((e) => e.round === game.round),
    [game.events, game.round]
  );
  const publicRoundEvents = roundEvents.filter((e) => e.visibility === 'public');
  const privateRoundEvents = roundEvents.filter((e) => e.visibility !== 'public');

  // ─── 1. DAWN GAZETTE (AUTHENTIC 1930s CRUMPLED BROADSHEET EDITION) ─────────
  if (game.phase === 'dawn') {
    return (
      <div className="space-y-6">
        {/* Authentic 1930s Crumpled Newsprint Morning Edition */}
        <section
          aria-label="Midnight Gazette dawn briefing"
          className="relative newsprint-crumpled text-[#18130E] border border-[#8E7752] shadow-[0_24px_56px_rgba(0,0,0,0.75)] overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 newsprint-crinkle-overlay opacity-75"
          />

          <div className="relative z-10 p-6 sm:p-8 space-y-6">
            {/* Broadsheet Masthead */}
            <div className="border-b-2 border-[#18130E] pb-4 text-center space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#4A3B28] tabular-nums border-b border-[#18130E]/25 pb-2">
                <span>Vol. XXXIX · Morning Edition</span>
                <span>The Velvet Syndicate Parlor Press</span>
                <span>Dawn · Round {game.round}</span>
              </div>
              <h2 className="pt-1 font-display text-3xl sm:text-5xl font-semibold tracking-[-0.02em] text-[#140F0A]">
                THE MIDNIGHT GAZETTE
              </h2>
              <p className="font-display italic text-sm sm:text-base text-[#4A3B28]">
                {game.lastNightDeaths.length === 0
                  ? '“Miracle After Dark: Every Guest Answers the Morning Roll Call”'
                  : `“Grim Discovery at Dawn: ${game.lastNightDeaths.length} ${
                      game.lastNightDeaths.length === 1 ? 'Seat Empty' : 'Seats Empty'
                    } in the Velvet Parlor”`}
              </p>
            </div>

            {/* Public Broadsheet Columns */}
            <div className="space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#7D1820] font-semibold">
                Official Parlor Dispatch · Read Aloud to the Table
              </p>

              {publicRoundEvents.length === 0 ? (
                <div className="border border-[#18130E]/30 bg-[#EFE4CC]/65 p-5">
                  <h3 className="font-display text-xl font-semibold text-[#140F0A]">
                    No Casualties Reported Overnight
                  </h3>
                  <p className="mt-1 text-sm text-[#2E2419] leading-relaxed">
                    Whether by watchful protection or stalled conspiracies, every seated guest survived the night intact.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5">
                  {publicRoundEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="border border-[#18130E]/35 bg-[#EFE4CC]/70 p-4 sm:p-5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xl font-semibold text-[#7D1820]">
                          {evt.title}
                        </h3>
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#4A3B28]">
                          Round {evt.round}
                        </span>
                      </div>
                      <p className="text-sm text-[#1E1710] leading-relaxed">{evt.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Broadsheet Footer CTA */}
            <div className="pt-4 border-t-2 border-[#18130E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="font-mono text-xs text-[#3D3020]">
                Open the floor for daytime alibis and cross-examination.
              </p>
              <button
                type="button"
                onClick={() => {
                  parlorAudio.playFoley('brass');
                  onAdvanceToDayDiscussion();
                }}
                className="h-12 px-6 rounded-[2px] bg-[#8F1922] hover:bg-[#A61C26] text-[#F7F2E8] font-mono text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_20px_rgba(24,19,14,0.35)]"
              >
                <span>Open Floor for Day {game.round} Discussion</span>
                <ArrowRight className="w-4 h-4 text-[#F4D594]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Host Private Intelligence Log (Hidden if Privacy Curtain is active) */}
        {!rolesHidden && privateRoundEvents.length > 0 && (
          <section
            aria-label="Host confidential overnight dossier"
            className="bg-[#0F0F11] border border-[#D4B47C]/40 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#D4B47C]">
                Host Eyes Only · Overnight Dossier &amp; Private Signals
              </p>
              <span className="text-xs text-[#98938B]">
                Hidden when Privacy Curtain is active
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {privateRoundEvents.map((evt) => {
                const recipientNames = (evt.recipientIds ?? [])
                  .map((id) => game.players.find((p) => p.id === id)?.name ?? id)
                  .join(', ');
                return (
                  <div
                    key={evt.id}
                    className="bg-[#141318] border border-[#F0ECE4]/12 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4B47C]">
                      <span>{evt.title}</span>
                      {recipientNames && <span className="text-[#E8C988]">→ {recipientNames}</span>}
                    </div>
                    <p className="text-xs text-[#E4DFD6] leading-relaxed">{evt.message}</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ─── 2. FINAL CONTRACT 30-SECOND ENDGAME VIEW ─────────────────────────────
  if (game.phase === 'final_contract') {
    const nonSyndicateLiving = livingPlayers.filter(
      (p) => getRoleDef(p.role).faction !== 'syndicate'
    );
    return (
      <section
        aria-label="Final Contract 30-second endgame"
        className="bg-[#0F0F11] border border-[#C83A44]/60 p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#DF656E]">
              Endgame Protocol · The Final Contract
            </p>
            <h2 className="font-display text-2xl sm:text-3xl text-[#F0ECE4]">
              30-Second Syndicate Identification
            </h2>
            <p className="text-sm text-[#98938B] max-w-[58ch]">
              The last Syndicate operative has fallen, but a living Detective or Informant remains at the table. The Syndicate has 30 seconds to identify that investigator and steal the win.
            </p>
          </div>

          <div className="bg-[#171113] border border-[#C83A44]/50 px-5 py-3 text-center shrink-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#98938B]">
              Countdown
            </p>
            <p className="font-mono text-2xl font-semibold text-[#D4B47C] tabular-nums">
              {formatTimer(secondsLeft)}
            </p>
          </div>
        </div>

        <div className="bg-[#131217] border border-[#F0ECE4]/14 p-5 space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#D4B47C]">
            Select the Syndicate’s Final Guess
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {nonSyndicateLiving.map((p) => {
              const selected = finalContractTargetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setFinalContractTargetId(p.id)}
                  className={`p-3 text-left border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#24161A] border-[#D4B47C] text-[#F0ECE4]'
                      : 'bg-[#0B0A0D] border-[#F0ECE4]/14 text-[#CFC8BC] hover:border-[#D4B47C]/50'
                  }`}
                >
                  <span className="font-mono text-xs text-[#D4B47C] tabular-nums">
                    Seat {String(p.seatIndex + 1).padStart(2, '0')}
                  </span>
                  <p className="mt-0.5 text-sm font-medium text-[#F0ECE4] truncate">{p.name}</p>
                </button>
              );
            })}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('gavel');
                onResolveFinalContract(finalContractTargetId);
              }}
              className="h-11 px-6 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] font-mono text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Lock Final Contract Verdict</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ─── 3. DAY DISCUSSION VIEW ───────────────────────────────────────────────
  if (game.phase === 'day_discussion') {
    const totalSecs = Math.max(1, game.settings.dayVotingAndWin.discussionSeconds);
    const pctRemaining = Math.min(100, Math.max(0, Math.round((secondsLeft / totalSecs) * 100)));

    return (
      <div className="space-y-6">
        <section
          aria-label="Day discussion timer and tribunal controls"
          className="bg-[#0F0F11] border border-[#F0ECE4]/12 divide-y divide-[#F0ECE4]/12"
        >
          <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#98938B] tabular-nums">
                <span className="text-[#D4B47C]">Day {game.round}</span>
                <span aria-hidden="true" className="text-[#4E4A45]">·</span>
                <span>Open Parlor Debate</span>
              </div>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl text-[#F0ECE4]">
                Alibis, Accusations &amp; Cross-Examination
              </h2>
              <p className="mt-1 text-sm text-[#98938B]">
                Living guests debate overnight clues before the Host calls the Tribunal ballot.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  parlorAudio.playFoley('gavel');
                  onAdvanceToDayVoting();
                }}
                className="h-12 px-6 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] border border-[#E6A98A]/35 text-[#F7F2E8] font-mono text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_28px_rgba(166,28,38,0.42)]"
              >
                <Gavel className="w-4 h-4 text-[#F4D594]" aria-hidden="true" />
                <span>Call Tribunal &amp; Open Ballots</span>
              </button>
            </div>
          </div>

          {/* Parlor Clock Module with Visual Progress Bar */}
          <div className="p-6 bg-[#0B0B0D] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full border border-[#D4B47C]/45 bg-[#131217] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-[#D4B47C]" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#98938B]">
                    Floor Debate Clock
                  </p>
                  <p className="font-mono text-3xl sm:text-4xl text-[#F0ECE4] tabular-nums">
                    {formatTimer(secondsLeft)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className={`h-10 px-4 rounded-[2px] border font-mono text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    timerRunning
                      ? 'bg-[#D4B47C] border-[#D4B47C] text-[#070708] font-semibold'
                      : 'bg-[#17161B] hover:bg-[#1F1D24] border-[#F0ECE4]/18 text-[#F0ECE4]'
                  }`}
                >
                  {timerRunning ? (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{timerRunning ? 'Pause Clock' : 'Start Clock'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSecondsLeft((s) => s + 30)}
                  className="h-10 px-3.5 rounded-[2px] bg-[#141318] border border-[#F0ECE4]/18 font-mono text-xs text-[#CFC8BC] hover:text-[#F0ECE4] tabular-nums cursor-pointer"
                >
                  +30s
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(game.settings.dayVotingAndWin.discussionSeconds);
                  }}
                  aria-label="Reset discussion timer"
                  className="h-10 px-3.5 rounded-[2px] bg-[#141318] border border-[#F0ECE4]/18 font-mono text-xs text-[#98938B] hover:text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="h-1.5 w-full bg-[#18171D] overflow-hidden">
              <div
                style={{ width: `${pctRemaining}%` }}
                className="h-full bg-[#D4B47C] transition-all duration-300"
              />
            </div>
          </div>

          {/* Day Powers (Magistrate Public Reveal & Prosecutor Indictment) */}
          {!rolesHidden &&
            (livingUnrevealedMagistrates.length > 0 || livingUnspentProsecutors.length > 0) && (
              <div className="p-6 space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                  Daytime Powers Available (Host Trigger)
                </p>

                {livingUnrevealedMagistrates.map((mag) => (
                  <div
                    key={mag.id}
                    className="bg-[#131217] border border-[#F0ECE4]/14 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#D4B47C]">
                        Magistrate · {mag.name}
                      </p>
                      <p className="text-xs text-[#98938B]">
                        Publicly reveal to wield 2x ballot weight and a one-time Executive Veto (Doctor can no longer protect them).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        parlorAudio.playFoley('gavel');
                        onRevealMagistrate(mag.id);
                      }}
                      className="h-10 px-4 bg-[#17161B] hover:bg-[#1E1C24] border border-[#D4B47C]/60 font-mono text-xs uppercase tracking-[0.14em] text-[#D4B47C] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reveal Magistrate ({mag.name})</span>
                    </button>
                  </div>
                ))}

                {livingUnspentProsecutors.map((pros) => (
                  <div
                    key={pros.id}
                    className="bg-[#131217] border border-[#F0ECE4]/14 p-4 space-y-3"
                  >
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#D4B47C]">
                        Prosecutor Indictment · {pros.name} (Once Per Match)
                      </p>
                      <p className="text-xs text-[#98938B]">
                        Publicly accuse a guest of their exact role. Correct = target exposed &amp; roleblocked tonight; Wrong = Prosecutor silenced for 2 days.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <select
                        suppressHydrationWarning
                        aria-label={`Prosecutor target for ${pros.name}`}
                        value={prosecutorTargetId}
                        onChange={(e) => setProsecutorTargetId(e.target.value)}
                        className="h-10 px-3 bg-[#0A0A0C] border border-[#F0ECE4]/18 text-sm text-[#F0ECE4]"
                      >
                        <option value="">— Accused Guest —</option>
                        {livingPlayers
                          .filter((p) => p.id !== pros.id)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              Seat {String(p.seatIndex + 1).padStart(2, '0')} · {p.name}
                            </option>
                          ))}
                      </select>

                      <select
                        suppressHydrationWarning
                        aria-label={`Prosecutor guessed role for ${pros.name}`}
                        value={prosecutorGuessedRole}
                        onChange={(e) => setProsecutorGuessedRole(e.target.value as RoleId)}
                        className="h-10 px-3 bg-[#0A0A0C] border border-[#F0ECE4]/18 text-sm text-[#F0ECE4]"
                      >
                        {Object.values(ROLES).map((role) => (
                          <option key={role.id} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={!prosecutorTargetId}
                        onClick={() => {
                          if (!prosecutorTargetId) return;
                          parlorAudio.playFoley('gavel');
                          onProsecutorCallout(pros.id, prosecutorTargetId, prosecutorGuessedRole);
                        }}
                        className="h-10 px-4 bg-[#A61C26] hover:bg-[#C42430] disabled:opacity-40 text-[#F0ECE4] font-mono text-xs uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Execute Callout</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </section>
      </div>
    );
  }

  // ─── 4. DAY VOTING & FORENSIC BALLOT MATRIX VIEW ──────────────────────────
  const isTie = ballotTally.guilty > 0 && ballotTally.guilty === ballotTally.innocent;
  const needsModeratorTieBreak =
    isTie && game.settings.dayVotingAndWin.tieVoteRule === 'moderator_decides';

  return (
    <div className="space-y-6">
      <section
        aria-label="Day Tribunal voting and forensic ballot matrix"
        className="bg-[#0F0F11] border border-[#F0ECE4]/12 divide-y divide-[#F0ECE4]/12"
      >
        {/* Header */}
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#98938B] tabular-nums">
              <span className="text-[#D4B47C]">Day {game.round} Tribunal</span>
              <span aria-hidden="true" className="text-[#4E4A45]">·</span>
              <span>
                Tie Rule: {game.settings.dayVotingAndWin.tieVoteRule.replace(/_/g, ' ')}
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl text-[#F0ECE4]">
              The Velvet Tribunal Ballot
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              parlorAudio.playFoley('brass');
              onAdvanceToNight();
            }}
            className="h-10 px-4 bg-[#17161B] hover:bg-[#1E1C24] border border-[#F0ECE4]/18 hover:border-[#D4B47C]/55 text-xs font-medium text-[#E4DFD6] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>No Elimination Today · Proceed to Night {game.round + 1}</span>
          </button>
        </div>

        {/* Tactile Accused Guest Selector Grid + Optional Nominator */}
        <div className="p-6 bg-[#0B0B0D] space-y-5">
          <div className="space-y-2.5">
            <label
              htmlFor="tribunal-nominee-select"
              className="block font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4B47C]"
            >
              01. Accused Guest on the Stand (Select Nominee)
            </label>

            {/* Quick 1-Tap Seat Selector Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {livingPlayers.map((p) => {
                const isSelected = nomineeId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      parlorAudio.playFoley('paper');
                      setNomineeId(p.id);
                    }}
                    className={`p-3 text-left border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#221619] border-[#D4B47C] text-[#F0ECE4]'
                        : 'bg-[#111014] border-[#F0ECE4]/14 text-[#CFC8BC] hover:border-[#D4B47C]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <span
                        className={`font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums ${
                          isSelected ? 'text-[#D4B47C]' : 'text-[#8E8980]'
                        }`}
                      >
                        Seat {String(p.seatIndex + 1).padStart(2, '0')}
                      </span>
                      <p className="text-sm font-medium truncate">{p.name}</p>
                    </div>
                    {isSelected && (
                      <Gavel className="w-3.5 h-3.5 text-[#D4B47C] shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[#F0ECE4]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label
              htmlFor="tribunal-nominator-select"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#98938B] whitespace-nowrap"
            >
              Nominated By (Optional Forensics)
            </label>
            <select
              id="tribunal-nominator-select"
              suppressHydrationWarning
              value={nominatorId}
              onChange={(e) => setNominatorId(e.target.value)}
              className="w-full sm:max-w-[320px] h-10 px-3 bg-[#0F0F11] border border-[#F0ECE4]/18 text-sm text-[#F0ECE4] focus:outline-none focus:border-[#D4B47C]"
            >
              <option value="">— Floor Consensus / Unrecorded —</option>
              {livingPlayers
                .filter((p) => p.id !== nomineeId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    Seat {String(p.seatIndex + 1).padStart(2, '0')} · {p.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Forensic Ballot Matrix */}
        <div className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                02. Forensic Ballot Roll Call
              </p>
              <p className="text-xs text-[#98938B]">
                Record each seat’s Guilty, Innocent, or Abstain vote. Revealed Magistrates count 2x; silenced guests count 0x.
              </p>
            </div>

            <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.14em] tabular-nums shrink-0">
              <span className="text-[#DF656E] whitespace-nowrap">Guilty: {ballotTally.guilty}</span>
              <span aria-hidden="true" className="text-[#4E4A45]">·</span>
              <span className="text-[#7AAED6] whitespace-nowrap">Innocent: {ballotTally.innocent}</span>
              <span aria-hidden="true" className="text-[#4E4A45]">·</span>
              <span className="text-[#98938B] whitespace-nowrap">Abstain: {ballotTally.abstain}</span>
            </div>
          </div>

          <div className="divide-y divide-[#F0ECE4]/10 border border-[#F0ECE4]/14">
            {orderedPlayers.map((voter, idx) => {
              const isEligibleGhost =
                !voter.alive &&
                game.settings.dayVotingAndWin.ghostBallots &&
                !voter.ghostVoteUsed;

              if (!voter.alive && !isEligibleGhost) {
                return null;
              }

              const weight = voter.alive
                ? getEffectiveVoteWeight(voter, game.round)
                : 1;
              const isSilenced = voter.alive && weight === 0;
              const currentVote: VoteChoice = votes[voter.id] ?? 'abstain';

              return (
                <div
                  key={voter.id}
                  className="p-3.5 bg-[#121116] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-[#98938B] tabular-nums w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-[#F0ECE4] truncate">
                          {voter.name}
                        </span>
                        {voter.id === nomineeId && (
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D4B47C]">
                            On Trial
                          </span>
                        )}
                        {isEligibleGhost && (
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7AAED6]">
                            Ghost Ballot (1 Left)
                          </span>
                        )}
                        {voter.magistrateRevealed && voter.alive && (
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D4B47C]">
                            2x Magistrate Weight
                          </span>
                        )}
                        {isSilenced && (
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#DF656E]">
                            Silenced (0x Weight)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label={`Ballot vote for ${voter.name}`}
                    className="grid grid-cols-3 gap-px bg-[#F0ECE4]/14 border border-[#F0ECE4]/14 shrink-0"
                  >
                    {(['guilty', 'innocent', 'abstain'] as const).map((choice) => {
                      const active = currentVote === choice;
                      return (
                        <button
                          key={choice}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={isSilenced}
                          onClick={() => {
                            parlorAudio.playFoley('paper');
                            setVotes((prev) => ({ ...prev, [voter.id]: choice }));
                          }}
                          className={`h-8 px-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-35 ${
                            active
                              ? choice === 'guilty'
                                ? 'bg-[#A61C26] text-[#F0ECE4] font-semibold'
                                : choice === 'innocent'
                                ? 'bg-[#25455E] text-[#F0ECE4] font-semibold'
                                : 'bg-[#26232E] text-[#D4B47C] font-semibold'
                              : 'bg-[#0F0F11] text-[#98938B] hover:text-[#F0ECE4]'
                          }`}
                        >
                          {choice}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Optional Magistrate Executive Veto */}
          {vetoCapableMagistrate && (
            <div className="bg-[#16141B] border border-[#D4B47C]/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#D4B47C]">
                  Magistrate Executive Veto Available · {vetoCapableMagistrate.name}
                </p>
                <p className="text-xs text-[#98938B]">
                  Once per game, a revealed Magistrate may pardon the nominee and immediately end the tribunal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInvokeMagistrateVeto((v) => !v)}
                aria-pressed={invokeMagistrateVeto}
                className={`h-9 px-4 border font-mono text-xs uppercase tracking-[0.14em] cursor-pointer whitespace-nowrap ${
                  invokeMagistrateVeto
                    ? 'bg-[#D4B47C] border-[#D4B47C] text-[#070708] font-semibold'
                    : 'bg-[#0F0F11] border-[#34303A] text-[#D4B47C]'
                }`}
              >
                {invokeMagistrateVeto ? 'Executive Veto Active' : 'Invoke Executive Veto'}
              </button>
            </div>
          )}

          {/* Moderator Tie-Break Prompt */}
          {needsModeratorTieBreak && !invokeMagistrateVeto && (
            <div className="bg-[#171215] border border-[#C83A44]/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-[#D4B47C] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#D4B47C]">
                    Deadlocked Ballot ({ballotTally.guilty} Guilty vs {ballotTally.innocent} Innocent)
                  </p>
                  <p className="text-xs text-[#98938B]">
                    House Rules set Tie Resolution to Host Decides. Choose whether the tie executes or spares the nominee.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModeratorTieExecute((v) => !v)}
                className={`h-9 px-4 border font-mono text-xs uppercase tracking-[0.14em] cursor-pointer whitespace-nowrap shrink-0 ${
                  moderatorTieExecute
                    ? 'bg-[#A61C26] border-[#C83A44] text-[#F0ECE4]'
                    : 'bg-[#141318] border-[#34303A] text-[#F0ECE4]'
                }`}
              >
                {moderatorTieExecute ? 'Host Tie-Break: Execute' : 'Host Tie-Break: Spare'}
              </button>
            </div>
          )}
        </div>

        {/* Footer Verdict Action */}
        <div className="p-6 bg-[#0B0B0D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#F0ECE4] tabular-nums">
              Projected Verdict:{' '}
              {invokeMagistrateVeto
                ? 'Executive Veto (Spared)'
                : ballotTally.guilty > ballotTally.innocent
                ? `Executed (${ballotTally.guilty} to ${ballotTally.innocent})`
                : isTie
                ? `Tied Ballot (${ballotTally.guilty} to ${ballotTally.innocent})`
                : `Spared (${ballotTally.guilty} to ${ballotTally.innocent})`}
            </p>
            <p className="text-xs text-[#98938B]">
              Resolving the ballot logs the Forensic Vote Matrix and advances the match.
            </p>
          </div>

          <button
            type="button"
            disabled={!nomineeId}
            onClick={() => {
              if (!nomineeId) return;
              parlorAudio.playFoley('gavel');
              onResolveDayVote({
                nominatorId: nominatorId || null,
                nomineeId,
                votes,
                magistrateVetoById: invokeMagistrateVeto ? vetoCapableMagistrate?.id : undefined,
                moderatorTieBreakExecute: moderatorTieExecute,
              });
            }}
            className="h-12 px-6 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] disabled:opacity-40 border border-[#E6A98A]/35 text-[#F7F2E8] font-mono text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_28px_rgba(166,28,38,0.42)]"
          >
            <Gavel className="w-4 h-4 text-[#F4D594]" aria-hidden="true" />
            <span>Record Verdict &amp; Resolve Ballot</span>
          </button>
        </div>
      </section>
    </div>
  );
}
