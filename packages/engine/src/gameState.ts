import { resolveNightPhase } from './nightResolver';
import { getRoleDef } from './roles';
import { DEFAULT_SETTINGS } from './settings';
import type {
  ForensicVoteRecord,
  GameEvent,
  GameSettings,
  GameState,
  GameStateSnapshot,
  NightAction,
  PlayerState,
  RoleId,
  VoteChoice,
} from './types';
import { evaluateWinCondition, getEffectiveVoteWeight } from './winEvaluator';

/** Cryptographically random 32-bit unsigned integer (falls back gracefully if Web Crypto unavailable). */
export function generateCryptoSeed(): number {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0]!;
  }
  return ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
}

/** Unbiased random integer in [0, maxExclusive) using rejection sampling over Web Crypto CSPRNG. */
function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    let val = 0;
    do {
      globalThis.crypto.getRandomValues(buf);
      val = buf[0]!;
    } while (val >= limit);
    return val % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

/** Deterministic PRNG (Mulberry32) used when an explicit seed is provided (e.g. unit tests / replays). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** True unbiased Fisher-Yates shuffle using Web Crypto CSPRNG (zero seat-position bias). */
export function shuffleUnbiased<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function createSnapshot(state: GameState): GameStateSnapshot {
  const { history: _h, ...rest } = state;
  return structuredClone(rest);
}

function pushSnapshot(state: GameState): GameStateSnapshot[] {
  return [...state.history, createSnapshot(state)];
}

const DELUDED_MASKS: RoleId[] = ['detective', 'doctor', 'tracker'];

export function createInitialGameState(params: {
  playerNames: string[];
  roles: RoleId[];
  settings?: GameSettings;
  seed?: number;
  preserveRoleOrder?: boolean;
}): GameState {
  const settings = params.settings ?? structuredClone(DEFAULT_SETTINGS);
  const hasExplicitSeed = params.seed !== undefined;
  const seed = params.seed ?? generateCryptoSeed();
  const rand = mulberry32(seed);

  // Use true cryptographic unbiased Fisher-Yates when no fixed test seed is supplied!
  const assignedRoles = params.preserveRoleOrder
    ? [...params.roles]
    : hasExplicitSeed
    ? shuffleWithSeed(params.roles, seed)
    : shuffleUnbiased(params.roles);

  const players: PlayerState[] = params.playerNames.map((name, idx) => {
    const role = assignedRoles[idx] ?? 'citizen';
    const perceivedRole: RoleId =
      role === 'deluded'
        ? DELUDED_MASKS[Math.floor(rand() * DELUDED_MASKS.length)]!
        : role;

    return {
      id: `p-${idx + 1}`,
      name,
      seatIndex: idx,
      role,
      perceivedRole,
      originalRole: role,
      alive: true,
      deathRound: null,
      deathCause: null,
      cleanedByJanitor: false,
      revealedRole: null,
      ghostVoteUsed: false,
      selfProtectCount: 0,
      lastProtectedTargetId: null,
      bulletsRemaining: role === 'vigilante' ? settings.protectionAndCombat.vigilanteBullets : 0,
      alertsRemaining: role === 'veteran' ? settings.protectionAndCombat.veteranAlerts : 0,
      vestsRemaining: role === 'survivor' ? 3 : 0,
      magistrateRevealed: false,
      magistrateVetoUsed: false,
      prosecutorUsed: false,
      silencedUntilRound: null,
      doused: false,
      executionerTargetId: null,
      vigilanteGuiltPending: false,
      jesterHauntPending: false,
      jesterGuiltyVoters: [],
      jesterWon: false,
      executionerWon: false,
      jailedThisNight: false,
      framedThisNight: false,
      poisonedThisNight: false,
      roleblockedThisNight: false,
      sleeperAwakened: false,
    };
  });

  // Assign random Town target to any Executioner
  const townCandidates = players.filter(
    (p) => getRoleDef(p.role).faction === 'town' && p.role !== 'magistrate' && p.role !== 'martyr'
  );
  for (const p of players) {
    if (p.role === 'executioner' && townCandidates.length > 0) {
      const target = townCandidates[Math.floor(rand() * townCandidates.length)]!;
      p.executionerTargetId = target.id;
    }
  }

  return {
    round: 1,
    phase: 'role_reveal',
    players,
    settings,
    events: [
      {
        id: 'evt-init',
        round: 1,
        phase: 'role_reveal',
        visibility: 'public',
        title: 'The Doors Lock After Dark',
        message: `${players.length} members have taken their seats at The Velvet Syndicate.`,
        category: 'system',
      },
    ],
    voteHistory: [],
    lastExecutedPlayerId: null,
    lastNightActions: [],
    lastNightDeaths: [],
    winResult: null,
    seed,
    history: [],
  };
}

