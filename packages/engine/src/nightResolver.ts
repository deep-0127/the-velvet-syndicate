import {
  evaluateConsigliereResult,
  evaluateDetectiveResult,
  evaluateSheriffResult,
  evaluateWhisperSenseCount,
} from './investigations';
import { getRoleDef } from './roles';
import type {
  CombatTier,
  GameEvent,
  GameSettings,
  NightAction,
  NightResolutionOutput,
  PlayerState,
} from './types';

interface PendingAttack {
  attackerId: string;
  targetId: string;
  tier: CombatTier;
  cause: string;
  isPhysical: boolean;
  isVigilante?: boolean;
}

function makeEvent(
  round: number,
  idx: number,
  partial: Omit<GameEvent, 'id' | 'round' | 'phase'>
): GameEvent {
  return {
    id: `evt-n${round}-${idx}`,
    round,
    phase: 'night',
    ...partial,
  };
}

/**
 * Strict 6-Stage Night Resolution Priority Stack (Section 4C):
 * 1. Control & Debuffs: Jailer -> Poisoner -> Roleblockers (SK counter-kills blocker)
 * 2. Redirection & Misdirection: Fixer (house swap) / Puppeteer (redirect) -> Framer / Janitor / Bailiff / Blackmailer
 * 3. Defenses & Alerts: Veteran Alert -> Survivor Vest -> Doctor / Back-Alley Doc / Bodyguard
 * 4. Attacks vs. Defense: Vigilante Guilt (T3) -> Jester Haunt (T3) -> Mafia Kill (T1) -> Vigilante (T1) -> SK (T1) -> Arsonist (T2)
 * 5. Intelligence Gathering: Detective, Sheriff, Consigliere, Lookout, Tracker, Sleeper Guess, Whisper-Sense, Coroner, Informant, Amnesiac, Medium
 * 6. Deaths & State Transitions: Apply kills & Janitor cleans -> Executioner->Jester pivot -> Capo Promotion
 */
