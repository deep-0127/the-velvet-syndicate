import { getRoleCoordinationTier } from './coordinationMatrix';
import { getRoleDef } from './roles';
import type { GameState, NightActionType, PlayerState } from './types';

/**
 * Returns the exact list of legal target players for a given actor and night action,
 * enforcing:
 * - No self-targeting for killers, blockers, Fixer, Puppeteer, investigators, Framer, Janitor, etc.
 * - Doctor self-protect cap & consecutive-target ban.
 * - Per-role Syndicate coordination: known teammates exclude any role in Blind Cell
 *   (e.g. unawakened Sleeper Agent or Host-set Blind Cell role) and respect the Host Bussing toggle.
 * - Jester Haunt restricted strictly to Guilty voters; Amnesiac restricted to dead uncleaned players.
 */
export function getValidNightTargets(
  game: GameState,
  actor: PlayerState,
  actionType: NightActionType,
  primaryTargetId?: string
): PlayerState[] {
  const living = game.players.filter((p) => p.alive);
  const dead = game.players.filter((p) => !p.alive);

  // Dead-target actions
  if (actionType === 'amnesiac_remember') {
    return dead.filter((p) => !p.cleanedByJanitor);
  }

  if (actionType === 'jester_haunt') {
    if (actor.jesterGuiltyVoters.length > 0) {
      return living.filter((p) => actor.jesterGuiltyVoters.includes(p.id));
    }
    return living.filter((p) => p.id !== actor.id);
  }

  // Self-activation / no-target actions
  if (
    actionType === 'alert' ||
    actionType === 'vest' ||
    actionType === 'arsonist_ignite' ||
    actionType === 'whisper_sense' ||
    actionType === 'coroner_autopsy'
  ) {
    return [];
  }

  const actorDef = getRoleDef(actor.role);
  const allRoles = game.players.map((p) => p.role);
  const allowBussing = Boolean(game.settings.syndicateProtocol.allowSyndicateFriendlyFire);
  const actorTier = getRoleCoordinationTier(actor.role, allRoles, game.settings);
  const actorIsKnownSyndicate =
    actorDef.faction === 'syndicate' &&
    (actor.role === 'sleeper_agent' ? actor.sleeperAwakened : actorTier !== 'blind');

  // Known Syndicate teammates:
  // - Empty if Host enabled Bussing / Friendly Fire
  // - Empty if actor is in Blind Cell (or unawakened Sleeper)
  // - Excludes any teammate who is in Blind Cell (or unawakened Sleeper) so friendly fire stays possible!
  const knownTeammateIds = new Set<string>();
  if (actorIsKnownSyndicate && !allowBussing) {
    for (const p of living) {
      if (p.id === actor.id || getRoleDef(p.role).faction !== 'syndicate') continue;
      const targetTier = getRoleCoordinationTier(p.role, allRoles, game.settings);
      const targetIsKnownSyndicate =
        p.role === 'sleeper_agent' ? p.sleeperAwakened : targetTier !== 'blind';
      if (targetIsKnownSyndicate) {
        knownTeammateIds.add(p.id);
      }
    }
  }

  // Doctor / Back-Alley Doc / Deluded(Doctor) protection rules
  if (actionType === 'protect') {
    return living.filter((p) => {
      if (actor.role === 'doctor') {
        const selfCap = game.settings.protectionAndCombat.doctorSelfProtectCap;
        if (p.id === actor.id && selfCap !== -1 && actor.selfProtectCount >= selfCap) {
          return false;
        }
        if (
          game.settings.protectionAndCombat.doctorConsecutiveTargetBanned &&
          actor.lastProtectedTargetId === p.id
        ) {
          return false;
        }
        if (p.role === 'magistrate' && p.magistrateRevealed) {
          return false;
        }
      }
      return true;
    });
  }

  // Secondary target for Fixer (cannot equal self or primaryTargetId) or Puppeteer (cannot equal primaryTargetId)
  if (primaryTargetId !== undefined) {
    return living.filter((p) => {
      if (p.id === primaryTargetId) return false;
      if (actionType === 'swap' && p.id === actor.id) return false;
      return true;
    });
  }

  // All other living-target actions: NEVER target self
  return living.filter((p) => {
    if (p.id === actor.id) return false;

    // Syndicate offensive / disruptive actions never target known Syndicate teammates
    if (
      knownTeammateIds.has(p.id) &&
      (actionType === 'mafia_kill' ||
        actionType === 'roleblock' ||
        actionType === 'poison' ||
        actionType === 'frame' ||
        actionType === 'clean' ||
        actionType === 'blackmail' ||
        actionType === 'consigliere_investigate')
    ) {
      return false;
    }

    return true;
  });
}
