import { getRoleDef } from './roles';
import type {
  CoordinationEvaluation,
  CoordinationTierStatus,
  GameSettings,
  RoleCoordinationInfo,
  RoleId,
  SyndicateCoordinationTier,
} from './types';

const TIER_ORDER: Record<SyndicateCoordinationTier, number> = {
  blind: 0,
  acquainted: 1,
  full_syndicate: 2,
};

/**
 * Computes the allowed coordination tiers and lock reason for a single Syndicate role
 * given the other Syndicate roles present in the lineup.
 */
function getPerRoleConstraints(
  roleId: RoleId,
  syndicateRoles: RoleId[],
  overrideLocks: boolean
): {
  allowedTiers: SyndicateCoordinationTier[];
  defaultTier?: SyndicateCoordinationTier;
  lockReason?: string;
} {
  const syndicateCount = syndicateRoles.length;
  const killerCount = syndicateRoles.filter((r) => getRoleDef(r).isKillingRole).length;
  const has = (r: RoleId) => syndicateRoles.includes(r);

  if (syndicateCount <= 1) {
    return { allowedTiers: ['blind', 'acquainted', 'full_syndicate'] };
  }

  // Sleeper Agent is inherently Blind Cell by design (even when teammates share a channel!)
  if (roleId === 'sleeper_agent') {
    return {
      allowedTiers: overrideLocks ? ['blind', 'acquainted', 'full_syndicate'] : ['blind'],
      defaultTier: 'blind',
      lockReason:
        'Sleeper Agent starts Blind Cell to teammates by design (awakens on a correct guess if enabled).',
    };
  }

  // Janitor MUST share the night channel with the killer so they know who dies tonight
  if (roleId === 'janitor' && killerCount > 0) {
    return {
      allowedTiers: overrideLocks ? ['blind', 'acquainted', 'full_syndicate'] : ['full_syndicate'],
      defaultTier: 'full_syndicate',
      lockReason:
        'Janitor requires Shared Channel with the killer so they can clean tonight’s actual victim.',
    };
  }

  // Godfather + Mafioso (or 2+ killers) can use Acquainted OR Shared Channel — only Blind Cell is locked
  if ((roleId === 'godfather' || roleId === 'mafioso') && (has('godfather') && has('mafioso') || killerCount >= 2)) {
    return {
      allowedTiers: overrideLocks
        ? ['blind', 'acquainted', 'full_syndicate']
        : ['acquainted', 'full_syndicate'],
      lockReason:
        'Kill delegation requires at least Acquainted (Mafioso executes while alive; Blind Cell risks friendly fire on Godfather).',
    };
  }

  // Solo killer paired ONLY with Sleeper Agent(s) can be Blind Cell, Acquainted, or Shared Channel
  const nonSleeperCount = syndicateRoles.filter((r) => r !== 'sleeper_agent').length;
  if ((roleId === 'godfather' || roleId === 'mafioso') && nonSleeperCount <= 1) {
    return { allowedTiers: ['blind', 'acquainted', 'full_syndicate'] };
  }

  // All other Syndicate support roles require at least Acquainted (can be Acquainted OR Shared Channel!)
  const supportReasons: Partial<Record<RoleId, string>> = {
    consort: 'Consort needs at least Acquainted so they do not roleblock their own Syndicate killer.',
    blackmailer: 'Blackmailer needs at least Acquainted so they do not silence their own ally.',
    poisoner: 'Poisoner needs at least Acquainted so they do not sabotage their own Syndicate support.',
    framer: 'Framer needs at least Acquainted so they do not ruin Godfather’s Innocent aura or frame allies.',
    back_alley_doc: 'Back-Alley Doc needs at least Acquainted to know which Syndicate allies to shield.',
    consigliere: 'Consigliere needs at least Acquainted to avoid friendly fire and wasted ally checks.',
  };

  return {
    allowedTiers: overrideLocks
      ? ['blind', 'acquainted', 'full_syndicate']
      : ['acquainted', 'full_syndicate'],
    lockReason:
      supportReasons[roleId] ??
      'Requires at least Acquainted when paired with other non-Sleeper Syndicate allies.',
  };
}

/**
 * Returns the effective coordination tier for a specific Syndicate role in a lineup,
 * supporting hybrid/mixed coordination (e.g., Godfather + Mafioso on Shared Channel,
 * Consort on Acquainted, Sleeper Agent on Blind Cell).
 */
