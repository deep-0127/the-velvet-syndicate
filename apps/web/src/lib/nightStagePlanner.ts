import {
  getRoleDef,
  getValidNightTargets,
  type GameState,
  type NightAction,
  type NightActionType,
  type PlayerState,
} from '@velvet/engine';
import type { NightDraftEntry } from './liveNightPreview';

export type NightInputKind =
  | 'toggle' // Veteran Alert, Survivor Vest
  | 'auto' // Whisper-Sense, Coroner Autopsy
  | 'single_target' // Most roles
  | 'dual_target' // Fixer (swap A & B), Puppeteer (control A -> target B)
  | 'arsonist_mode'; // Arsonist: Douse a target OR Ignite all doused

export interface NightRoleSlot {
  slotKey: string;
  stageNumber: 1 | 2 | 3 | 4 | 5;
  stageTitle: string;
  actor: PlayerState;
  actionType: NightActionType;
  inputKind: NightInputKind;
  promptLabel: string;
  helperNote?: string;
  primaryTargets: PlayerState[];
  isInvestigator: boolean;
}

const STAGE_TITLES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Stage 01 · Control & Debuffs',
  2: 'Stage 02 · Redirection & Misdirection',
  3: 'Stage 03 · Defenses & Alerts',
  4: 'Stage 04 · Lethal Contracts & Attacks',
  5: 'Stage 05 · Intelligence & Surveillance',
};

/**
 * Maps a player's effective night role (using perceivedRole for Deluded so the Host
 * can record what the Deluded player points at and see their inverted hand signal)
 * to their canonical NightActionType and input mode.
 */