export function advanceToNight(state: GameState): GameState {
  return {
    ...state,
    phase: 'night',
    history: pushSnapshot(state),
  };
}

export function submitNightPhase(state: GameState, actions: NightAction[]): GameState {
  const history = pushSnapshot(state);
  const { players, output } = resolveNightPhase(
    state.players,
    actions,
    state.settings,
    state.round,
    state.lastExecutedPlayerId
  );

  const winResult = evaluateWinCondition(players, state.settings, state.round);
  const nextPhase = winResult
    ? winResult.finalContractPending
      ? 'final_contract'
      : 'game_over'
    : 'dawn';

  return {
    ...state,
    phase: nextPhase,
    players,
    events: [...state.events, ...output.events],
    lastNightActions: structuredClone(actions),
    lastNightDeaths: output.deaths.map((d) => d.playerId),
    winResult,
    history,
  };
}

export function advanceToDayDiscussion(state: GameState): GameState {
  return {
    ...state,
    phase: 'day_discussion',
    history: pushSnapshot(state),
  };
}

export function advanceToDayVoting(state: GameState): GameState {
  return {
    ...state,
    phase: 'day_voting',
    history: pushSnapshot(state),
  };
}

/**
 * Magistrate publicly reveals during Day for 2 votes + 1 Executive Veto (cannot be healed by Doctor afterward).
 */
export function revealMagistrate(state: GameState, playerId: string): GameState {
  const history = pushSnapshot(state);
  const players = structuredClone(state.players);
  const target = players.find((p) => p.id === playerId && p.alive && p.role === 'magistrate');
  if (!target || target.magistrateRevealed) return state;

  target.magistrateRevealed = true;
  target.revealedRole = 'magistrate';

  const event: GameEvent = {
    id: `evt-mag-${state.round}-${Date.now()}`,
    round: state.round,
    phase: state.phase,
    visibility: 'public',
    title: 'The Magistrate Takes the Gavel',
    message: `${target.name} has publicly revealed as the Magistrate! They now wield 2 votes and a one-time Executive Veto (and can no longer be protected by a Doctor).`,
    category: 'system',
  };

  return {
    ...state,
    players,
    events: [...state.events, event],
    history,
  };
}

/**
 * Prosecutor once-per-game Day callout: right = target exposed & blocked; wrong = Prosecutor silenced for 2 days.
 */
export function executeProsecutorCallout(
  state: GameState,
  prosecutorId: string,
  targetId: string,
  guessedRole: RoleId
): GameState {
  const history = pushSnapshot(state);
  const players = structuredClone(state.players);
  const prosecutor = players.find(
    (p) => p.id === prosecutorId && p.alive && p.role === 'prosecutor' && !p.prosecutorUsed
  );
  const target = players.find((p) => p.id === targetId && p.alive);
  if (!prosecutor || !target) return state;

  prosecutor.prosecutorUsed = true;
  const correct = target.role === guessedRole;

  if (correct) {
    target.revealedRole = target.role;
    target.roleblockedThisNight = true;
  } else {
    prosecutor.silencedUntilRound = state.round + 2;
  }

  const event: GameEvent = {
    id: `evt-pros-${state.round}-${Date.now()}`,
    round: state.round,
    phase: state.phase,
    visibility: 'public',
    title: correct ? 'Prosecutor Indictment Sustained!' : 'Prosecutor Indictment Overruled',
    message: correct
      ? `${prosecutor.name} correctly exposed ${target.name} as the ${getRoleDef(target.role).name}!`
      : `${prosecutor.name} missed their accusation against ${target.name} and is silenced for 2 days.`,
    category: 'prosecutor',
  };

  return {
    ...state,
    players,
    events: [...state.events, event],
    history,
  };
}