export function getRoleCoordinationTier(
  roleId: RoleId,
  roles: RoleId[],
  settings?: GameSettings
): SyndicateCoordinationTier {
  const def = getRoleDef(roleId);
  if (def.faction !== 'syndicate') return 'full_syndicate';

  const overrideLocks = Boolean(settings?.syndicateProtocol.overrideCoordinationLocks);
  const globalTier: SyndicateCoordinationTier =
    settings?.syndicateProtocol.coordinationTier ?? 'full_syndicate';
  const perRoleOverride = settings?.syndicateProtocol.roleCoordinationOverrides?.[roleId];
  const syndicateRoles = roles.filter((r) => getRoleDef(r).faction === 'syndicate');

  const { allowedTiers, defaultTier } = getPerRoleConstraints(
    roleId,
    syndicateRoles,
    overrideLocks
  );

  // Use explicit per-role override if set; otherwise role's inherent default (e.g. Sleeper -> blind, Janitor -> full_syndicate) or global tier
  const desired = perRoleOverride ?? defaultTier ?? globalTier;
  if (allowedTiers.includes(desired)) return desired;

  // Upgrade to lowest allowed tier above desired (or highest allowed)
  const sorted = [...allowedTiers].sort((a, b) => TIER_ORDER[a] - TIER_ORDER[b]);
  return sorted.find((t) => TIER_ORDER[t] >= TIER_ORDER[desired]) ?? sorted[sorted.length - 1] ?? 'full_syndicate';
}

/**
 * Evaluates every Syndicate role and combination in the lineup against the 3 Coordination Tiers,
 * supporting hybrid per-role coordination (e.g., Godfather + Mafioso on Shared Channel while
 * Sleeper Agent is Blind Cell and Consort is Acquainted).
 */
