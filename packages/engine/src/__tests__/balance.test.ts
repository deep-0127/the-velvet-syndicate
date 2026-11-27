import { describe, expect, it } from 'vitest';
import {
  advanceToNight,
  composeBalancedScript,
  createInitialGameState,
  DEFAULT_SETTINGS,
  getValidNightTargets,
} from '../index';

describe('Matchmaker Equilibrium Sweep (4 vibes × 4–20 players)', () => {
  it('maintains tight Town vs Syndicate balance across all 68 combinations', () => {
    const vibes = [
      'classic_noir',
      'smoke_and_mirrors',
      'bloodbath',
      'chaos_and_wildcards',
    ] as const;

    for (const vibe of vibes) {
      for (let count = 4; count <= 20; count++) {
        const s = composeBalancedScript({
          playerCount: count,
          vibe,
          seed: count * 137 + vibes.indexOf(vibe) * 991,
        });
        expect(s.roles.length).toBe(count);
        expect(s.vibeDescription.length).toBeGreaterThan(40);
        expect(
          s.balanceGauge.townPct + s.balanceGauge.syndicatePct + s.balanceGauge.neutralPct
        ).toBe(100);
        const gap = Math.abs(s.balanceGauge.townPct - s.balanceGauge.syndicatePct);
        expect(
          gap,
          `${vibe} (${count}p) too skewed: T${s.balanceGauge.townPct}/S${s.balanceGauge.syndicatePct}/N${s.balanceGauge.neutralPct}`
        ).toBeLessThanOrEqual(16);
      }
    }
  });

  it('enforces logical legal targets (no Syndicate friendly fire, no self-block, no Fixer self-swap)', () => {
    const game = advanceToNight(
      createInitialGameState({
        playerNames: ['GF', 'Maf', 'Escort', 'Fixer', 'Doc', 'Cit'],
        roles: ['godfather', 'mafioso', 'escort', 'fixer', 'doctor', 'citizen'],
        settings: structuredClone(DEFAULT_SETTINGS),
        seed: 7,
        preserveRoleOrder: true,
      })
    );

    const gf = game.players[0]!;
    const maf = game.players[1]!;
    const escort = game.players[2]!;
    const fixer = game.players[3]!;
    const doc = game.players[4]!;

    // Mafioso cannot pick Godfather or self under Full Syndicate
    const mafTargets = getValidNightTargets(game, maf, 'mafia_kill').map((p) => p.id);
    expect(mafTargets).not.toContain(gf.id);
    expect(mafTargets).not.toContain(maf.id);

    // Escort cannot roleblock self
    const escortTargets = getValidNightTargets(game, escort, 'roleblock').map((p) => p.id);
    expect(escortTargets).not.toContain(escort.id);

    // Fixer cannot swap self, and 2nd target cannot equal 1st target
    const fixerPrimary = getValidNightTargets(game, fixer, 'swap').map((p) => p.id);
    expect(fixerPrimary).not.toContain(fixer.id);
    const fixerSecondary = getValidNightTargets(game, fixer, 'swap', doc.id).map((p) => p.id);
    expect(fixerSecondary).not.toContain(fixer.id);
    expect(fixerSecondary).not.toContain(doc.id);

    // Doctor CAN self-protect on Night 1 (cap = 1), then cannot once cap reached
    expect(getValidNightTargets(game, doc, 'protect').map((p) => p.id)).toContain(doc.id);
    doc.selfProtectCount = 1;
    expect(getValidNightTargets(game, doc, 'protect').map((p) => p.id)).not.toContain(doc.id);
  });
});