export function resolveActorNightSpec(
  game: GameState,
  player: PlayerState
): {
  stageNumber: 1 | 2 | 3 | 4 | 5;
  actionType: NightActionType;
  inputKind: NightInputKind;
  promptLabel: string;
  helperNote?: string;
  isInvestigator: boolean;
} | null {
  // Dead players only act if they are a Jester with a pending haunt
  if (!player.alive) {
    if (player.jesterHauntPending) {
      return {
        stageNumber: 4,
        actionType: 'jester_haunt',
        inputKind: 'single_target',
        promptLabel: 'Select Guilty voter to haunt from beyond the gallows',
        helperNote: 'Tier III Unstoppable attack against one Guilty voter.',
        isInvestigator: false,
      };
    }
    return null;
  }

  // Deluded acts as their perceived mask (Detective, Doctor, or Tracker)
  const effectiveRole = player.role === 'deluded' ? player.perceivedRole : player.role;
  const isDeludedMask = player.role === 'deluded';

  // Syndicate factional kill delegation: if both Godfather and Mafioso live, Mafioso carries out the physical kill,
  // unless Godfather also wants to issue an order. To avoid duplicate factional kill slots when factionalKillsPerNight === 1,
  // we show the canonical Syndicate killer (Mafioso if alive, else Godfather).
  if (effectiveRole === 'godfather') {
    const hasLivingMafioso = game.players.some(
      (p) => p.alive && p.id !== player.id && p.role === 'mafioso'
    );
    if (hasLivingMafioso && game.settings.syndicateProtocol.factionalKillsPerNight <= 1) {
      return null;
    }
    return {
      stageNumber: 4,
      actionType: 'mafia_kill',
      inputKind: 'single_target',
      promptLabel: 'Syndicate elimination contract',
      helperNote: 'Godfather orders the midnight hit.',
      isInvestigator: false,
    };
  }

  switch (effectiveRole) {
    // Stage 1: Control & Debuffs
    case 'jailer':
      return {
        stageNumber: 1,
        actionType: 'jail',
        inputKind: 'single_target',
        promptLabel: 'Detain guest in holding cell',
        helperNote: 'Roleblocks target and grants Tier II Powerful defense.',
        isInvestigator: false,
      };
    case 'poisoner':
      return {
        stageNumber: 1,
        actionType: 'poison',
        inputKind: 'single_target',
        promptLabel: 'Slip poison into guest’s glass',
        helperNote: 'Target’s heal fails or investigation returns inverted read.',
        isInvestigator: false,
      };
    case 'escort':
    case 'consort':
      return {
        stageNumber: 1,
        actionType: 'roleblock',
        inputKind: 'single_target',
        promptLabel: 'Occupy and roleblock guest',
        helperNote: 'Prevents target from performing their night action.',
        isInvestigator: false,
      };

    // Stage 2: Redirection & Misdirection
    case 'fixer':
      return {
        stageNumber: 2,
        actionType: 'swap',
        inputKind: 'dual_target',
        promptLabel: 'Swap two guests’ rooms tonight',
        helperNote: 'All subsequent visitors to Guest A visit Guest B instead, and vice versa.',
        isInvestigator: false,
      };
    case 'puppeteer':
      return {
        stageNumber: 2,
        actionType: 'redirect',
        inputKind: 'dual_target',
        promptLabel: 'Control guest (A) and redirect onto new target (B)',
        helperNote: 'Controlled guest’s single-target action is forced onto Target B.',
        isInvestigator: false,
      };
    case 'framer':
      return {
        stageNumber: 2,
        actionType: 'frame',
        inputKind: 'single_target',
        promptLabel: 'Plant syndicate evidence on guest',
        helperNote: 'Target registers as Mafia / Suspicious to Detective and Sheriff tonight.',
        isInvestigator: false,
      };
    case 'janitor':
      return {
        stageNumber: 2,
        actionType: 'clean',
        inputKind: 'single_target',
        promptLabel: 'Scrub crime scene if target dies tonight',
        helperNote: 'Hides victim’s role from the table and reveals it privately to Janitor.',
        isInvestigator: false,
      };
    case 'bailiff':
      return {
        stageNumber: 2,
        actionType: 'silence',
        inputKind: 'single_target',
        promptLabel: 'Issue gag order for tomorrow’s tribunal',
        helperNote: 'Target cannot speak or cast a ballot during the next Day phase.',
        isInvestigator: false,
      };
    case 'blackmailer':
      return {
        stageNumber: 2,
        actionType: 'blackmail',
        inputKind: 'single_target',
        promptLabel: 'Deliver blackmail envelope to guest',
        helperNote: 'Target is silenced and stripped of voting weight tomorrow.',
        isInvestigator: false,
      };

    // Stage 3: Defenses & Alerts
    case 'veteran':
      if (player.alertsRemaining <= 0) return null;
      return {
        stageNumber: 3,
        actionType: 'alert',
        inputKind: 'toggle',
        promptLabel: `Go on High Alert tonight (${player.alertsRemaining} remaining)`,
        helperNote: 'Grants Tier II defense and deals Tier II counter-kill to all visitors.',
        isInvestigator: false,
      };
    case 'survivor':
      if (player.vestsRemaining <= 0) return null;
      return {
        stageNumber: 3,
        actionType: 'vest',
        inputKind: 'toggle',
        promptLabel: `Wear bulletproof vest tonight (${player.vestsRemaining} remaining)`,
        helperNote: 'Grants Tier I Basic defense against midnight attacks.',
        isInvestigator: false,
      };
    case 'doctor':
    case 'back_alley_doc':
      return {
        stageNumber: 3,
        actionType: 'protect',
        inputKind: 'single_target',
        promptLabel: 'Protect guest from midnight attacks',
        helperNote: isDeludedMask
          ? 'Host Note: Deluded mask (Perceived Doctor — heal will silently fail).'
          : 'Grants Tier I Basic defense tonight.',
        isInvestigator: false,
      };
    case 'bodyguard':
      return {
        stageNumber: 3,
        actionType: 'bodyguard',
        inputKind: 'single_target',
        promptLabel: 'Stand guard outside guest’s door',
        helperNote: 'Intercepts the first physical attack and counter-kills the attacker (Tier II).',
        isInvestigator: false,
      };

    // Stage 4: Lethal Contracts & Attacks
    case 'mafioso':
      return {
        stageNumber: 4,
        actionType: 'mafia_kill',
        inputKind: 'single_target',
        promptLabel: 'Execute Syndicate elimination contract',
        helperNote: 'Tier I physical attack carried out on behalf of the Syndicate.',
        isInvestigator: false,
      };
    case 'vigilante':
      if (player.bulletsRemaining <= 0 || player.vigilanteGuiltPending) return null;
      return {
        stageNumber: 4,
        actionType: 'vigilante_shoot',
        inputKind: 'single_target',
        promptLabel: `Fire midnight revolver (${player.bulletsRemaining} bullet${player.bulletsRemaining === 1 ? '' : 's'} left)`,
        helperNote: 'Optional shot. Shooting a loyal Town guest triggers Vigilante Guilt.',
        isInvestigator: false,
      };
    case 'serial_killer':
      return {
        stageNumber: 4,
        actionType: 'serial_killer_stab',
        inputKind: 'single_target',
        promptLabel: 'Select midnight victim',
        helperNote: 'Roleblock-immune Tier I attack (counter-kills any roleblocker).',
        isInvestigator: false,
      };
    case 'arsonist':
      return {
        stageNumber: 4,
        actionType: 'arsonist_douse',
        inputKind: 'arsonist_mode',
        promptLabel: 'Douse a guest in gasoline OR ignite all doused targets',
        helperNote: 'Ignition deals Tier II Powerful attacks to every doused guest.',
        isInvestigator: false,
      };

    // Stage 5: Intelligence & Surveillance
    case 'detective':
      return {
        stageNumber: 5,
        actionType: 'detective_investigate',
        inputKind: 'single_target',
        promptLabel: 'Inspect guest for Syndicate affiliation',
        helperNote: isDeludedMask
          ? 'Host Note: Deluded mask (Perceived Detective — signal is automatically inverted).'
          : 'Returns Mafia (Thumbs Down) or Innocent (Thumbs Up).',
        isInvestigator: true,
      };
    case 'sheriff':
      return {
        stageNumber: 5,
        actionType: 'sheriff_investigate',
        inputKind: 'single_target',
        promptLabel: 'Interrogate guest for lethal threat',
        helperNote: 'Finds Mafia, Serial Killer, and Arsonist (Godfather obeys House Rules).',
        isInvestigator: true,
      };
    case 'consigliere':
      return {
        stageNumber: 5,
        actionType: 'consigliere_investigate',
        inputKind: 'single_target',
        promptLabel: 'Uncover guest’s exact secret dossier',
        helperNote: 'Reveals target’s true Role ID regardless of framing.',
        isInvestigator: true,
      };
    case 'lookout':
      return {
        stageNumber: 5,
        actionType: 'lookout_watch',
        inputKind: 'single_target',
        promptLabel: 'Watch guest’s residence for physical visitors',
        helperNote: 'Logs every physical visitor to the target at dawn.',
        isInvestigator: false,
      };
    case 'tracker':
      return {
        stageNumber: 5,
        actionType: 'tracker_follow',
        inputKind: 'single_target',
        promptLabel: 'Follow guest through the streets',
        helperNote: isDeludedMask
          ? 'Host Note: Deluded mask (Perceived Tracker — always reports target stayed home).'
          : 'Logs whom the target physically visited tonight.',
        isInvestigator: false,
      };
    case 'whisper_sense':
      return {
        stageNumber: 5,
        actionType: 'whisper_sense',
        inputKind: 'auto',
        promptLabel: 'Read evil living neighbors seated immediately left & right',
        helperNote: 'Passive seating-ring sensor (0, 1, or 2 fingers).',
        isInvestigator: true,
      };
    case 'coroner':
      return {
        stageNumber: 5,
        actionType: 'coroner_autopsy',
        inputKind: 'auto',
        promptLabel: 'Autopsy yesterday’s executed guest',
        helperNote: 'Confirms exact role of the most recent Day tribunal execution.',
        isInvestigator: true,
      };
    case 'sleeper_agent':
      if (player.sleeperAwakened) return null;
      return {
        stageNumber: 5,
        actionType: 'sleeper_guess',
        inputKind: 'single_target',
        promptLabel: 'Test passphrase on one guest to locate Syndicate allies',
        helperNote: 'Correct Syndicate guess awakens Sleeper Agent into the known roster.',
        isInvestigator: true,
      };
    case 'amnesiac': {
      const uncleanedDead = game.players.filter((p) => !p.alive && !p.cleanedByJanitor);
      if (uncleanedDead.length === 0) return null;
      return {
        stageNumber: 5,
        actionType: 'amnesiac_remember',
        inputKind: 'single_target',
        promptLabel: 'Adopt the identity of a fallen, uncleaned guest',
        helperNote: 'Publicly announces the remembered role at dawn.',
        isInvestigator: false,
      };
    }

    default:
      return null;
  }
}

