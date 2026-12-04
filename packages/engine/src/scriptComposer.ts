import { evaluateCoordinationConstraints } from './coordinationMatrix';
import { mulberry32 } from './gameState';
import { getRoleDef } from './roles';
import type { ComposedScript, GameSettings, RoleId, ScriptVibe } from './types';

export interface VibePools {
  id: ScriptVibe;
  label: string;
  bestFor: string;
  shortDescription: string;
  description: string;
  signatureRoles: RoleId[];
  townInfo: RoleId[];
  townProtect: RoleId[];
  townPower: RoleId[];
  syndicateSupport: RoleId[];
  neutrals: RoleId[];
  neutralTargetRatio: number;
  neutralRatioPct: number;
}

export const SCRIPT_VIBE_ORDER: readonly ScriptVibe[] = [
  'classic_noir',
  'smoke_and_mirrors',
  'velvet_tribunal',
  'bloodbath',
  'chaos_and_wildcards',
] as const;

export const VIBE_POOLS: Record<ScriptVibe, VibePools> = {
  classic_noir: {
    id: 'classic_noir',
    label: 'Classic Noir',
    bestFor: 'First-time tables',
    shortDescription:
      'Clean social deduction with reliable Town clues, solid protection, and minimal fake-clue traps. Ideal for first-time tables.',
    description:
      'Classic Noir is the cleanest way to play: Town gets reliable clues and protection, while the Syndicate relies on bluffing and voting strategy. There are very few fake-clue traps, making it ideal for first-time players and classic social deduction.',
    signatureRoles: [
      'detective',
      'sheriff',
      'doctor',
      'bodyguard',
      'vigilante',
      'consort',
      'framer',
      'consigliere',
      'jester',
      'survivor',
    ],
    townInfo: ['detective', 'sheriff', 'lookout', 'tracker'],
    townProtect: ['doctor', 'bodyguard', 'escort'],
    townPower: ['vigilante', 'magistrate', 'jailer'],
    syndicateSupport: ['consort', 'framer', 'consigliere'],
    neutrals: ['jester', 'survivor'],
    neutralTargetRatio: 0.09,
    neutralRatioPct: 9,
  },
  smoke_and_mirrors: {
    id: 'smoke_and_mirrors',
    label: 'Smoke & Mirrors',
    bestFor: 'Paranoid cross-checking',
    shortDescription:
      'High-suspicion misinformation where clues can be flipped, poisoned, or disguised, forcing players to cross-check stories.',
    description:
      'Smoke & Mirrors is a high-suspicion mystery style: Town receives plenty of clues, but hidden roles can secretly flip or disguise those results. Players cannot blindly trust a single check and have to compare stories and spot contradictions.',
    signatureRoles: [
      'informant',
      'whisper_sense',
      'coroner',
      'deluded',
      'miller',
      'poisoner',
      'janitor',
      'sleeper_agent',
      'executioner',
    ],
    townInfo: ['detective', 'informant', 'whisper_sense', 'tracker', 'coroner'],
    townProtect: ['doctor', 'escort', 'bailiff'],
    townPower: ['deluded', 'miller', 'lookout', 'medium'],
    syndicateSupport: ['poisoner', 'framer', 'janitor', 'sleeper_agent', 'consigliere'],
    neutrals: ['jester', 'executioner'],
    neutralTargetRatio: 0.11,
    neutralRatioPct: 11,
  },
  velvet_tribunal: {
    id: 'velvet_tribunal',
    label: 'Velvet Tribunal',
    bestFor: 'Daytime debate & trials',
    shortDescription:
      'Daytime courtroom drama built on public trials, double votes, silenced witnesses, and post-mortem testimony where speeches decide the night.',
    description:
      'Velvet Tribunal turns the spotlight onto daytime courtroom drama: double-voting Magistrates, public Prosecutors, Bailiffs, Mediums, and Coroners cross-examine alibis while Blackmailers and Consiglieres work to sway the verdict.',
    signatureRoles: [
      'magistrate',
      'prosecutor',
      'bailiff',
      'medium',
      'coroner',
      'lookout',
      'blackmailer',
      'consigliere',
      'executioner',
      'jester',
    ],
    townInfo: ['coroner', 'medium', 'lookout', 'detective'],
    townProtect: ['doctor', 'bailiff', 'escort'],
    townPower: ['magistrate', 'prosecutor', 'bodyguard'],
    syndicateSupport: ['blackmailer', 'consigliere', 'consort', 'framer'],
    neutrals: ['executioner', 'jester', 'survivor'],
    neutralTargetRatio: 0.12,
    neutralRatioPct: 12,
  },
  bloodbath: {
    id: 'bloodbath',
    label: 'Bloodbath',
    bestFor: 'Fast high-lethality rounds',
    shortDescription:
      'Fast, high-lethality rounds with multiple nightly killers, including Town sharpshooters and independent predators, shrinking the table quickly.',
    description:
      'Bloodbath turns up the pace and danger: multiple guests can eliminate players at night, including Town sharpshooters and independent lone killers, so the table shrinks quickly and every night save or vote matters immediately.',
    signatureRoles: [
      'sheriff',
      'jailer',
      'vigilante',
      'veteran',
      'blackmailer',
      'back_alley_doc',
      'serial_killer',
      'arsonist',
    ],
    townInfo: ['sheriff', 'lookout', 'tracker', 'coroner'],
    townProtect: ['doctor', 'bodyguard', 'jailer'],
    townPower: ['vigilante', 'veteran', 'magistrate'],
    syndicateSupport: ['consort', 'blackmailer', 'back_alley_doc', 'janitor'],
    neutrals: ['serial_killer', 'arsonist', 'survivor'],
    neutralTargetRatio: 0.14,
    neutralRatioPct: 14,
  },
  chaos_and_wildcards: {
    id: 'chaos_and_wildcards',
    label: 'Chaos & Wildcards',
    bestFor: 'Twist-heavy wildcards',
    shortDescription:
      'Twist-heavy games with secret third-party win conditions, room swaps, and bold daytime callouts that can flip the table in one round.',
    description:
      'Chaos & Wildcards is built for unforgettable plot twists: third-party guests chase their own secret goals, targets can be secretly swapped at night, and bold daytime callouts can flip the entire table in one round.',
    signatureRoles: [
      'fixer',
      'prosecutor',
      'martyr',
      'poisoner',
      'sleeper_agent',
      'jester',
      'executioner',
      'amnesiac',
      'puppeteer',
      'arsonist',
    ],
    townInfo: ['informant', 'whisper_sense', 'detective', 'medium'],
    townProtect: ['fixer', 'doctor', 'bodyguard'],
    townPower: ['prosecutor', 'martyr', 'veteran', 'vigilante', 'magistrate'],
    syndicateSupport: ['poisoner', 'blackmailer', 'sleeper_agent', 'janitor'],
    neutrals: ['jester', 'executioner', 'amnesiac', 'puppeteer', 'arsonist'],
    neutralTargetRatio: 0.18,
    neutralRatioPct: 18,
  },
};

