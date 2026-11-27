import { describe, expect, it } from 'vitest';
import {
  composeBalancedScript,
  createInitialGameState,
  DEFAULT_SETTINGS,
  evaluateCoordinationConstraints,
  evaluateLineupBalance,
  getRoleCoordinationTier,
  getRoleDef,
  getRoleSwapRecommendations,
  getValidNightTargets,
  mergeSettings,
  submitNightPhase,
  type RoleId,
} from '../index';

describe('Hybrid Per-Role Syndicate Coordination, Fresh Re-Roll & Role Swapper', () => {
  it('supports hybrid per-role coordination: Godfather + Mafioso on Shared Channel, Consort Acquainted, Sleeper Blind Cell', () => {
    const roles: RoleId[] = [
      'godfather',
      'mafioso',
      'consort',
      'sleeper_agent',
      'detective',
      'doctor',
      'citizen',
      'citizen',
      'citizen',
      'citizen',
    ];
    const settings = mergeSettings({
      syndicateProtocol: {
        coordinationTier: 'full_syndicate',
        roleCoordinationOverrides: {
          consort: 'acquainted',
        },
      },
    });

    const evalRes = evaluateCoordinationConstraints(roles, settings);
    expect(evalRes.hasMixedTiers).toBe(true);
    expect(getRoleCoordinationTier('godfather', roles, settings)).toBe('full_syndicate');
    expect(getRoleCoordinationTier('mafioso', roles, settings)).toBe('full_syndicate');
    expect(getRoleCoordinationTier('consort', roles, settings)).toBe('acquainted');
    expect(getRoleCoordinationTier('sleeper_agent', roles, settings)).toBe('blind');
    expect(evalRes.friendlyFireRiskPct).toBeGreaterThan(0);
  });

  it('keeps Acquainted AVAILABLE for Godfather + Mafioso even when Janitor is in the lineup (Janitor pins itself to Shared Channel)', () => {
    const roles: RoleId[] = [
      'godfather',
      'mafioso',
      'janitor',
      'detective',
      'doctor',
      'citizen',
      'citizen',
      'citizen',
    ];
    const settings = mergeSettings({
      syndicateProtocol: { coordinationTier: 'acquainted' },
    });

    const res = evaluateCoordinationConstraints(roles, settings);
    expect(res.tiers.acquainted.allowed).toBe(true);
    expect(res.tiers.blind.allowed).toBe(false);
    expect(getRoleCoordinationTier('godfather', roles, settings)).toBe('acquainted');
    expect(getRoleCoordinationTier('mafioso', roles, settings)).toBe('acquainted');
    expect(getRoleCoordinationTier('janitor', roles, settings)).toBe('full_syndicate');
    expect(res.hasMixedTiers).toBe(true);
  });

  it('locks Blind Cell for Consort, Blackmailer, Poisoner, Framer, Back-Alley Doc, Consigliere, and Godfather+Mafioso', () => {
    const pairs: Array<[string, RoleId[]]> = [
      ['Godfather + Mafioso', ['godfather', 'mafioso', 'detective', 'doctor', 'citizen', 'citizen']],
      ['Consort + Mafioso', ['mafioso', 'consort', 'detective', 'doctor', 'citizen', 'citizen']],
      ['Blackmailer + Mafioso', ['mafioso', 'blackmailer', 'detective', 'doctor', 'citizen', 'citizen']],
      ['Poisoner + Mafioso', ['mafioso', 'poisoner', 'detective', 'doctor', 'citizen', 'citizen']],
      ['Framer + Godfather', ['godfather', 'framer', 'detective', 'doctor', 'citizen', 'citizen']],
      ['Back-Alley Doc + Mafioso', ['mafioso', 'back_alley_doc', 'detective', 'doctor', 'citizen', 'citizen']],
      ['Consigliere + Mafioso', ['mafioso', 'consigliere', 'detective', 'doctor', 'citizen', 'citizen']],
    ];

    for (const [label, roles] of pairs) {
      const res = evaluateCoordinationConstraints(
        roles,
        mergeSettings({ syndicateProtocol: { coordinationTier: 'blind' } })
      );
      expect(res.tiers.blind.allowed, `${label} should disable Blind Cell`).toBe(false);
      expect(res.tiers.acquainted.allowed, `${label} should allow Acquainted`).toBe(true);
      expect(res.effectiveTier, `${label} should auto-upgrade to acquainted`).toBe('acquainted');
    }
  });

  it('ALLOWS Blind Cell without override for Killer + Sleeper Agent and computes friendly-fire odds', () => {
    const roles: RoleId[] = ['mafioso', 'sleeper_agent', 'detective', 'doctor', 'citizen', 'citizen'];
    const res = evaluateCoordinationConstraints(
      roles,
      mergeSettings({ syndicateProtocol: { coordinationTier: 'blind' } })
    );

    expect(res.minimumRequiredTier).toBe('blind');
    expect(res.tiers.blind.allowed).toBe(true);
    expect(res.effectiveTier).toBe('blind');
    expect(res.hasHiddenSleeper).toBe(true);
    expect(res.friendlyFireRiskPct).toBeGreaterThan(0);
    expect(res.coordinationWeightDelta).toBeLessThan(0);
  });

  it('Sleeper Agent is targetable by Syndicate kill until awakened, then protected once awakened', () => {
    const settings = mergeSettings({
      syndicateProtocol: {
        coordinationTier: 'full_syndicate',
        sleeperCanAwaken: true,
        allowSyndicateFriendlyFire: false,
      },
    });
    const game = createInitialGameState({
      playerNames: ['Mafioso', 'Sleeper', 'Detective', 'Doctor', 'Citizen1', 'Citizen2'],
      roles: ['mafioso', 'sleeper_agent', 'detective', 'doctor', 'citizen', 'citizen'],
      settings,
      preserveRoleOrder: true,
    });

    const mafioso = game.players[0]!;
    const sleeper = game.players[1]!;

    expect(getValidNightTargets(game, mafioso, 'mafia_kill').map((p) => p.id)).toContain(sleeper.id);

    const afterNight1 = submitNightPhase(game, [
      { actorId: sleeper.id, type: 'sleeper_guess', targetId: mafioso.id },
    ]);
    expect(afterNight1.players.find((p) => p.id === sleeper.id)!.sleeperAwakened).toBe(true);

    expect(
      getValidNightTargets(afterNight1, afterNight1.players[0]!, 'mafia_kill').map((p) => p.id)
    ).not.toContain(sleeper.id);
  });

  it('Fresh Re-Roll genuinely varies Syndicate roles across repeated rolls (not stuck on Godfather + Mafioso)', () => {
    const recent: string[] = [];
    const syndicateCombos = new Set<string>();

    for (let i = 0; i < 8; i++) {
      const script = composeBalancedScript({
        playerCount: 8,
        vibe: 'smoke_and_mirrors',
        settings: DEFAULT_SETTINGS,
        recentSignatures: recent,
        seed: 1000 + i * 7919,
      });
      recent.push(script.signature);
      const mafiaCore = script.roles
        .filter((r) => getRoleDef(r).faction === 'syndicate')
        .sort()
        .join('+');
      syndicateCombos.add(mafiaCore);
    }

    // Should produce at least 3 distinct Syndicate combinations across 8 re-rolls!
    expect(syndicateCombos.size).toBeGreaterThanOrEqual(3);
  });

  it('Smart Role Swapper ranks lineup-aware alternatives and flags removing the last Syndicate killer', () => {
    const roles: RoleId[] = [
      'godfather',
      'poisoner',
      'detective',
      'doctor',
      'citizen',
      'citizen',
      'citizen',
      'citizen',
    ];

    // Replacing Poisoner (slot 1): should recommend Syndicate roles with lineup-aware reasons
    const recs = getRoleSwapRecommendations({
      currentRoles: roles,
      slotIndex: 1,
      vibe: 'smoke_and_mirrors',
      settings: DEFAULT_SETTINGS,
    });
    expect(recs.length).toBeGreaterThan(20);
    expect(recs[0]!.isRecommended).toBe(true);
    expect(recs[0]!.reason.length).toBeGreaterThan(20);

    // Replacing Godfather (slot 0 — the ONLY killer): Citizen should be flagged Caution!
    const killerRecs = getRoleSwapRecommendations({
      currentRoles: roles,
      slotIndex: 0,
      vibe: 'smoke_and_mirrors',
      settings: DEFAULT_SETTINGS,
    });
    const citizenSwap = killerRecs.find((r) => r.roleId === 'citizen')!;
    expect(citizenSwap.badge).toBe('Caution');
    expect(citizenSwap.reason.toLowerCase()).toContain('last syndicate killer');
  });

  it('allocates roles with true cryptographic uniformity and zero seat-position bias', () => {
    const seats = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'];
    const roles: RoleId[] = [
      'godfather',
      'mafioso',
      'detective',
      'doctor',
      'citizen',
      'citizen',
      'citizen',
      'citizen',
    ];
    const godfatherCounts = Array(seats.length).fill(0) as number[];
    const trials = 1600;

    for (let i = 0; i < trials; i++) {
      const game = createInitialGameState({
        playerNames: seats,
        roles,
        settings: DEFAULT_SETTINGS,
      });
      const gfSeat = game.players.findIndex((p) => p.role === 'godfather');
      expect(gfSeat).toBeGreaterThanOrEqual(0);
      godfatherCounts[gfSeat]! += 1;
    }

    // Expected ~200 per seat (1600 / 8); verify zero position bias
    for (const count of godfatherCounts) {
      expect(count).toBeGreaterThan(130);
      expect(count).toBeLessThan(270);
    }
  });

  it('always displays non-zero Neutral balance share for EVERY Neutral role (including Puppeteer, Serial Killer, Arsonist)', () => {
    const neutrals: RoleId[] = [
      'jester',
      'survivor',
      'executioner',
      'amnesiac',
      'puppeteer',
      'serial_killer',
      'arsonist',
    ];
    for (const neutral of neutrals) {
      const bal = evaluateLineupBalance(
        ['godfather', 'blackmailer', neutral, 'detective', 'doctor', 'citizen', 'citizen', 'citizen'],
        DEFAULT_SETTINGS
      );
      expect(bal.neutralPct, `${neutral} should show Neutral %`).toBeGreaterThanOrEqual(6);
      expect(bal.townPct + bal.syndicatePct + bal.neutralPct).toBe(100);
    }
  });
});