/**
 * Resolves a Day Trial Vote, recording the Forensic Vote Matrix, Ghost Ballots,
 * Magistrate 2x votes & Executive Veto, Martyr loss, Jester win/haunt, Executioner win, and Tie rules.
 */
export function resolveDayVote(
  state: GameState,
  params: {
    nominatorId: string | null;
    nomineeId: string;
    votes: Record<string, VoteChoice>;
    magistrateVetoById?: string;
    moderatorTieBreakExecute?: boolean;
  }
): GameState {
  const history = pushSnapshot(state);
  const players = structuredClone(state.players);
  const byId = new Map(players.map((p) => [p.id, p]));
  const nominee = byId.get(params.nomineeId);
  if (!nominee || !nominee.alive) return state;

  const events: GameEvent[] = [];

  // Tally votes (living effective weight + single-use Ghost Ballots)
  let guiltyCount = 0;
  let innocentCount = 0;
  let abstainCount = 0;
  const ghostVoterIds: string[] = [];
  const guiltyVoterIds: string[] = [];

  for (const [voterId, choice] of Object.entries(params.votes)) {
    const voter = byId.get(voterId);
    if (!voter) continue;

    let weight = 0;
    if (voter.alive) {
      weight = getEffectiveVoteWeight(voter, state.round);
    } else if (state.settings.dayVotingAndWin.ghostBallots && !voter.ghostVoteUsed && choice !== 'abstain') {
      weight = 1;
      voter.ghostVoteUsed = true;
      ghostVoterIds.push(voter.id);
    }

    if (weight === 0) continue;

    if (choice === 'guilty') {
      guiltyCount += weight;
      guiltyVoterIds.push(voter.id);
    } else if (choice === 'innocent') {
      innocentCount += weight;
    } else {
      abstainCount += weight;
    }
  }

  // Check Magistrate Executive Veto
  if (params.magistrateVetoById) {
    const mag = byId.get(params.magistrateVetoById);
    if (mag && mag.alive && mag.role === 'magistrate' && mag.magistrateRevealed && !mag.magistrateVetoUsed) {
      mag.magistrateVetoUsed = true;
      const record: ForensicVoteRecord = {
        round: state.round,
        nominatorId: params.nominatorId,
        nomineeId: nominee.id,
        votes: { ...params.votes },
        ghostVoterIds,
        guiltyCount,
        innocentCount,
        abstainCount,
        outcome: 'vetoed',
        magistrateVetoed: true,
      };
      events.push({
        id: `evt-veto-${state.round}`,
        round: state.round,
        phase: 'day_voting',
        visibility: 'public',
        title: 'Executive Veto Invoked',
        message: `Magistrate ${mag.name} vetoed the execution of ${nominee.name}.`,
        category: 'vote',
      });
      return {
        ...state,
        round: state.round + 1,
        phase: 'night',
        players,
        voteHistory: [...state.voteHistory, record],
        events: [...state.events, ...events],
        lastExecutedPlayerId: null,
        history,
      };
    }
  }

  // Determine outcome
  let executed = false;
  let outcome: ForensicVoteRecord['outcome'] = 'spared';

  if (guiltyCount > innocentCount) {
    executed = true;
    outcome = 'executed';
  } else if (guiltyCount === innocentCount && guiltyCount > 0) {
    const tieRule = state.settings.dayVotingAndWin.tieVoteRule;
    if (tieRule === 'no_elimination') {
      outcome = 'tied_no_elim';
    } else if (tieRule === 'runoff') {
      outcome = 'runoff';
    } else if (tieRule === 'moderator_decides') {
      executed = Boolean(params.moderatorTieBreakExecute);
      outcome = executed ? 'executed' : 'tied_no_elim';
    } else if (tieRule === 'random') {
      executed = mulberry32(state.seed + state.round * 997)() >= 0.5;
      outcome = executed ? 'executed' : 'tied_no_elim';
    }
  }

  const record: ForensicVoteRecord = {
    round: state.round,
    nominatorId: params.nominatorId,
    nomineeId: nominee.id,
    votes: { ...params.votes },
    ghostVoterIds,
    guiltyCount,
    innocentCount,
    abstainCount,
    outcome,
  };

  let lastExecutedPlayerId: string | null = null;
  let winResult = state.winResult;

  if (executed) {
    nominee.alive = false;
    nominee.deathRound = state.round;
    nominee.deathCause = 'Executed by Day vote';
    nominee.revealedRole = state.settings.dayVotingAndWin.revealRoleOnDeath ? nominee.role : null;
    lastExecutedPlayerId = nominee.id;

    events.push({
      id: `evt-exec-${state.round}`,
      round: state.round,
      phase: 'day_voting',
      visibility: 'public',
      title: `${nominee.name} Executed`,
      message: state.settings.dayVotingAndWin.revealRoleOnDeath
        ? `${nominee.name} was voted out (${guiltyCount} to ${innocentCount}). They were the ${getRoleDef(nominee.role).name}.`
        : `${nominee.name} was voted out (${guiltyCount} to ${innocentCount}).`,
      category: 'vote',
    });

    // Martyr executed by Day vote -> Syndicate wins immediately!
    if (nominee.role === 'martyr') {
      winResult = {
        winner: 'syndicate',
        coWinnerIds: players
          .filter((p) => (p.role === 'survivor' && p.alive) || p.jesterWon || p.executionerWon)
          .map((p) => p.id),
        reason: `Town executed the Martyr (${nominee.name})! The Syndicate claims immediate victory.`,
      };
    }

    // Executioner check
    for (const p of players) {
      if (p.alive && p.role === 'executioner' && p.executionerTargetId === nominee.id) {
        p.executionerWon = true;
        events.push({
          id: `evt-exe-win-${state.round}`,
          round: state.round,
          phase: 'day_voting',
          visibility: 'public',
          title: 'Executioner Objective Complete',
          message: `${p.name} succeeded in having their target executed and secures a co-victory!`,
          category: 'win',
        });
      }
    }

    // Jester executed!
    if (nominee.role === 'jester') {
      nominee.jesterWon = true;
      if (state.settings.dayVotingAndWin.jesterMode === 'instant_end') {
        winResult = {
          winner: 'jester',
          coWinnerIds: players
            .filter((p) => p.role === 'survivor' && p.alive)
            .map((p) => p.id),
          reason: `The Jester (${nominee.name}) tricked the table into executing them and wins immediately!`,
        };
      } else {
        nominee.jesterHauntPending = true;
        nominee.jesterGuiltyVoters = guiltyVoterIds.filter((id) => id !== nominee.id);
        events.push({
          id: `evt-jester-haunt-${state.round}`,
          round: state.round,
          phase: 'day_voting',
          visibility: 'public',
          title: 'The Jester Laughs Last',
          message: `${nominee.name} was the Jester! They have won and will haunt one Guilty voter tonight with an Unstoppable kill.`,
          category: 'win',
        });
      }
    }

    // Capo promotion check if last killing Mafia was executed
    if (state.settings.syndicateProtocol.capoPromotion) {
      const livingSyndicate = players.filter(
        (p) => p.alive && getRoleDef(p.role).faction === 'syndicate'
      );
      const hasKilling = livingSyndicate.some((p) => getRoleDef(p.role).isKillingRole);
      if (livingSyndicate.length > 0 && !hasKilling) {
        const promo = livingSyndicate.find((p) => p.role !== 'sleeper_agent') ?? livingSyndicate[0]!;
        promo.role = 'mafioso';
        promo.perceivedRole = 'mafioso';
        events.push({
          visibility: 'syndicate',
          recipientIds: livingSyndicate.map((p) => p.id),
          id: `evt-capo-day-${state.round}`,
          round: state.round,
          phase: 'day_voting',
          title: 'Capo Promotion',
          message: `${promo.name} has been promoted to Mafioso.`,
          category: 'promotion',
        });
      }
    }
  } else {
    events.push({
      id: `evt-spare-${state.round}`,
      round: state.round,
      phase: 'day_voting',
      visibility: 'public',
      title: outcome === 'runoff' ? 'Tie Vote: Runoff Required' : `${nominee.name} Spared`,
      message: `${nominee.name} survived the ballot (${guiltyCount} Guilty, ${innocentCount} Innocent).`,
      category: 'vote',
    });
  }

  if (!winResult) {
    winResult = evaluateWinCondition(players, state.settings, state.round);
  }

  const nextPhase = winResult
    ? winResult.finalContractPending
      ? 'final_contract'
      : 'game_over'
    : outcome === 'runoff'
    ? 'day_voting'
    : 'night';

  return {
    ...state,
    round: nextPhase === 'night' ? state.round + 1 : state.round,
    phase: nextPhase,
    players,
    voteHistory: [...state.voteHistory, record],
    events: [...state.events, ...events],
    lastExecutedPlayerId,
    winResult,
    history,
  };
}

