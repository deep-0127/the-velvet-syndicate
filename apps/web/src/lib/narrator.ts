'use client';

import { getRoleCoordinationTier, getRoleDef, type GameState, type RoleId } from '@velvet/engine';

export function buildNightNarratorScript(game: GameState): string[] {
  const living = game.players.filter((p) => p.alive);
  const livingRoles = new Set(living.map((p) => p.role));
  const allRoles = game.players.map((p) => p.role);

  const isSharedSyndicate = (role: RoleId): boolean => {
    const player = living.find((p) => p.role === role);
    if (!player) return false;
    if (getRoleDef(role).faction !== 'syndicate') return false;
    if (role === 'sleeper_agent' && !player.sleeperAwakened) return false;
    return getRoleCoordinationTier(role, allRoles, game.settings) === 'full_syndicate';
  };

  const sharedSyndicateRoles = Array.from(
    new Set(living.filter((p) => isSharedSyndicate(p.role)).map((p) => p.role))
  );
  const sharedSyndicateNames = sharedSyndicateRoles.map((r) => getRoleDef(r).name);
  const hasSharedHuddle = sharedSyndicateRoles.length >= 2;

  const acquaintedSyndicateNames = Array.from(
    new Set(
      living
        .filter(
          (p) =>
            getRoleDef(p.role).faction === 'syndicate' &&
            (p.role !== 'sleeper_agent' || p.sleeperAwakened) &&
            getRoleCoordinationTier(p.role, allRoles, game.settings) === 'acquainted'
        )
        .map((p) => getRoleDef(p.role).name)
    )
  );

  // Helper: true only if this Syndicate role is alive AND NOT part of the shared huddle
  const wakesAloneSyndicate = (role: RoleId): boolean =>
    livingRoles.has(role) && !(hasSharedHuddle && isSharedSyndicate(role));

  const lines: string[] = [
    `Night ${game.round} descends over The Velvet Syndicate. Everyone, close your eyes.`,
  ];

  // Night 1 recognition for Acquainted members (excludes Blind Cell / unawakened Sleeper!)
  if (game.round === 1 && acquaintedSyndicateNames.length > 0) {
    const knownGroup = [...sharedSyndicateNames, ...acquaintedSyndicateNames];
    lines.push(
      `Known Syndicate allies (${knownGroup.join(', ')}), open your eyes briefly to recognize each other in silence, do not signal targets, then close your eyes.`
    );
  }

  // Stage 1: Control & Debuffs (Town + any solo/non-shared Syndicate roles)
  if (livingRoles.has('jailer')) {
    lines.push('Jailer, wake alone and point to the guest you are detaining in the holding cell.');
  }
  if (wakesAloneSyndicate('poisoner')) {
    lines.push('Poisoner, wake alone and point to the guest whose glass you are slipping a drop into.');
  }
  if (livingRoles.has('escort')) {
    lines.push('Escort, wake alone and point to the guest you will occupy tonight.');
  }
  if (wakesAloneSyndicate('consort')) {
    lines.push('Consort, wake alone and point to the guest you will distract tonight.');
  }

  // Stage 2: Redirection & Misdirection (Town/Neutral + any non-shared Syndicate roles)
  if (livingRoles.has('fixer')) {
    lines.push('Fixer, wake alone and point to two other guests whose rooms you are swapping tonight.');
  }
  if (livingRoles.has('puppeteer')) {
    lines.push('Puppeteer, wake alone and point to the guest you are controlling, then their new target.');
  }
  if (wakesAloneSyndicate('framer')) {
    lines.push('Framer, wake alone and point to the guest you are framing tonight.');
  }
  if (wakesAloneSyndicate('janitor')) {
    lines.push('Janitor, wake alone and point to the guest whose crime scene you will scrub if they fall tonight.');
  }
  if (livingRoles.has('bailiff')) {
    lines.push('Bailiff, wake alone and point to the guest who will be silenced tomorrow.');
  }
  if (wakesAloneSyndicate('blackmailer')) {
    lines.push('Blackmailer, wake alone and point to the guest you are blackmailing into silence tomorrow.');
  }

  // Stage 3: Defenses & Alerts
  if (livingRoles.has('veteran')) {
    lines.push('Veteran, wake alone and nod if you are going on Alert tonight.');
  }
  if (livingRoles.has('survivor')) {
    lines.push('Survivor, wake alone and nod if you are wearing a vest tonight.');
  }
  if (livingRoles.has('doctor')) {
    lines.push('Doctor, wake alone and point to the guest you are protecting tonight.');
  }
  if (wakesAloneSyndicate('back_alley_doc')) {
    lines.push('Back-Alley Doc, wake alone and point to the guest you are shielding tonight.');
  }
  if (livingRoles.has('bodyguard')) {
    lines.push('Bodyguard, wake alone and point to the guest you are guarding tonight.');
  }

  // Stage 4: Syndicate Huddle (Shared Channel wakes ALL shared roles together!) OR Solo Killers
  if (hasSharedHuddle) {
    const sharedSpecialists = sharedSyndicateRoles
      .filter((r) => r !== 'godfather' && r !== 'mafioso')
      .map((r) => getRoleDef(r).name);
    const specialistCue =
      sharedSpecialists.length > 0
        ? ` Then have each specialist (${sharedSpecialists.join(', ')}) point to their coordinated target before closing your eyes.`
        : ' Then close your eyes.';
    lines.push(
      `Shared-channel Syndicate (${sharedSyndicateNames.join(', ')}), wake together in silence and agree on tonight’s elimination target.${specialistCue}`
    );
  } else if (livingRoles.has('godfather') || livingRoles.has('mafioso')) {
    const killerRole: RoleId = livingRoles.has('mafioso') ? 'mafioso' : 'godfather';
    const killerTier = getRoleCoordinationTier(killerRole, allRoles, game.settings);
    if (killerTier === 'acquainted') {
      lines.push(
        `${getRoleDef(killerRole).name}, wake alone, without your teammates, and point to tonight’s Syndicate target.`
      );
    } else {
      if (livingRoles.has('mafioso')) {
        lines.push('Mafioso, wake alone in the dark and point to your target.');
      }
      if (livingRoles.has('godfather') && !livingRoles.has('mafioso')) {
        lines.push('Godfather, wake alone in the dark and point to your target.');
      }
    }
  }

  if (livingRoles.has('vigilante')) {
    lines.push('Vigilante, wake alone if you intend to fire a bullet tonight.');
  }
  if (livingRoles.has('serial_killer')) {
    lines.push('Serial Killer, wake alone and point to your victim.');
  }
  if (livingRoles.has('arsonist')) {
    lines.push('Arsonist, wake alone and either point to douse a guest or gesture to ignite all doused.');
  }

  // Stage 5: Intelligence Gathering
  const infoWakeList: Array<[RoleId, string]> = [
    ['detective', 'Detective, wake alone and point to a guest to check their Syndicate alignment.'],
    ['sheriff', 'Sheriff, wake alone and point to a guest to check if they are Suspicious.'],
    ['lookout', 'Lookout, wake alone and point to a guest’s house to watch tonight.'],
    ['tracker', 'Tracker, wake alone and point to a guest to follow tonight.'],
    ['whisper_sense', 'Whisper-Sense, wake alone to receive the count of evil living neighbors beside you.'],
    ['coroner', 'Coroner, wake alone to receive the autopsy of yesterday’s executed guest.'],
  ];

  for (const [role, prompt] of infoWakeList) {
    if (livingRoles.has(role)) {
      lines.push(prompt);
    }
  }

  if (wakesAloneSyndicate('consigliere')) {
    lines.push('Consigliere, wake alone and point to a guest to learn their exact role.');
  }

  if (livingRoles.has('sleeper_agent') && wakesAloneSyndicate('sleeper_agent')) {
    lines.push('Sleeper Agent, wake alone and point to one guest to test if they are Syndicate.');
  }

  if (game.round === 1 && livingRoles.has('informant')) {
    lines.push('Informant, wake alone to receive your Night 1 matchbook with two names.');
  }

  lines.push('Everyone, close your eyes. Dawn is breaking over the lounge.');
  return lines;
}

export function speakNoirLine(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 0.88;
  utter.pitch = 0.85;
  window.speechSynthesis.speak(utter);
}

export function describeRoleHeader(roleId: string): string {
  const def = getRoleDef(roleId as never);
  return `${def.name}: ${def.tagline}`;
}