/**
 * Builds the ordered list of active Night slots grouped by Stages 1..5.
 */
export function buildNightRoleSlots(game: GameState): NightRoleSlot[] {
  const slots: NightRoleSlot[] = [];

  for (const player of game.players) {
    const spec = resolveActorNightSpec(game, player);
    if (!spec) continue;

    const primaryTargets = getValidNightTargets(game, player, spec.actionType);
    slots.push({
      slotKey: `${player.id}-${spec.actionType}`,
      stageNumber: spec.stageNumber,
      stageTitle: STAGE_TITLES[spec.stageNumber],
      actor: player,
      actionType: spec.actionType,
      inputKind: spec.inputKind,
      promptLabel: spec.promptLabel,
      helperNote: spec.helperNote,
      primaryTargets,
      isInvestigator: spec.isInvestigator,
    });
  }

  return slots.sort((a, b) => {
    if (a.stageNumber !== b.stageNumber) return a.stageNumber - b.stageNumber;
    const prioA = getRoleDef(a.actor.role).nightPriority;
    const prioB = getRoleDef(b.actor.role).nightPriority;
    if (prioA !== prioB) return prioA - prioB;
    return a.actor.seatIndex - b.actor.seatIndex;
  });
}

/**
 * Initializes default draft entries for a Night phase, pre-filling any saved actions
 * (for example after `Rewind Night`) and auto-activating passive sensors (`whisper_sense`, `coroner_autopsy`).
 */