/**
 * Resolves the Final Contract 30-second Endgame Guess.
 */
export function resolveFinalContract(state: GameState, guessedPlayerId: string): GameState {
  const history = pushSnapshot(state);
  const guessed = state.players.find((p) => p.id === guessedPlayerId);
  const success = Boolean(
    guessed && (guessed.role === 'detective' || guessed.role === 'informant')
  );

  const winResult = evaluateWinCondition(state.players, state.settings, state.round, {
    finalContractResolved: true,
    finalContractSuccess: success,
  });

  return {
    ...state,
    phase: 'game_over',
    winResult,
    events: [
      ...state.events,
      {
        id: `evt-fc-${Date.now()}`,
        round: state.round,
        phase: 'final_contract',
        visibility: 'public',
        title: success ? 'Final Contract Fulfilled' : 'Final Contract Failed',
        message: success
          ? `The Syndicate identified ${guessed?.name} (${getRoleDef(guessed!.role).name}) and stole victory!`
          : `The Syndicate guessed ${guessed?.name ?? 'nobody'} and missed. Town secures the win!`,
        category: 'win',
      },
    ],
    history,
  };
}

// ─── EVENT-SOURCED UNDO & 3 RESTART MODES (Section 4D) ─────────────────────

/** (1) Undo Last Action */
export function undoLastAction(state: GameState): GameState {
  if (state.history.length === 0) return state;
  const previous = state.history[state.history.length - 1]!;
  return {
    ...structuredClone(previous),
    history: state.history.slice(0, -1),
  };
}

