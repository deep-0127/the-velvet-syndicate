import { evaluateCoordinationConstraints, getRoleCoordinationTier } from './coordinationMatrix';
import { getRoleDef, ROLE_LIST } from './roles';
import { evaluateLineupBalance, VIBE_POOLS } from './scriptComposer';
import type { GameSettings, RoleId, RoleSwapRecommendation, ScriptVibe } from './types';

const VIBE_LABELS: Record<ScriptVibe, string> = {
  classic_noir: 'Classic Noir',
  smoke_and_mirrors: 'Smoke & Mirrors',
  bloodbath: 'Bloodbath',
  chaos_and_wildcards: 'Chaos & Wildcards',
};

/**
 * Ranks all 39 roles as swap alternatives for `currentRoles[slotIndex]`,
 * factoring in the active game mode (vibe), projected Town vs. Syndicate balance,
 * and concrete synergy/counterplay with the other roles currently in the lineup.
 */
export function getRoleSwapRecommendations(params: {
  currentRoles: RoleId[];
  slotIndex: number;
  vibe: ScriptVibe;
  settings?: GameSettings;
}): RoleSwapRecommendation[] {
  const { currentRoles, slotIndex, vibe, settings } = params;
  const replacingRole = currentRoles[slotIndex];
  if (!replacingRole) return [];

  const replacingDef = getRoleDef(replacingRole);
  const otherRoles = currentRoles.filter((_, i) => i !== slotIndex);
  const otherSet = new Set(otherRoles);
  const pools = VIBE_POOLS[vibe];
  const vibeRoleSet = new Set<RoleId>([
    ...pools.townInfo,
    ...pools.townProtect,
    ...pools.townPower,
    ...pools.syndicateSupport,
    ...pools.neutrals,
    'godfather',
    'mafioso',
    'citizen',
  ]);

  const otherTownInfo = otherRoles.filter(
    (r) => getRoleDef(r).faction === 'town' && getRoleDef(r).isInfoRole
  );
  const otherSyndicateKillers = otherRoles.filter(
    (r) => getRoleDef(r).faction === 'syndicate' && getRoleDef(r).isKillingRole
  );
  const otherSyndicate = otherRoles.filter((r) => getRoleDef(r).faction === 'syndicate');
  const otherNeutrals = otherRoles.filter((r) => getRoleDef(r).faction === 'neutral');
  const hasDefenseKillers =
    otherSet.has('godfather') || otherSet.has('serial_killer') || otherSet.has('arsonist');
  const hasTownProtect = otherRoles.some((r) =>
    ['doctor', 'bodyguard', 'jailer', 'escort'].includes(r)
  );
  const currentBal = evaluateLineupBalance(currentRoles, settings);

  const results: RoleSwapRecommendation[] = [];

  for (const def of ROLE_LIST) {
    if (def.id === replacingRole) continue;

    const candidateRoles = [...currentRoles];
    candidateRoles[slotIndex] = def.id;
    const projBal = evaluateLineupBalance(candidateRoles, settings);

    let score = 50;
    const reasons: string[] = [];
    let caution: string | null = null;
    let badge: RoleSwapRecommendation['badge'] = 'Alternative';

    // 1. Same faction preference (keeps faction counts clean by default)
    if (def.faction === replacingDef.faction) {
      score += 22;
    } else if (def.faction === 'neutral' && otherNeutrals.length === 0 && currentRoles.length >= 6) {
      score += 4;
    } else {
      score -= 12;
    }

    // 2. Game mode (vibe) affinity
    const inVibe = vibeRoleSet.has(def.id);
    if (inVibe) {
      score += 18;
    }

    // 3. Balance delta (reward getting closer to 50/50!)
    const balanceImprovement = currentBal.gap - projBal.gap;
    score += Math.max(-24, Math.min(20, (16 - projBal.gap) * 1.15 + balanceImprovement * 0.8));

    // 4. Duplicate check (avoid stacking duplicate unique roles except Citizen/Mafioso)
    const duplicateCount = otherRoles.filter((r) => r === def.id).length;
    if (duplicateCount > 0 && def.id !== 'citizen' && def.id !== 'mafioso') {
      score -= 26;
      caution = `Already in lineup (${def.name}) — stacking duplicates narrows claim space.`;
    }

    // 5. Hard gameplay guardrails (flag broken swaps clearly!)
    const candidateHasKiller = candidateRoles.some(
      (r) => getRoleDef(r).faction === 'syndicate' && getRoleDef(r).isKillingRole
    );
    if (!candidateHasKiller) {
      score -= 60;
      caution = 'Removes the last Syndicate killer—Syndicate would have no night kill.';
    }

    if (
      (def.id === 'framer' || def.id === 'miller') &&
      otherTownInfo.length === 0 &&
      !otherSet.has('detective') &&
      !otherSet.has('sheriff')
    ) {
      score -= 35;
      caution = `No Detective or Sheriff in your current lineup—${def.name}’s misdirection won’t trigger.`;
    }

    if (def.id === 'poisoner' && otherTownInfo.length === 0 && !hasTownProtect) {
      score -= 25;
      caution = 'No Town investigators or healers in your current lineup for Poisoner to sabotage.';
    }

    // 6. Rich lineup-referenced explanations!
    if (!caution) {
      if (def.id === 'janitor' && otherSyndicateKillers.length > 0) {
        score += 10;
        const killerName = getRoleDef(otherSyndicateKillers[0]!).name;
        reasons.push(
          `Pairs directly with ${killerName} to scrub eliminated roles and open bluff space${inVibe ? ` in ${VIBE_LABELS[vibe]}` : ''}.`
        );
      } else if (def.id === 'sleeper_agent' && otherSyndicate.length > 0) {
        score += 9;
        const infoNote =
          otherTownInfo.length > 0
            ? `bypasses your ${otherTownInfo.map((r) => getRoleDef(r).name).join(' & ')}`
            : 'stays undetectable';
        reasons.push(
          `Adds a stealth Syndicate operative who ${infoNote} (starts Blind Cell with ~${projBal.coord.friendlyFireRiskPct}%/night friendly-fire risk, auto-balanced).`
        );
      } else if (def.id === 'consort' && (hasTownProtect || otherTownInfo.length > 0)) {
        score += 9;
        const targets = [...otherTownInfo, ...(hasTownProtect ? ['doctor' as RoleId] : [])]
          .slice(0, 2)
          .map((r) => getRoleDef(r).name);
        reasons.push(
          `Counters your ${targets.join(' / ')} by stalling key Town night actions while keeping Syndicate kill tempo high.`
        );
      } else if (def.id === 'poisoner' && (otherTownInfo.length > 0 || hasTownProtect)) {
        score += 10;
        const targetNames = otherTownInfo
          .slice(0, 2)
          .map((r) => getRoleDef(r).name)
          .join(' & ');
        reasons.push(
          `Silently corrupts ${targetNames || 'Town protection'} without a block warning—signature ${VIBE_LABELS[vibe]} paranoia.`
        );
      } else if (def.id === 'framer' && (otherSet.has('detective') || otherSet.has('sheriff'))) {
        score += 9;
        reasons.push(
          `Directly contests your ${otherSet.has('detective') ? 'Detective' : 'Sheriff'} with false Mafia reads on framed Townies.`
        );
      } else if (def.id === 'back_alley_doc' && (otherSet.has('vigilante') || otherSet.has('serial_killer'))) {
        score += 10;
        reasons.push(
          `Shields your ${otherSyndicate.map((r) => getRoleDef(r).name).join(' / ') || 'Syndicate'} from ${otherSet.has('vigilante') ? 'Vigilante' : 'Serial Killer'} night attacks.`
        );
      } else if (def.id === 'bodyguard' && hasDefenseKillers) {
        score += 10;
        const target = otherSet.has('godfather')
          ? 'Godfather'
          : otherSet.has('serial_killer')
          ? 'Serial Killer'
          : 'Arsonist';
        reasons.push(
          `Tier 2 counter-kill pierces ${target}’s passive Tier 1 defense while guarding high-value Townies.`
        );
      } else if (def.id === 'sheriff' && (otherSet.has('serial_killer') || otherSet.has('arsonist'))) {
        score += 10;
        reasons.push(
          `Unlike Detective, Sheriff catches ${otherSet.has('serial_killer') ? 'Serial Killer' : 'Arsonist'} as Suspicious.`
        );
      } else if (def.id === 'lookout' && otherSet.has('mafioso')) {
        score += 8;
        reasons.push(
          `Catches Mafioso and Syndicate visitors red-handed at crime scenes while verifying Doctor/Escort claims.`
        );
      } else if (def.id === 'coroner' && otherSet.has('janitor')) {
        score += 8;
        reasons.push(`Provides reliable post-mortem confirmation alongside hidden-role pressure.`);
      } else if (def.id === 'medium' && otherSet.has('janitor')) {
        score += 11;
        reasons.push(`Directly counters Janitor by learning the true role of cleaned victims.`);
      } else if (def.id === 'godfather' && otherSet.has('mafioso')) {
        score += 9;
        reasons.push(
          `Delegates physical kills to your Mafioso (staying hidden from Lookout/Tracker) while adding Tier 1 defense.`
        );
      } else if (def.id === 'mafioso' && otherSet.has('godfather')) {
        score += 9;
        reasons.push(
          `Takes over physical kills for your Godfather, insulating them from Lookout, Tracker, and Veteran.`
        );
      } else if (def.faction !== replacingDef.faction) {
        if (def.faction === 'neutral') {
          reasons.push(
            `Cross-faction wildcard: swaps a ${replacingDef.faction} seat for an independent ${def.name} (${def.tagline.toLowerCase()}), adding a third-party twist${
              otherNeutrals.length === 0 ? ' to a lineup with no Neutrals yet' : ''
            } and shifting balance to ${projBal.townPct}% Town / ${projBal.syndicatePct}% Syndicate.`
          );
        } else if (def.faction === 'syndicate') {
          reasons.push(
            `Adds Syndicate pressure: converts a ${replacingDef.faction} slot into ${def.name} (${def.tagline.toLowerCase()}), shifting balance to ${projBal.townPct}% Town / ${projBal.syndicatePct}% Syndicate.`
          );
        } else {
          reasons.push(
            `Reinforces Town: converts a ${replacingDef.faction} slot into ${def.name} (${def.tagline.toLowerCase()}), shifting balance to ${projBal.townPct}% Town / ${projBal.syndicatePct}% Syndicate.`
          );
        }
      } else if (inVibe) {
        reasons.push(
          `Natural ${VIBE_LABELS[vibe]} fit (${def.faction}) that shifts balance to ${projBal.townPct}% Town / ${projBal.syndicatePct}% Syndicate.`
        );
      } else {
        reasons.push(
          `Cross-mode ${def.faction} swap (${def.tagline.toLowerCase()}) — projects ${projBal.townPct}% Town / ${projBal.syndicatePct}% Syndicate.`
        );
      }
    }

    // Coordination impact note for Syndicate roles
    let coordinationNote: string | undefined;
    if (def.faction === 'syndicate' && otherSyndicate.length > 0) {
      const tier = getRoleCoordinationTier(def.id, candidateRoles, settings);
      const coordInfo = evaluateCoordinationConstraints(candidateRoles, settings).perRole.find(
        (p) => p.roleId === def.id
      );
      if (def.id === 'sleeper_agent') {
        coordinationNote = 'Runs Blind Cell independently (friendly-fire risk auto-balanced)';
      } else if (def.id === 'janitor') {
        coordinationNote = 'Auto-pins to Shared Channel with killer';
      } else if (coordInfo?.allowedTiers.includes('acquainted') && !coordInfo.allowedTiers.includes('blind')) {
        coordinationNote =
          tier === 'full_syndicate'
            ? 'Supports Shared Channel or Acquainted'
            : 'Acquainted (acts alone, no friendly fire)';
      }
    }

    // Assign badge
    if (caution) {
      badge = 'Caution';
    } else if (score >= 95) {
      badge = 'Top Fit';
    } else if (balanceImprovement >= 4 && projBal.gap <= 10) {
      badge = 'Balance Fit';
    } else if (reasons[0]?.includes('counter') || reasons[0]?.includes('Counter') || reasons[0]?.includes('pierces')) {
      badge = 'Counterplay';
    } else if (inVibe) {
      badge = 'Vibe Synergy';
    } else {
      badge = 'Alternative';
    }

    results.push({
      roleId: def.id,
      score: Number(score.toFixed(1)),
      badge,
      reason: caution ?? reasons[0]!,
      projectedTownPct: projBal.townPct,
      projectedSyndicatePct: projBal.syndicatePct,
      projectedNeutralPct: projBal.neutralPct,
      coordinationNote,
      isRecommended: !caution && score >= 74,
    });
  }

  return results.sort((a, b) => b.score - a.score);
}