export function resolveNightPhase(
  playersInput: PlayerState[],
  actionsInput: NightAction[],
  settings: GameSettings,
  round: number,
  lastExecutedPlayerId: string | null
): { players: PlayerState[]; output: NightResolutionOutput } {
  const players: PlayerState[] = playersInput.map((p) => ({
    ...p,
    jailedThisNight: false,
    framedThisNight: false,
    poisonedThisNight: false,
    roleblockedThisNight: false,
  }));

  const byId = new Map<string, PlayerState>(players.map((p) => [p.id, p]));
  const events: GameEvent[] = [];
  let eventCounter = 1;

  const pushEvent = (partial: Omit<GameEvent, 'id' | 'round' | 'phase'>) => {
    events.push(makeEvent(round, eventCounter++, partial));
  };

  // Clone actions so redirection does not mutate caller input
  const actions: NightAction[] = actionsInput.map((a) => ({ ...a }));

  // Helper to get alive player
  const getAlive = (id?: string): PlayerState | undefined => {
    if (!id) return undefined;
    const p = byId.get(id);
    return p && p.alive ? p : undefined;
  };

  // Defense map (starts with passive defense)
  const defenseTier = new Map<string, CombatTier>();
  for (const p of players) {
    defenseTier.set(p.id, getRoleDef(p.role).passiveDefense);
  }
  const raiseDefense = (playerId: string, tier: CombatTier) => {
    const cur = defenseTier.get(playerId) ?? 0;
    if (tier > cur) defenseTier.set(playerId, tier);
  };

  // Track physical visits: targetId -> Set<visitorId>, and actorId -> Set<targetId>
  const visitorsOf = new Map<string, Set<string>>();
  const visitedBy = new Map<string, Set<string>>();
  const recordPhysicalVisit = (actorId: string, targetId: string) => {
    if (actorId === targetId) return;
    if (!visitorsOf.has(targetId)) visitorsOf.set(targetId, new Set());
    visitorsOf.get(targetId)!.add(actorId);
    if (!visitedBy.has(actorId)) visitedBy.set(actorId, new Set());
    visitedBy.get(actorId)!.add(targetId);
  };

  const attacks: PendingAttack[] = [];
  const savedPlayerIds = new Set<string>();
  const cleanedTargetIds = new Set<string>();
  const janitorActors = new Set<string>();

  // ═══════════════════════════════════════════════════════════════════════════
  // STAGE 1: CONTROL & DEBUFFS (Jailer -> Poisoner -> Roleblockers)
  // ═══════════════════════════════════════════════════════════════════════════
  const jailedIds = new Set<string>();
  const blockedIds = new Set<string>();
  const poisonedIds = new Set<string>();

  // 1a. Jailer (Block + Tier 2 Defense)
  for (const a of actions) {
    if (a.type !== 'jail') continue;
    const actor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!actor || !target || actor.role !== 'jailer') continue;
    jailedIds.add(target.id);
    blockedIds.add(target.id);
    target.jailedThisNight = true;
    raiseDefense(target.id, 2);
    pushEvent({
      visibility: 'private',
      recipientIds: [target.id],
      title: 'Detained by the Jailer',
      message: 'You were locked in a holding cell for the night. Your night action was blocked, and you were shielded from attacks.',
      category: 'system',
    });
  }

  // 1b. Poisoner (Silent malfunction — blocked if Jailed)
  for (const a of actions) {
    if (a.type !== 'poison') continue;
    const actor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!actor || !target || actor.role !== 'poisoner') continue;
    if (blockedIds.has(actor.id)) continue;
    recordPhysicalVisit(actor.id, target.id);
    if (!jailedIds.has(target.id)) {
      poisonedIds.add(target.id);
      target.poisonedThisNight = true;
    }
  }

  // 1c. Roleblockers (Escort / Consort) — SK is roleblock-immune and counter-kills blocker
  for (const a of actions) {
    if (a.type !== 'roleblock') continue;
    const actor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!actor || !target) continue;
    if (actor.role !== 'escort' && actor.role !== 'consort') continue;
    if (blockedIds.has(actor.id)) continue;
    recordPhysicalVisit(actor.id, target.id);
    if (jailedIds.has(target.id)) continue;

    if (target.role === 'serial_killer') {
      // SK counter-kills the roleblocker immediately
      attacks.push({
        attackerId: target.id,
        targetId: actor.id,
        tier: 1,
        cause: 'Stabbed by the Serial Killer while attempting to roleblock',
        isPhysical: true,
      });
    } else {
      blockedIds.add(target.id);
      target.roleblockedThisNight = true;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // STAGE 2: REDIRECTION & MISDIRECTION (Fixer / Puppeteer -> Framer / Janitor / Silencer / Blackmailer)
  // ═══════════════════════════════════════════════════════════════════════════
  const swapPairs: Array<[string, string]> = [];
  for (const a of actions) {
    if (a.type !== 'swap') continue;
    const actor = getAlive(a.actorId);
    const t1 = getAlive(a.targetId);
    const t2 = getAlive(a.secondaryTargetId);
    if (!actor || !t1 || !t2 || actor.role !== 'fixer') continue;
    if (blockedIds.has(actor.id) || t1.id === t2.id) continue;
    recordPhysicalVisit(actor.id, t1.id);
    recordPhysicalVisit(actor.id, t2.id);
    if (jailedIds.has(t1.id) || jailedIds.has(t2.id)) continue;
    swapPairs.push([t1.id, t2.id]);
  }

  // Apply Fixer house swaps to all subsequent actions (Stages 2b–5)
  const applySwaps = (targetId?: string): string | undefined => {
    if (!targetId) return targetId;
    let current = targetId;
    for (const [aId, bId] of swapPairs) {
      if (current === aId) current = bId;
      else if (current === bId) current = aId;
    }
    return current;
  };

  for (const a of actions) {
    if (
      a.type === 'jail' ||
      a.type === 'poison' ||
      a.type === 'roleblock' ||
      a.type === 'swap' ||
      a.type === 'alert' ||
      a.type === 'vest' ||
      a.type === 'jester_haunt'
    ) {
      continue;
    }
    if (a.targetId) {
      a.targetId = applySwaps(a.targetId);
    }
  }

  // Puppeteer (Witch): redirects one player's night action onto secondaryTargetId
  for (const a of actions) {
    if (a.type !== 'redirect') continue;
    const actor = getAlive(a.actorId);
    const controlled = getAlive(a.targetId);
    const newTarget = getAlive(a.secondaryTargetId);
    if (!actor || !controlled || !newTarget || actor.role !== 'puppeteer') continue;
    if (blockedIds.has(actor.id) || jailedIds.has(controlled.id)) continue;
    recordPhysicalVisit(actor.id, controlled.id);
    for (const other of actions) {
      if (
        other.actorId === controlled.id &&
        other.type !== 'jail' &&
        other.type !== 'swap' &&
        other.type !== 'alert' &&
        other.type !== 'vest'
      ) {
        other.targetId = newTarget.id;
      }
    }
  }

  // 2b. Framer, Janitor, Bailiff (Silence), Blackmailer
  for (const a of actions) {
    const actor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!actor || !target || blockedIds.has(actor.id)) continue;

    if (a.type === 'frame' && actor.role === 'framer') {
      recordPhysicalVisit(actor.id, target.id);
      if (!jailedIds.has(target.id)) {
        target.framedThisNight = true;
      }
    } else if (a.type === 'clean' && actor.role === 'janitor') {
      recordPhysicalVisit(actor.id, target.id);
      if (!jailedIds.has(target.id)) {
        cleanedTargetIds.add(target.id);
        janitorActors.add(actor.id);
      }
    } else if (
      (a.type === 'silence' && actor.role === 'bailiff') ||
      (a.type === 'blackmail' && actor.role === 'blackmailer')
    ) {
      recordPhysicalVisit(actor.id, target.id);
      if (!jailedIds.has(target.id)) {
        target.silencedUntilRound = round;
        pushEvent({
          visibility: 'private',
          recipientIds: [target.id],
          title: 'Silenced for the Day',
          message:
            a.type === 'blackmail'
              ? 'A sealed blackmail note arrived before dawn. You cannot speak or vote today.'
              : 'The Bailiff issued a gag order. You cannot speak or vote today.',
          category: 'system',
        });
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // STAGE 3: DEFENSES & ALERTS (Veteran -> Survivor Vest -> Doctor / Bodyguard)
  // ═══════════════════════════════════════════════════════════════════════════
  const alertingVeterans = new Set<string>();
  const doctorsOnTarget = new Map<string, string[]>(); // targetId -> doctorIds
  const bodyguardsOnTarget = new Map<string, string[]>(); // targetId -> bodyguardIds

  // 3a. Veteran Alert (Tier 2 Defense + kills all physical visitors)
  for (const a of actions) {
    if (a.type !== 'alert') continue;
    const actor = getAlive(a.actorId);
    if (!actor || actor.role !== 'veteran') continue;
    if (jailedIds.has(actor.id)) continue; // Jail overrides Veteran Alert
    if (actor.alertsRemaining <= 0) continue;
    actor.alertsRemaining -= 1;
    alertingVeterans.add(actor.id);
    raiseDefense(actor.id, 2);
  }

  // 3b. Survivor Vest (Tier 1 Defense)
  for (const a of actions) {
    if (a.type !== 'vest') continue;
    const actor = getAlive(a.actorId);
    if (!actor || actor.role !== 'survivor') continue;
    if (blockedIds.has(actor.id) || actor.vestsRemaining <= 0) continue;
    actor.vestsRemaining -= 1;
    raiseDefense(actor.id, 1);
  }

  // 3c. Doctor / Back-Alley Doc / Deluded(Doctor)
  for (const a of actions) {
    if (a.type !== 'protect') continue;
    const actor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!actor || !target) continue;
    const isRealDoc = actor.role === 'doctor' || actor.role === 'back_alley_doc';
    const isDeludedDoc = actor.role === 'deluded' && actor.perceivedRole === 'doctor';
    if (!isRealDoc && !isDeludedDoc) continue;
    if (blockedIds.has(actor.id)) continue;

    // Enforce Doctor self-protect cap & consecutive target rule
    if (actor.role === 'doctor') {
      const selfCap = settings.protectionAndCombat.doctorSelfProtectCap;
      if (target.id === actor.id && selfCap !== -1 && actor.selfProtectCount >= selfCap) {
        continue;
      }
      if (
        settings.protectionAndCombat.doctorConsecutiveTargetBanned &&
        actor.lastProtectedTargetId === target.id
      ) {
        continue;
      }
      if (target.id === actor.id) {
        actor.selfProtectCount += 1;
      }
      actor.lastProtectedTargetId = target.id;
    }

    recordPhysicalVisit(actor.id, target.id);

    // Deluded Doctor or Poisoned Doctor silently fails!
    if (isDeludedDoc || poisonedIds.has(actor.id)) {
      continue;
    }

    // Cannot protect a revealed Magistrate
    if (target.role === 'magistrate' && target.magistrateRevealed) {
      continue;
    }

    raiseDefense(target.id, 1);
    if (!doctorsOnTarget.has(target.id)) doctorsOnTarget.set(target.id, []);
    doctorsOnTarget.get(target.id)!.push(actor.id);
  }

  // 3d. Bodyguard
  for (const a of actions) {
    if (a.type !== 'bodyguard') continue;
    const actor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!actor || !target || actor.role !== 'bodyguard') continue;
    if (blockedIds.has(actor.id) || actor.id === target.id) continue;
    recordPhysicalVisit(actor.id, target.id);
    if (poisonedIds.has(actor.id)) continue;
    if (!bodyguardsOnTarget.has(target.id)) bodyguardsOnTarget.set(target.id, []);
    bodyguardsOnTarget.get(target.id)!.push(actor.id);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // STAGE 4: ATTACKS VS. DEFENSE
  // ═══════════════════════════════════════════════════════════════════════════

  // 4a. Vigilante Guilt (Tier 3 Unstoppable)
  for (const p of players) {
    if (p.alive && p.vigilanteGuiltPending) {
      p.vigilanteGuiltPending = false;
      attacks.push({
        attackerId: p.id,
        targetId: p.id,
        tier: 3,
        cause: 'Died of Guilt after shooting an innocent Town member',
        isPhysical: false,
      });
    }
  }

  // 4b. Jester Haunt (Tier 3 Unstoppable)
  for (const a of actions) {
    if (a.type !== 'jester_haunt') continue;
    const jester = byId.get(a.actorId);
    const target = getAlive(a.targetId);
    if (!jester || !target || !jester.jesterHauntPending) continue;
    // Must haunt a Guilty voter if guilty voters were recorded
    if (jester.jesterGuiltyVoters.length > 0 && !jester.jesterGuiltyVoters.includes(target.id)) {
      continue;
    }
    jester.jesterHauntPending = false;
    attacks.push({
      attackerId: jester.id,
      targetId: target.id,
      tier: 3,
      cause: 'Haunted from beyond the gallows by the Jester',
      isPhysical: false,
    });
  }

  // 4c. Mafia Factional Kill (Tier 1, strict physical-visitor priority: Mafioso -> Godfather -> Promoted Support)
  const mafiaKillActions = actions.filter((a) => a.type === 'mafia_kill');
  const maxFactionalKills = settings.syndicateProtocol.factionalKillsPerNight;
  let factionalKillsExecuted = 0;

  // Determine canonical physical visitor if Godfather submits while a living Mafioso exists
  const livingMafiosos = players.filter((p) => p.alive && p.role === 'mafioso');

  for (const a of mafiaKillActions) {
    if (factionalKillsExecuted >= maxFactionalKills) break;
    const submittedActor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!submittedActor || !target) continue;
    if (getRoleDef(submittedActor.role).faction !== 'syndicate') continue;

    // Delegate physical visit to living Mafioso if Godfather issued the order
    let physicalKiller = submittedActor;
    if (submittedActor.role === 'godfather' && livingMafiosos.length > 0) {
      physicalKiller = livingMafiosos[0]!;
    }

    if (blockedIds.has(physicalKiller.id)) {
      continue;
    }

    recordPhysicalVisit(physicalKiller.id, target.id);
    factionalKillsExecuted += 1;
    attacks.push({
      attackerId: physicalKiller.id,
      targetId: target.id,
      tier: 1,
      cause: 'Eliminated by the Velvet Syndicate',
      isPhysical: true,
    });
  }

  // 4d. Vigilante Shoot (Tier 1)
  for (const a of actions) {
    if (a.type !== 'vigilante_shoot') continue;
    const actor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!actor || !target || actor.role !== 'vigilante') continue;
    if (blockedIds.has(actor.id) || actor.bulletsRemaining <= 0) continue;
    actor.bulletsRemaining -= 1;
    recordPhysicalVisit(actor.id, target.id);
    attacks.push({
      attackerId: actor.id,
      targetId: target.id,
      tier: 1,
      cause: 'Shot by the Vigilante',
      isPhysical: true,
      isVigilante: true,
    });
  }

  // 4e. Serial Killer Stab (Tier 1)
  for (const a of actions) {
    if (a.type !== 'serial_killer_stab') continue;
    const actor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!actor || !target || actor.role !== 'serial_killer') continue;
    if (jailedIds.has(actor.id)) continue; // Roleblock-immune, only Jail stops SK
    recordPhysicalVisit(actor.id, target.id);
    attacks.push({
      attackerId: actor.id,
      targetId: target.id,
      tier: 1,
      cause: 'Murdered by the Serial Killer',
      isPhysical: true,
    });
  }

  // 4f. Arsonist Douse / Ignite (Tier 2 — pierces Basic Doctor & Godfather)
  for (const a of actions) {
    const actor = getAlive(a.actorId);
    if (!actor || actor.role !== 'arsonist' || blockedIds.has(actor.id)) continue;

    if (a.type === 'arsonist_douse') {
      const target = getAlive(a.targetId);
      if (!target) continue;
      recordPhysicalVisit(actor.id, target.id);
      if (!jailedIds.has(target.id)) {
        target.doused = true;
      }
    } else if (a.type === 'arsonist_ignite') {
      for (const p of players) {
        if (p.alive && p.doused) {
          p.doused = false;
          attacks.push({
            attackerId: actor.id,
            targetId: p.id,
            tier: 2,
            cause: 'Incinerated by the Arsonist',
            isPhysical: false,
          });
        }
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // STAGE 5: INTELLIGENCE GATHERING (also registers physical visits before Veteran check)
  // ═══════════════════════════════════════════════════════════════════════════
  // First register physical visits for investigative roles so Veteran & Lookout see them
  for (const a of actions) {
    const actor = getAlive(a.actorId);
    const target = getAlive(a.targetId);
    if (!actor || !target || blockedIds.has(actor.id)) continue;

    if (
      a.type === 'detective_investigate' ||
      a.type === 'sheriff_investigate' ||
      a.type === 'consigliere_investigate' ||
      a.type === 'lookout_watch' ||
      a.type === 'tracker_follow'
    ) {
      recordPhysicalVisit(actor.id, target.id);
    }
  }

  // Veteran kills ALL physical visitors (Tier 2 Powerful)
  for (const vetId of alertingVeterans) {
    const visitors = visitorsOf.get(vetId);
    if (!visitors) continue;
    for (const visitorId of visitors) {
      attacks.push({
        attackerId: vetId,
        targetId: visitorId,
        tier: 2,
        cause: 'Gunned down while visiting an alerting Veteran',
        isPhysical: false,
      });
    }
  }

  // Resolve intelligence reports
  for (const a of actions) {
    const actor = getAlive(a.actorId);
    if (!actor || blockedIds.has(actor.id)) continue;
    const isImpaired = poisonedIds.has(actor.id) || actor.role === 'deluded';

    if (a.type === 'detective_investigate') {
      const target = getAlive(a.targetId);
      if (!target) continue;
      const result = evaluateDetectiveResult(target, settings, isImpaired);
      pushEvent({
        visibility: 'private',
        recipientIds: [actor.id],
        title: 'Detective Dossier',
        message: `${target.name} investigated as: ${result}.`,
        category: 'info',
      });
    } else if (a.type === 'sheriff_investigate') {
      const target = getAlive(a.targetId);
      if (!target) continue;
      const result = evaluateSheriffResult(target, settings, isImpaired);
      pushEvent({
        visibility: 'private',
        recipientIds: [actor.id],
        title: 'Sheriff Report',
        message: `${target.name} appears: ${result}.`,
        category: 'info',
      });
    } else if (a.type === 'consigliere_investigate') {
      const target = getAlive(a.targetId);
      if (!target || actor.role !== 'consigliere') continue;
      const exactRole = evaluateConsigliereResult(target);
      pushEvent({
        visibility: 'private',
        recipientIds: [actor.id],
        title: 'Consigliere Intel',
        message: `${target.name} is the ${getRoleDef(exactRole).name}.`,
        category: 'info',
      });
    } else if (a.type === 'lookout_watch') {
      const target = getAlive(a.targetId);
      if (!target || actor.role !== 'lookout') continue;
      const visitors = Array.from(visitorsOf.get(target.id) ?? []).filter(
        (id) => id !== actor.id
      );
      const names = visitors.map((id) => byId.get(id)?.name ?? id);
      pushEvent({
        visibility: 'private',
        recipientIds: [actor.id],
        title: 'Lookout Surveillance',
        message:
          names.length > 0
            ? `${target.name} was visited tonight by: ${names.join(', ')}.`
            : `Nobody visited ${target.name} tonight.`,
        category: 'info',
      });
    } else if (a.type === 'tracker_follow') {
      const target = getAlive(a.targetId);
      if (!target) continue;
      if (isImpaired) {
        pushEvent({
          visibility: 'private',
          recipientIds: [actor.id],
          title: 'Tracker Log',
          message: `${target.name} stayed home tonight.`,
          category: 'info',
        });
      } else {
        const targets = Array.from(visitedBy.get(target.id) ?? []);
        const names = targets.map((id) => byId.get(id)?.name ?? id);
        pushEvent({
          visibility: 'private',
          recipientIds: [actor.id],
          title: 'Tracker Log',
          message:
            names.length > 0
              ? `${target.name} left home and visited: ${names.join(', ')}.`
              : `${target.name} stayed home tonight.`,
          category: 'info',
        });
      }
    } else if (a.type === 'whisper_sense' && actor.role === 'whisper_sense') {
      const count = evaluateWhisperSenseCount(players, actor.id, isImpaired);
      pushEvent({
        visibility: 'private',
        recipientIds: [actor.id],
        title: 'Whisper-Sense',
        message: `You sense ${count} evil living neighbor${count === 1 ? '' : 's'} seated immediately beside you.`,
        category: 'info',
      });
    } else if (a.type === 'coroner_autopsy' && actor.role === 'coroner') {
      if (lastExecutedPlayerId) {
        const executed = byId.get(lastExecutedPlayerId);
        if (executed) {
          pushEvent({
            visibility: 'private',
            recipientIds: [actor.id],
            title: 'Coroner Autopsy',
            message: `Post-mortem confirms ${executed.name} was the ${getRoleDef(executed.role).name}.`,
            category: 'info',
          });
        }
      }
    } else if (a.type === 'sleeper_guess' && actor.role === 'sleeper_agent') {
      const target = getAlive(a.targetId);
      if (target && getRoleDef(target.role).faction === 'syndicate' && target.id !== actor.id) {
        if (settings.syndicateProtocol.sleeperCanAwaken) {
          actor.sleeperAwakened = true;
          const livingSyndicateIds = players
            .filter((p) => p.alive && getRoleDef(p.role).faction === 'syndicate')
            .map((p) => p.id);
          pushEvent({
            visibility: 'syndicate',
            recipientIds: livingSyndicateIds,
            title: 'Sleeper Agent Awakened',
            message: `${actor.name} identified ${target.name} and has joined the known Syndicate roster.`,
            category: 'info',
          });
        } else {
          pushEvent({
            visibility: 'private',
            recipientIds: [actor.id],
            title: 'Syndicate Contact Confirmed',
            message: `${target.name} is indeed a fellow Syndicate member (you remain hidden from teammates).`,
            category: 'info',
          });
        }
      } else if (target) {
        pushEvent({
          visibility: 'private',
          recipientIds: [actor.id],
          title: 'Contact Failed',
          message: `${target.name} did not respond to the Syndicate passphrase.`,
          category: 'info',
        });
      }
    } else if (a.type === 'amnesiac_remember' && actor.role === 'amnesiac') {
      const deadTarget = a.targetId ? byId.get(a.targetId) : undefined;
      if (deadTarget && !deadTarget.alive && !deadTarget.cleanedByJanitor) {
        actor.role = deadTarget.role;
        actor.perceivedRole = deadTarget.role;
        pushEvent({
          visibility: 'public',
          title: 'An Heir Awakens',
          message: `The Amnesiac has remembered that they were the ${getRoleDef(deadTarget.role).name}!`,
          category: 'system',
        });
      }
    }
  }

  // Informant automatic Night 1 info (1 guaranteed Syndicate + 1 guaranteed Town; if Poisoned, receives 2 Townies!)
  if (round === 1) {
    const informants = players.filter((p) => p.alive && p.role === 'informant');
    for (const inf of informants) {
      if (blockedIds.has(inf.id)) continue;
      const mafiaPool = players.filter(
        (p) => p.id !== inf.id && getRoleDef(p.role).faction === 'syndicate'
      );
      const townPool = players.filter(
        (p) => p.id !== inf.id && getRoleDef(p.role).faction === 'town'
      );
      const isPoisoned = poisonedIds.has(inf.id);
      if (isPoisoned && townPool.length >= 2) {
        const pair = [townPool[0]!.name, townPool[townPool.length - 1]!.name].sort();
        pushEvent({
          visibility: 'private',
          recipientIds: [inf.id],
          title: 'Informant Matchbook (Night 1)',
          message: `Your source left two names: ${pair[0]} and ${pair[1]}. Exactly one is Syndicate and one is Town.`,
          category: 'info',
        });
      } else if (mafiaPool.length > 0 && townPool.length > 0) {
        const mafiaPick = mafiaPool[(inf.seatIndex + players.length) % mafiaPool.length]!;
        const townPick = townPool[(inf.seatIndex + 1) % townPool.length]!;
        const pair = [mafiaPick.name, townPick.name].sort();
        pushEvent({
          visibility: 'private',
          recipientIds: [inf.id],
          title: 'Informant Matchbook (Night 1)',
          message: `Your source left two names: ${pair[0]} and ${pair[1]}. Exactly one is Syndicate and one is Town.`,
          category: 'info',
        });
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // STAGE 6: DEATHS & STATE TRANSITIONS
  // ═══════════════════════════════════════════════════════════════════════════
  const finalKills = new Map<string, { cause: string; attackTier: CombatTier }>();
  const usedBodyguards = new Set<string>();

  for (const atk of attacks) {
    const target = byId.get(atk.targetId);
    if (!target || !target.alive) continue;

    // Bodyguard interception for physical attacks (Tier 1 or 2)
    if (atk.isPhysical && atk.tier < 3) {
      const bgs = (bodyguardsOnTarget.get(target.id) ?? []).filter(
        (id) => !usedBodyguards.has(id)
      );
      if (bgs.length > 0) {
        const bgId = bgs[0]!;
        usedBodyguards.add(bgId);
        savedPlayerIds.add(target.id);

        // Bodyguard dies in target's place
        finalKills.set(bgId, {
          cause: `Died protecting ${target.name}`,
          attackTier: atk.tier,
        });

        // Bodyguard deals Tier 2 Powerful counter-kill to attacker (pierces Godfather/SK passive defense)
        const attacker = byId.get(atk.attackerId);
        if (attacker && attacker.alive) {
          const attackerDef = defenseTier.get(attacker.id) ?? 0;
          if (2 > attackerDef) {
            finalKills.set(attacker.id, {
              cause: `Counter-killed by a Bodyguard while attacking ${target.name}`,
              attackTier: 2,
            });
          }
        }
        continue;
      }
    }

    const def = defenseTier.get(target.id) ?? 0;
    if (atk.tier > def) {
      const existing = finalKills.get(target.id);
      if (!existing || atk.tier > existing.attackTier) {
        finalKills.set(target.id, { cause: atk.cause, attackTier: atk.tier });
      }
      // Vigilante shoots Town -> dies of Guilt next night
      if (
        atk.isVigilante &&
        settings.protectionAndCombat.vigilanteDieOfGuilt &&
        getRoleDef(target.role).faction === 'town'
      ) {
        const vig = byId.get(atk.attackerId);
        if (vig) vig.vigilanteGuiltPending = true;
      }
    } else {
      savedPlayerIds.add(target.id);
      if (settings.protectionAndCombat.saveFeedback) {
        const docs = doctorsOnTarget.get(target.id) ?? [];
        if (docs.length > 0) {
          pushEvent({
            visibility: 'private',
            recipientIds: [target.id, ...docs],
            title: 'Attack Thwarted',
            message: `A lethal attack on ${target.name} was stopped in the night.`,
            category: 'save',
          });
        }
      }
    }
  }

  // Apply kills & Janitor cleans
  const deaths: NightResolutionOutput['deaths'] = [];
  for (const [victimId, info] of finalKills.entries()) {
    const victim = byId.get(victimId);
    if (!victim || !victim.alive) continue;

    victim.alive = false;
    victim.deathRound = round;
    victim.deathCause = info.cause;

    const isCleaned = cleanedTargetIds.has(victim.id);
    if (isCleaned) {
      victim.cleanedByJanitor = true;
      victim.revealedRole = null;
      pushEvent({
        visibility: 'public',
        title: `${victim.name} Found Dead — Scene Cleaned`,
        message: `${victim.name} was eliminated overnight, but the Janitor scrubbed every trace of their identity.`,
        category: 'clean',
      });
      pushEvent({
        visibility: 'syndicate',
        recipientIds: Array.from(janitorActors),
        title: 'Cleaned Dossier Recovered',
        message: `Janitor confirmed ${victim.name} was the ${getRoleDef(victim.role).name}.`,
        category: 'info',
      });
    } else {
      victim.revealedRole = settings.dayVotingAndWin.revealRoleOnDeath ? victim.role : null;
      pushEvent({
        visibility: 'public',
        title: `${victim.name} Eliminated`,
        message: settings.dayVotingAndWin.revealRoleOnDeath
          ? `${victim.name} (${getRoleDef(victim.role).name}) was found dead at dawn. Cause: ${info.cause}.`
          : `${victim.name} was found dead at dawn. Cause: ${info.cause}.`,
        category: 'death',
      });
    }

    deaths.push({
      playerId: victim.id,
      cause: info.cause,
      cleaned: isCleaned,
      attackTier: info.attackTier,
    });
  }

  // Executioner-to-Jester pivot if Executioner's target died at night
  for (const p of players) {
    if (p.alive && p.role === 'executioner' && p.executionerTargetId) {
      if (finalKills.has(p.executionerTargetId)) {
        p.role = 'jester';
        p.perceivedRole = 'jester';
        p.executionerTargetId = null;
        pushEvent({
          visibility: 'private',
          recipientIds: [p.id],
          title: 'Target Lost — Converted to Jester',
          message: 'Your Executioner target died during the night. You are now a Jester — get yourself executed during the Day to win!',
          category: 'system',
        });
      }
    }
  }

  // Capo Promotion: If all killing Syndicate members are dead, promote a surviving support Syndicate member to Mafioso
  let promotedPlayerId: string | null = null;
  if (settings.syndicateProtocol.capoPromotion) {
    const livingSyndicate = players.filter(
      (p) => p.alive && getRoleDef(p.role).faction === 'syndicate'
    );
    const hasKillingSyndicate = livingSyndicate.some((p) => getRoleDef(p.role).isKillingRole);

    if (livingSyndicate.length > 0 && !hasKillingSyndicate) {
      // Prefer non-Sleeper support first, then Sleeper if only one left
      const candidate =
        livingSyndicate.find((p) => p.role !== 'sleeper_agent') ?? livingSyndicate[0]!;
      candidate.role = 'mafioso';
      candidate.perceivedRole = 'mafioso';
      promotedPlayerId = candidate.id;
      pushEvent({
        visibility: 'syndicate',
        recipientIds: livingSyndicate.map((p) => p.id),
        title: 'Capo Promotion',
        message: `All Syndicate killers have fallen. ${candidate.name} has been promoted to Mafioso.`,
        category: 'promotion',
      });
    }
  }

  return {
    players,
    output: {
      deaths,
      events,
      savedPlayerIds: Array.from(savedPlayerIds),
      promotedPlayerId,
    },
  };
}
