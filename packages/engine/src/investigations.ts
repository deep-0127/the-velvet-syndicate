import { getRoleDef } from './roles';
import type { GameSettings, PlayerState, RoleId } from './types';

export type DetectiveResult = 'Mafia' | 'Innocent';
export type SheriffResult = 'Suspicious' | 'Not Suspicious';

/**
 * Computes Detective alignment check per Section 4B Investigation & Alignment Truth Matrix.
 */
export function evaluateDetectiveResult(
  target: PlayerState,
  settings: GameSettings,
  isActorImpaired: boolean
): DetectiveResult {
  let result: DetectiveResult;

  if (target.framedThisNight) {
    result = 'Mafia';
  } else if (target.role === 'miller') {
    result = 'Mafia';
  } else if (target.role === 'sleeper_agent') {
    result = 'Innocent';
  } else if (target.role === 'godfather') {
    result = settings.syndicateProtocol.godfatherAppearsInnocent ? 'Innocent' : 'Mafia';
  } else {
    const def = getRoleDef(target.role);
    // Serial Killer, Arsonist, Jester, Survivor, Executioner all appear Innocent to Detective
    result = def.faction === 'syndicate' ? 'Mafia' : 'Innocent';
  }

  if (isActorImpaired) {
    return result === 'Mafia' ? 'Innocent' : 'Mafia';
  }
  return result;
}

/**
 * Computes Sheriff suspicion check per Section 4B Investigation & Alignment Truth Matrix.
 */
export function evaluateSheriffResult(
  target: PlayerState,
  settings: GameSettings,
  isActorImpaired: boolean
): SheriffResult {
  let result: SheriffResult;

  if (target.framedThisNight) {
    result = 'Suspicious';
  } else if (target.role === 'miller') {
    result = 'Suspicious';
  } else if (target.role === 'sleeper_agent') {
    result = 'Not Suspicious';
  } else if (target.role === 'godfather') {
    result = settings.syndicateProtocol.godfatherAppearsInnocent ? 'Not Suspicious' : 'Suspicious';
  } else if (target.role === 'serial_killer' || target.role === 'arsonist') {
    result = 'Suspicious';
  } else {
    const def = getRoleDef(target.role);
    result = def.faction === 'syndicate' ? 'Suspicious' : 'Not Suspicious';
  }

  if (isActorImpaired) {
    return result === 'Suspicious' ? 'Not Suspicious' : 'Suspicious';
  }
  return result;
}

/**
 * Consigliere learns exact role (immune to Framer & Miller).
 */
export function evaluateConsigliereResult(target: PlayerState): RoleId {
  return target.role;
}

/**
 * Returns the two living immediate circular neighbors (left and right) of a player by seatIndex.
 */
export function getLivingCircularNeighbors(
  players: PlayerState[],
  playerId: string
): [PlayerState | null, PlayerState | null] {
  const living = [...players]
    .filter((p) => p.alive)
    .sort((a, b) => a.seatIndex - b.seatIndex);

  const idx = living.findIndex((p) => p.id === playerId);
  if (idx === -1 || living.length <= 1) {
    return [null, null];
  }
  if (living.length === 2) {
    const other = living[idx === 0 ? 1 : 0] ?? null;
    return [other, null];
  }

  const left = living[(idx - 1 + living.length) % living.length] ?? null;
  const right = living[(idx + 1) % living.length] ?? null;
  return [left, right];
}

/**
 * Whisper-Sense counts living immediate circular neighbors who are Syndicate or Neutral Killers.
 */
export function evaluateWhisperSenseCount(
  players: PlayerState[],
  actorId: string,
  isActorImpaired: boolean
): number {
  const [left, right] = getLivingCircularNeighbors(players, actorId);
  const neighbors = [left, right].filter((p): p is PlayerState => p !== null);

  let evilCount = 0;
  for (const n of neighbors) {
    const def = getRoleDef(n.role);
    if (def.faction === 'syndicate' || (def.faction === 'neutral' && def.isKillingRole)) {
      evilCount++;
    }
  }

  if (isActorImpaired) {
    // Plausible false integer in [0..2] differing from true count
    return (evilCount + 1) % 3;
  }
  return evilCount;
}