export function evaluateCoordinationConstraints(
  roles: RoleId[],
  settings?: GameSettings
): CoordinationEvaluation {
  const playerCount = Math.max(4, roles.length);
  const overrideLocks = Boolean(settings?.syndicateProtocol.overrideCoordinationLocks);
  const requestedTier: SyndicateCoordinationTier =
    settings?.syndicateProtocol.coordinationTier ?? 'full_syndicate';
  const sleeperCanAwaken = settings?.syndicateProtocol.sleeperCanAwaken ?? true;

  const syndicateRoles = roles.filter((r) => getRoleDef(r).faction === 'syndicate');
  const uniqueSyndicateRoles = Array.from(new Set(syndicateRoles));
  const syndicateCount = syndicateRoles.length;
  const killerCount = syndicateRoles.filter((r) => getRoleDef(r).isKillingRole).length;
  const has = (r: RoleId) => syndicateRoles.includes(r);
  const hasSleeper = has('sleeper_agent');

  // Build per-role coordination entries
  const perRole: RoleCoordinationInfo[] = uniqueSyndicateRoles.map((roleId) => {
    const { allowedTiers, lockReason } = getPerRoleConstraints(
      roleId,
      syndicateRoles,
      overrideLocks
    );
    const effectiveTier = getRoleCoordinationTier(roleId, roles, settings);
    return {
      roleId,
      effectiveTier,
      allowedTiers,
      isAutoLocked: !overrideLocks && allowedTiers.length === 1,
      lockReason,
    };
  });

  // Global team-level constraints (note: Janitor auto-pins ITSELF to Shared Channel,
  // so Acquainted remains AVAILABLE for the rest of the team — Godfather + Mafioso can ALWAYS pick Acquainted!)
  const blindBlockReasons: string[] = [];
  const acquaintedNotes: string[] = [];
  const fullNotes: string[] = [];

  if (syndicateCount > 1) {
    if (has('godfather') && has('mafioso')) {
      blindBlockReasons.push(
        'Godfather + Mafioso rely on kill delegation (Acquainted or Shared Channel allowed; Blind Cell risks friendly fire on Godfather).'
      );
    } else if (killerCount >= 2) {
      blindBlockReasons.push(
        'Multiple Syndicate killers in Blind Cell can shoot each other or duplicate-kill the same target.'
      );
    }

    if (has('janitor') && killerCount > 0) {
      blindBlockReasons.push(
        'Janitor must stay on Shared Channel with the killer to clean tonight’s victim.'
      );
      acquaintedNotes.push(
        'Janitor stays pinned to Shared Channel with the killer while other Syndicate roles can use Acquainted.'
      );
    }

    for (const r of ['consort', 'blackmailer', 'poisoner', 'framer', 'back_alley_doc', 'consigliere'] as RoleId[]) {
      if (has(r)) {
        const info = getPerRoleConstraints(r, syndicateRoles, false);
        if (info.lockReason) blindBlockReasons.push(info.lockReason);
      }
    }
  }

  if (hasSleeper && syndicateCount > 1) {
    fullNotes.push(
      sleeperCanAwaken
        ? 'Sleeper Agent runs in Blind Cell independently until they awaken (friendly fire possible).'
        : 'Sleeper Agent runs in Blind Cell permanently (ongoing friendly-fire risk).'
    );
  }

  // Global minimum tier: Acquainted is NEVER globally blocked just because Janitor or Sleeper is in play,
  // because per-role coordination lets Janitor stay Shared Channel and Sleeper stay Blind Cell!
  const minimumRequiredTier: SyndicateCoordinationTier =
    blindBlockReasons.length > 0 ? 'acquainted' : 'blind';

  const blindAllowed = blindBlockReasons.length === 0 || overrideLocks;

  const tiers: Record<SyndicateCoordinationTier, CoordinationTierStatus> = {
    blind: {
      tier: 'blind',
      allowed: blindAllowed,
      overridden: blindBlockReasons.length > 0 && overrideLocks,
      reasons: blindBlockReasons,
    },
    acquainted: {
      tier: 'acquainted',
      allowed: true,
      overridden: false,
      reasons: acquaintedNotes,
    },
    full_syndicate: {
      tier: 'full_syndicate',
      allowed: true,
      overridden: false,
      reasons: fullNotes,
    },
  };

  let effectiveTier: SyndicateCoordinationTier = requestedTier;
  if (!overrideLocks && TIER_ORDER[effectiveTier] < TIER_ORDER[minimumRequiredTier]) {
    effectiveTier = minimumRequiredTier;
  }

  const distinctPerRoleTiers = new Set(perRole.map((p) => p.effectiveTier));
  const hasMixedTiers = distinctPerRoleTiers.size > 1;

  // Compute realistic per-night Syndicate friendly-fire risk % from ALL roles currently in Blind Cell
  const blindRoleInstances = syndicateRoles.filter(
    (r) => getRoleCoordinationTier(r, roles, settings) === 'blind'
  );
  const nonBlindCount = Math.max(1, syndicateCount - blindRoleInstances.length);
  const nonKnownTargetPool = Math.max(1, playerCount - nonBlindCount);

  let friendlyFireRiskPct = 0;
  if (syndicateCount > 1 && blindRoleInstances.length > 0) {
    if (blindRoleInstances.length === syndicateCount) {
      // Everyone is blind to everyone else
      friendlyFireRiskPct = Math.round(((syndicateCount - 1) / Math.max(1, playerCount - 1)) * 100);
    } else {
      const sleeperBlinds = blindRoleInstances.filter((r) => r === 'sleeper_agent').length;
      const otherBlinds = blindRoleInstances.length - sleeperBlinds;
      const effectiveHidden =
        otherBlinds + (sleeperCanAwaken ? sleeperBlinds * 0.72 : sleeperBlinds);
      friendlyFireRiskPct = Math.round((effectiveHidden / nonKnownTargetPool) * 100);
    }
  }

  // Compute Syndicate coordination weight delta for Matchmaker balance
  let coordinationWeightDelta = 0;
  if (syndicateCount <= 1) {
    coordinationWeightDelta = 1.6;
  } else {
    const sharedCount = syndicateRoles.filter(
      (r) => getRoleCoordinationTier(r, roles, settings) === 'full_syndicate'
    ).length;
    const acquaintedCount = syndicateRoles.filter(
      (r) => getRoleCoordinationTier(r, roles, settings) === 'acquainted'
    ).length;

    if (sharedCount >= 2) {
      coordinationWeightDelta = 1.6;
      if (has('janitor') && getRoleCoordinationTier('janitor', roles, settings) === 'full_syndicate') {
        coordinationWeightDelta += 0.65;
      }
      if (has('consort') && getRoleCoordinationTier('consort', roles, settings) === 'full_syndicate') {
        coordinationWeightDelta += 0.35;
      }
      if (
        has('back_alley_doc') &&
        getRoleCoordinationTier('back_alley_doc', roles, settings) === 'full_syndicate'
      ) {
        coordinationWeightDelta += 0.3;
      }
      if (
        has('consigliere') &&
        getRoleCoordinationTier('consigliere', roles, settings) === 'full_syndicate'
      ) {
        coordinationWeightDelta += 0.25;
      }
    } else if (acquaintedCount + sharedCount >= 2) {
      coordinationWeightDelta = 0.6;
    } else {
      coordinationWeightDelta = -0.5;
    }
  }

  if (friendlyFireRiskPct > 0) {
    coordinationWeightDelta -= (friendlyFireRiskPct / 100) * 6.0;
  }
  coordinationWeightDelta = Number(coordinationWeightDelta.toFixed(2));

  // Build concise, accurate summary
  let summary = '';
  if (syndicateCount <= 1) {
    summary = 'Solo Syndicate killer — all coordination tiers behave identically.';
  } else if (hasMixedTiers) {
    const parts = perRole.map((p) => {
      const tierLabel =
        p.effectiveTier === 'full_syndicate'
          ? 'Shared'
          : p.effectiveTier === 'acquainted'
          ? 'Acquainted'
          : 'Blind';
      return `${getRoleDef(p.roleId).name}: ${tierLabel}`;
    });
    summary = `Hybrid coordination (${parts.join(' · ')})${
      friendlyFireRiskPct > 0 ? ` — ~${friendlyFireRiskPct}%/night friendly-fire risk factored in.` : '.'
    }`;
  } else if (effectiveTier === 'full_syndicate') {
    summary = 'Full Syndicate — shared night channel and coordinated kills/support.';
  } else if (effectiveTier === 'acquainted') {
    summary =
      'Acquainted — Syndicate knows teammates and avoids friendly fire, but each role wakes alone.';
  } else {
    summary = `Blind Cell — ~${friendlyFireRiskPct}%/night friendly-fire risk between hidden allies (factored in balance).`;
  }

  return {
    minimumRequiredTier,
    effectiveTier,
    tiers,
    perRole,
    hasMixedTiers,
    hasHiddenSleeper: hasSleeper,
    friendlyFireRiskPct,
    coordinationWeightDelta,
    summary,
  };
}