export const SCRIPT_VIBE_CATALOG: readonly VibePools[] = SCRIPT_VIBE_ORDER.map(
  (id) => VIBE_POOLS[id]
);

const PLAIN_ROLE_GLOSS: Partial<Record<RoleId, string>> = {
  detective: 'checks whether a guest is Syndicate',
  sheriff: 'spots any killer, including lone killers',
  lookout: 'sees who visited a guest’s room',
  tracker: 'follows a guest to see where they went',
  informant: 'starts Night 1 with 2 names (1 Town, 1 Syndicate)',
  whisper_sense: 'senses how many evil guests sit next to them',
  coroner: 'learns the true role of yesterday’s voted-out guest',
  medium: 'speaks with eliminated guests to uncover hidden roles',
  doctor: 'saves 1 guest from a night attack',
  bodyguard: 'blocks an attack and takes the attacker down with them',
  jailer: 'locks a guest up overnight, blocking and protecting them',
  escort: 'distracts a guest so their night ability fails',
  fixer: 'secretly swaps two guests’ rooms for the night',
  vigilante: 'can shoot a suspect at night (risks guilt if wrong)',
  veteran: 'can go on alert to kill anyone who visits them',
  magistrate: 'can reveal for 2 votes and 1 execution veto',
  prosecutor: 'can publicly call out a guest’s exact role once',
  martyr: 'if voted out by Town, Syndicate wins immediately',
  miller: 'loyal Townie who falsely shows up as Syndicate',
  deluded: 'believes they have a Town power, but gets false results',
  godfather: 'Syndicate leader who survives basic attacks and reads Innocent',
  mafioso: 'carries out the Syndicate’s nightly elimination',
  consort: 'blocks a Town guest’s night ability',
  framer: 'makes an innocent guest look like Syndicate for one night',
  consigliere: 'learns a guest’s exact role',
  janitor: 'hides the true role of a guest eliminated that night',
  blackmailer: 'silences a guest from speaking or voting the next day',
  sleeper_agent: 'hidden even from Syndicate teammates and reads Innocent',
  back_alley_doc: 'protects a guest (often a Syndicate ally) at night',
  poisoner: 'secretly makes a guest’s clues wrong or their heal fail',
  jester: 'wins if they trick the table into voting them out',
  survivor: 'uses vests to stay alive and co-wins with whoever wins',
  executioner: 'wins by getting one specific Town guest voted out',
  serial_killer: 'lone killer who eliminates someone every night',
  arsonist: 'douses guests and ignites them all at once',
  amnesiac: 'takes on the role of an eliminated guest mid-game',
  puppeteer: 'secretly redirects one guest’s night action onto another',
};