/** (2) Rewind Night: re-opens the most recent Night phase with previous entries pre-filled */
export function rewindNight(state: GameState): GameState {
  const savedActions = structuredClone(state.lastNightActions);
  for (let i = state.history.length - 1; i >= 0; i--) {
    const snap = state.history[i]!;
    if (snap.phase === 'night') {
      return {
        ...structuredClone(snap),
        lastNightActions: savedActions,
        history: state.history.slice(0, i),
      };
    }
  }
  return state;
}

/** (3) Restart Same Roles: resets to Night 1 keeping identical role assignments */
export function restartSameRoles(state: GameState): GameState {
  const orderedPlayers = [...state.players].sort((a, b) => a.seatIndex - b.seatIndex);
  const fresh = createInitialGameState({
    playerNames: orderedPlayers.map((p) => p.name),
    roles: orderedPlayers.map((p) => p.originalRole),
    settings: structuredClone(state.settings),
    seed: state.seed,
    preserveRoleOrder: true,
  });
  return {
    ...fresh,
    phase: 'night',
  };
}

/** (4) Rematch: same roster + same role counts, freshly reshuffled (unbiased cryptographic shuffle unless seeded) */
export function rematchGame(state: GameState, newSeed?: number): GameState {
  const orderedPlayers = [...state.players].sort((a, b) => a.seatIndex - b.seatIndex);
  return createInitialGameState({
    playerNames: orderedPlayers.map((p) => p.name),
    roles: orderedPlayers.map((p) => p.originalRole),
    settings: structuredClone(state.settings),
    seed: newSeed,
    preserveRoleOrder: false,
  });
}

/** (5) New Script: same roster, newly balanced role setup (unbiased cryptographic shuffle unless seeded) */
export function startNewScript(
  state: GameState,
  newRoles: RoleId[],
  newSeed?: number
): GameState {
  const orderedPlayers = [...state.players].sort((a, b) => a.seatIndex - b.seatIndex);
  return createInitialGameState({
    playerNames: orderedPlayers.map((p) => p.name),
    roles: newRoles,
    settings: structuredClone(state.settings),
    seed: newSeed,
    preserveRoleOrder: false,
  });
}