export function createInitialNightDrafts(
  game: GameState,
  slots: NightRoleSlot[]
): Record<string, NightDraftEntry> {
  const drafts: Record<string, NightDraftEntry> = {};

  // Pre-populate from game.lastNightActions if rewound
  for (const prev of game.lastNightActions) {
    drafts[prev.actorId] = {
      type: prev.type,
      targetId: prev.targetId ?? (prev.type === 'alert' || prev.type === 'vest' || prev.type === 'arsonist_ignite' ? 'ACTIVE' : ''),
      secondaryTargetId: prev.secondaryTargetId,
    };
  }

  // Ensure auto-trigger investigator slots are active by default
  for (const slot of slots) {
    if (slot.inputKind === 'auto' && !drafts[slot.actor.id]) {
      drafts[slot.actor.id] = {
        type: slot.actionType,
        targetId: 'AUTO',
      };
    }
  }

  return drafts;
}

/**
 * Converts Host UI draft map into validated `@velvet/engine` NightAction[].
 */
export function buildNightActionsFromDrafts(
  slots: NightRoleSlot[],
  drafts: Record<string, NightDraftEntry>
): NightAction[] {
  const actions: NightAction[] = [];

  for (const slot of slots) {
    const draft = drafts[slot.actor.id];
    if (!draft) continue;

    if (slot.inputKind === 'auto') {
      actions.push({
        actorId: slot.actor.id,
        type: slot.actionType,
      });
      continue;
    }

    if (slot.inputKind === 'toggle') {
      if (draft.targetId === 'ACTIVE') {
        actions.push({
          actorId: slot.actor.id,
          type: slot.actionType,
        });
      }
      continue;
    }

    if (slot.inputKind === 'arsonist_mode') {
      if (draft.type === 'arsonist_ignite' && draft.targetId === 'IGNITE') {
        actions.push({
          actorId: slot.actor.id,
          type: 'arsonist_ignite',
        });
      } else if (draft.targetId && draft.targetId !== 'IGNITE') {
        actions.push({
          actorId: slot.actor.id,
          type: 'arsonist_douse',
          targetId: draft.targetId,
        });
      }
      continue;
    }

    if (slot.inputKind === 'dual_target') {
      if (draft.targetId && draft.secondaryTargetId && draft.targetId !== draft.secondaryTargetId) {
        actions.push({
          actorId: slot.actor.id,
          type: slot.actionType,
          targetId: draft.targetId,
          secondaryTargetId: draft.secondaryTargetId,
        });
      }
      continue;
    }

    // single_target
    if (draft.targetId) {
      actions.push({
        actorId: slot.actor.id,
        type: slot.actionType,
        targetId: draft.targetId,
      });
    }
  }

  return actions;
}