function describeRoleList(roles: RoleId[]): string {
  const unique = Array.from(new Set(roles));
  return unique
    .map((id) => {
      const def = getRoleDef(id);
      const gloss = PLAIN_ROLE_GLOSS[id];
      return gloss ? `${def.name} (${gloss})` : def.name;
    })
    .join('; ');
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getSyndicateCap(playerCount: number): number {
  return clamp(Math.round(0.26 * playerCount), 1, Math.max(1, Math.floor(playerCount / 3)));
}

export function getMinimumCitizens(playerCount: number): number {
  return Math.max(1, Math.ceil(playerCount * 0.16));
}

function getAllowedSyndicateSupportPool(
  vibePool: RoleId[],
  settings?: GameSettings
): RoleId[] {
  const tier = settings?.syndicateProtocol.coordinationTier ?? 'full_syndicate';
  const override = Boolean(settings?.syndicateProtocol.overrideCoordinationLocks);
  if (override || tier === 'full_syndicate') return vibePool;
  if (tier === 'acquainted') {
    const filtered = vibePool.filter((r) => r !== 'janitor');
    return filtered.length > 0 ? filtered : ['consort', 'framer'];
  }
  return ['sleeper_agent'];
}

function pickRandom<T>(pool: T[], rand: () => number): T {
  return pool[Math.floor(rand() * pool.length)]!;
}

function getSyndicateSignature(roles: RoleId[]): string {
  return roles
    .filter((r) => getRoleDef(r).faction === 'syndicate')
    .sort()
    .join('+');
}

function computeStatChips(roles: RoleId[]): ComposedScript['statChips'] {
  const infoCount = roles.filter((r) => getRoleDef(r).isInfoRole).length;
  const lethalCount = roles.filter((r) => getRoleDef(r).isKillingRole).length;
  const misinfoCount = roles.filter((r) =>
    ['framer', 'miller', 'poisoner', 'deluded', 'sleeper_agent', 'janitor'].includes(r)
  ).length;
  const chaosCount = roles.filter((r) =>
    ['jester', 'executioner', 'amnesiac', 'puppeteer', 'fixer', 'prosecutor', 'martyr', 'arsonist'].includes(r)
  ).length;

  const toLevel = (n: number, med: number, high: number): 'Low' | 'Moderate' | 'High' =>
    n >= high ? 'High' : n >= med ? 'Moderate' : 'Low';

  return {
    infoDensity: toLevel(infoCount, 2, 3),
    lethality: toLevel(lethalCount, 2, 3),
    misinfo: toLevel(misinfoCount, 1, 2),
    chaos: toLevel(chaosCount, 1, 3),
  };
}

/**
 * Computes live Town / Syndicate / Neutral balance percentages, stat chips, and coordination metrics
 * for any arbitrary role lineup (used by Matchmaker, Script Composer live edits, and Smart Role Swapper).
 */
export function evaluateLineupBalance(roles: RoleId[], settings?: GameSettings) {
  let townPower = 0;
  let syndicatePower = 0;
  let neutralCountActual = 0;
  let evilNeutralPower = 0;
  let antiTownNeutralAssist = 0;

  for (const r of roles) {
    const def = getRoleDef(r);
    if (def.faction === 'town') {
      townPower += def.powerWeight;
    } else if (def.faction === 'syndicate') {
      syndicatePower += Math.abs(def.powerWeight);
    } else {
      neutralCountActual++;
      if (def.powerWeight < 0) {
        evilNeutralPower += Math.abs(def.powerWeight);
        // Puppeteer specifically wins when Town loses (soft Syndicate alignment), whereas SK/Arsonist fight everyone
        if (def.id === 'puppeteer') {
          antiTownNeutralAssist += Math.abs(def.powerWeight) * 0.4;
        }
      }
    }
  }

  const coord = evaluateCoordinationConstraints(roles, settings);
  const adjustedEvil = Math.max(
    1,
    syndicatePower + coord.coordinationWeightDelta + antiTownNeutralAssist
  );
  const neutralShare =
    neutralCountActual > 0
      ? clamp(neutralCountActual * 6 + Math.round(evilNeutralPower * 1.4), 6, 22)
      : 0;
  const remainingPct = 100 - neutralShare;
  const rawTownShare = (townPower / (townPower + adjustedEvil)) * remainingPct;
  const townPct = clamp(Math.round(rawTownShare), 1, remainingPct - 1);
  const syndicatePct = Math.max(1, remainingPct - townPct);

  return {
    townPct,
    syndicatePct,
    neutralPct: neutralShare,
    townPower: Number(townPower.toFixed(1)),
    syndicatePower: Number(syndicatePower.toFixed(1)),
    gap: Math.abs(townPct - syndicatePct),
    statChips: computeStatChips(roles),
    coord,
  };
}

function validateHardRules(roles: RoleId[], playerCount: number): boolean {
  const mafiaRoles = roles.filter((r) => getRoleDef(r).faction === 'syndicate');
  const citizenCount = roles.filter((r) => r === 'citizen').length;

  if (mafiaRoles.length < 1 || mafiaRoles.length > getSyndicateCap(playerCount)) {
    return false;
  }

  if (!mafiaRoles.some((r) => getRoleDef(r).isKillingRole)) {
    return false;
  }

  if (citizenCount < getMinimumCitizens(playerCount)) {
    return false;
  }

  const hasInfoTrap =
    roles.includes('framer') || roles.includes('miller') || roles.includes('poisoner');
  const hasTownInfo = roles.some(
    (r) => getRoleDef(r).faction === 'town' && getRoleDef(r).isInfoRole
  );
  if (hasInfoTrap && !hasTownInfo) {
    return false;
  }

  // Informant is too strong in tiny 4–7 player games (narrows suspect pool too sharply on Night 1)
  if (roles.includes('informant') && playerCount < 8) {
    return false;
  }

  return true;
}

/**
 * Generates detailed, beginner-friendly explanations of how this exact cast plays out
 * so even first-time hosts and players understand the strategy and balance immediately.
 */
export function buildDetailedJustification(
  roles: RoleId[],
  vibe: ScriptVibe,
  settings?: GameSettings
): string[] {
  const bullets: string[] = [];
  const townInfo = roles.filter((r) => getRoleDef(r).faction === 'town' && getRoleDef(r).isInfoRole);
  const townProtect = roles.filter((r) =>
    ['doctor', 'bodyguard', 'jailer', 'fixer', 'escort'].includes(r)
  );
  const townSpecial = roles.filter((r) =>
    ['vigilante', 'veteran', 'magistrate', 'prosecutor', 'martyr', 'miller', 'deluded', 'bailiff'].includes(r)
  );
  const syndicateRoles = roles.filter((r) => getRoleDef(r).faction === 'syndicate');
  const neutralRoles = roles.filter((r) => getRoleDef(r).faction === 'neutral');
  const citizenCount = roles.filter((r) => r === 'citizen').length;

  // 1. How Town Wins (Clues & Protection in plain English)
  const townParts: string[] = [];
  if (townInfo.length > 0) {
    townParts.push(`Clue-gatherers: ${describeRoleList(townInfo)}`);
  }
  if (townProtect.length > 0) {
    townParts.push(`Protectors: ${describeRoleList(townProtect)}`);
  }
  if (townSpecial.length > 0) {
    townParts.push(`Special Town roles: ${describeRoleList(townSpecial)}`);
  }
  bullets.push(
    `How Town Plays: ${
      townParts.length > 0 ? townParts.join(' · ') + '. ' : ''
    }${citizenCount} plain Citizen${citizenCount === 1 ? '' : 's'} keep the focus on daytime discussion and spotting who votes together.`
  );

  // 2. How the Syndicate Fights Back (in plain English)
  bullets.push(
    `How the Syndicate Plays: ${describeRoleList(syndicateRoles)}. Their goal is to blend in during daytime debates, eliminate key Town helpers at night, and survive until they match Town’s numbers.`
  );

  // 3. Why This Matchup Stays Balanced & What Twists to Expect
  if (neutralRoles.length > 0) {
    bullets.push(
      `Wildcards to Watch For: ${describeRoleList(neutralRoles)}. These guests aren’t on Town’s or Syndicate’s side, so someone acting suspicious might be baiting a vote or chasing their own hidden win!`
    );
  } else if (roles.includes('godfather') || roles.includes('framer') || roles.includes('poisoner')) {
    bullets.push(
      `Why It Stays Close: Town has real night clues, but Syndicate deception means a single “Innocent” or “Guilty” result isn’t automatically final. Players have to cross-check claims and vote patterns before eliminating someone.`
    );
  } else {
    bullets.push(
      `Why It Stays Close: With no tricky fake-clue roles in this ${VIBE_POOLS[vibe].label} cast, every clue is genuine, so the game comes down to timing night saves, sharp speeches, and reading the room.`
    );
  }

  // 4. Coordination & Friendly-Fire Balance Note (when relevant)
  const coordEval = evaluateCoordinationConstraints(roles, settings);
  if (coordEval.friendlyFireRiskPct > 0 || coordEval.hasMixedTiers) {
    bullets.push(
      `Team Coordination & Odds: ${coordEval.summary} The balance bar automatically adjusts Town’s strength to account for that.`
    );
  }

  return bullets;
}

/**
 * Weighted Monte Carlo Balance Engine ("The Matchmaker").
 * Varies BOTH Syndicate archetypes (killer + vibe support combos, not just Godfather+Mafioso)
 * and Town/Neutral roles across 140 randomized samples, penalizing repeated full scripts
 * AND repeated Syndicate cores so Fresh Re-Roll always delivers a genuinely fresh, balanced game.
 */
export function composeBalancedScript(params: {
  playerCount: number;
  vibe: ScriptVibe;
  settings?: GameSettings;
  recentSignatures?: string[];
  seed?: number;
}): ComposedScript {
  const playerCount = clamp(Math.floor(params.playerCount), 4, 20);
  const pools = VIBE_POOLS[params.vibe];
  const recentSet = new Set(params.recentSignatures ?? []);
  const recentSyndicateCores = new Set<string>(
    (params.recentSignatures ?? []).map((sig) =>
      sig
        .split('|')
        .filter((r) => {
          try {
            return getRoleDef(r as RoleId).faction === 'syndicate';
          } catch {
            return false;
          }
        })
        .sort()
        .join('+')
    )
  );

  const rand = mulberry32(params.seed ?? Date.now());
  const requestedTier = params.settings?.syndicateProtocol.coordinationTier ?? 'full_syndicate';
  const overrideLocks = Boolean(params.settings?.syndicateProtocol.overrideCoordinationLocks);
  const allowedSupportPool = getAllowedSyndicateSupportPool(pools.syndicateSupport, params.settings);

  const mafiaCount = getSyndicateCap(playerCount);
  const minCitizens = getMinimumCitizens(playerCount);
  const neutralCount =
    playerCount >= 7
      ? clamp(Math.round(playerCount * pools.neutralTargetRatio), 0, Math.floor(playerCount / 5))
      : params.vibe === 'chaos_and_wildcards' && playerCount >= 6
      ? 1
      : 0;

  let bestCandidate: {
    roles: RoleId[];
    score: number;
    signature: string;
  } | null = null;

  for (let sample = 0; sample < 140; sample++) {
    const roles: RoleId[] = [];

    if (mafiaCount === 1) {
      if (playerCount === 4) {
        roles.push(rand() < 0.7 ? 'mafioso' : 'godfather');
      } else {
        roles.push(rand() < 0.72 ? 'godfather' : 'mafioso');
      }
    } else if (requestedTier === 'blind' && !overrideLocks) {
      roles.push(rand() < 0.55 ? 'godfather' : 'mafioso');
      for (let i = 1; i < mafiaCount; i++) {
        roles.push('sleeper_agent');
      }
    } else if (mafiaCount === 2) {
      if (rand() < 0.68 && allowedSupportPool.length > 0) {
        const killer: RoleId = rand() < 0.55 ? 'godfather' : 'mafioso';
        const support = pickRandom(allowedSupportPool, rand);
        roles.push(killer, support);
      } else {
        roles.push('godfather', 'mafioso');
      }
    } else {
      const useTwoKillers = rand() < 0.5;
      const usedSupport = new Set<RoleId>();
      if (useTwoKillers) {
        roles.push('godfather', 'mafioso');
      } else {
        roles.push(rand() < 0.6 ? 'godfather' : 'mafioso');
      }
      while (roles.length < mafiaCount) {
        const candidate = pickRandom(allowedSupportPool, rand);
        if (!usedSupport.has(candidate)) {
          roles.push(candidate);
          usedSupport.add(candidate);
        } else if (!roles.includes('mafioso')) {
          roles.push('mafioso');
        } else if (!roles.includes('godfather')) {
          roles.push('godfather');
        } else {
          roles.push(candidate);
        }
      }
    }

    const usedNeutrals = new Set<RoleId>();
    for (let i = 0; i < neutralCount; i++) {
      const candidate = pickRandom(pools.neutrals, rand);
      if (!usedNeutrals.has(candidate)) {
        roles.push(candidate);
        usedNeutrals.add(candidate);
      } else {
        roles.push('survivor');
      }
    }

    const sampleCoord = evaluateCoordinationConstraints(
      [...roles, ...Array(Math.max(0, playerCount - roles.length)).fill('citizen')],
      params.settings
    );
    let evilBudget = sampleCoord.coordinationWeightDelta;
    for (const r of roles) {
      const w = getRoleDef(r).powerWeight;
      if (w < 0) evilBudget += Math.abs(w);
    }

    const townSlots = playerCount - roles.length;
    for (let i = 0; i < Math.min(minCitizens, townSlots); i++) {
      roles.push('citizen');
    }

    const remainingTown = playerCount - roles.length;
    const usedTownSpecial = new Set<RoleId>();
    const specialDensity = 0.25 + (sample % 8) * 0.1;

    for (let i = 0; i < remainingTown; i++) {
      const currentTownPower = roles.reduce((acc, r) => {
        const def = getRoleDef(r);
        return def.faction === 'town' ? acc + def.powerWeight : acc;
      }, 0);

      let chosen: RoleId;
      if (i === 0) {
        chosen = pickRandom(pools.townInfo, rand);
      } else if (i === 1 && playerCount >= 5 && currentTownPower + 2.5 <= evilBudget + 2.2) {
        chosen = pickRandom(pools.townProtect, rand);
      } else if (currentTownPower + (remainingTown - i) >= evilBudget + 1.5) {
        chosen = 'citizen';
      } else if (rand() < specialDensity) {
        const roll = rand();
        if (roll < 0.35) chosen = pickRandom(pools.townInfo, rand);
        else if (roll < 0.65) chosen = pickRandom(pools.townProtect, rand);
        else chosen = pickRandom(pools.townPower, rand);
      } else {
        chosen = 'citizen';
      }

      if (chosen !== 'citizen' && usedTownSpecial.has(chosen)) {
        chosen = 'citizen';
      }
      if (chosen !== 'citizen') usedTownSpecial.add(chosen);
      roles.push(chosen);
    }

    if (!validateHardRules(roles, playerCount)) continue;

    const evalBal = evaluateLineupBalance(roles, params.settings);
    const diff = Math.abs(
      evalBal.townPower - Math.max(1, evalBal.syndicatePower + evalBal.coord.coordinationWeightDelta)
    );
    const signature = [...roles].sort().join('|');
    const synCore = getSyndicateSignature(roles);
    const repeatPenalty =
      (recentSet.has(signature) ? 14 : 0) + (recentSyndicateCores.has(synCore) ? 4.5 : 0);
    const score = diff + repeatPenalty + rand() * 0.35;

    if (!bestCandidate || score < bestCandidate.score) {
      bestCandidate = { roles, score, signature };
    }
  }

  const finalRoles =
    bestCandidate?.roles ??
    ([
      'godfather',
      'detective',
      'doctor',
      ...Array(Math.max(1, playerCount - 3)).fill('citizen'),
    ] as RoleId[]);

  const finalBal = evaluateLineupBalance(finalRoles, params.settings);

  return {
    vibe: params.vibe,
    vibeDescription: pools.description,
    playerCount,
    roles: finalRoles,
    balanceGauge: {
      townPct: finalBal.townPct,
      syndicatePct: finalBal.syndicatePct,
      neutralPct: finalBal.neutralPct,
    },
    statChips: finalBal.statChips,
    justificationBullets: buildDetailedJustification(finalRoles, params.vibe, params.settings),
    signature: [...finalRoles].sort().join('|'),
    townPower: finalBal.townPower,
    syndicatePower: finalBal.syndicatePower,
    friendlyFireRiskPct: finalBal.coord.friendlyFireRiskPct,
    coordinationSummary: finalBal.coord.summary,
  };
}
