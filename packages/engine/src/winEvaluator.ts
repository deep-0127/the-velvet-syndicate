import { getRoleDef } from './roles';
import type { GameSettings, PlayerState, WinResult } from './types';

function getCoWinnerIds(players: PlayerState[], winner: WinResult['winner']): string[] {
  const coWinners: string[] = [];
  for (const p of players) {
    // Survivor automatically co-wins if alive at game end
    if (p.role === 'survivor' && p.alive) {
      coWinners.push(p.id);
    }
    // Jester who already achieved Haunt & Continue win
    if (p.jesterWon && winner !== 'jester') {
      coWinners.push(p.id);
    }
    // Executioner who achieved target execution
    if (p.executionerWon && winner !== 'executioner') {
      coWinners.push(p.id);
    }
    // Puppeteer co-wins if alive when Town loses
    if (p.role === 'puppeteer' && p.alive && winner !== 'town' && winner !== 'draw') {
      coWinners.push(p.id);
    }
  }
  return Array.from(new Set(coWinners));
}

export function getEffectiveVoteWeight(player: PlayerState, currentRound: number): number {
  if (!player.alive) return 0;
  if (player.silencedUntilRound !== null && player.silencedUntilRound >= currentRound) {
    return 0;
  }
  if (player.role === 'magistrate' && player.magistrateRevealed) {
    return 2;
  }
  return 1;
}

/**
 * Evaluates all win conditions and edge cases per Section 4D.
 */
export function evaluateWinCondition(
  players: PlayerState[],
  settings: GameSettings,
  currentRound: number,
  options?: {
    finalContractResolved?: boolean;
    finalContractSuccess?: boolean;
  }
): WinResult | null {
  const living = players.filter((p) => p.alive);

  const livingSyndicate = living.filter((p) => getRoleDef(p.role).faction === 'syndicate');
  const livingTown = living.filter((p) => getRoleDef(p.role).faction === 'town');
  const livingSK = living.filter((p) => p.role === 'serial_killer');
  const livingArsonist = living.filter((p) => p.role === 'arsonist');
  const livingJester = living.filter((p) => p.role === 'jester');
  const livingNeutralKillers = [...livingSK, ...livingArsonist];

  // 0 living players -> Draw
  if (living.length === 0) {
    return {
      winner: 'draw',
      coWinnerIds: getCoWinnerIds(players, 'draw'),
      reason: 'No living players remain. The Velvet Syndicate ends in a mutual draw.',
    };
  }

  // 1v1 Killing Duels
  if (living.length === 2) {
    const hasGF = living.some((p) => p.role === 'godfather');
    const hasArso = livingArsonist.length === 1;
    const hasSK = livingSK.length === 1;

    // Arsonist (Tier 2 Attack) beats Godfather (Tier 1 Defense)
    if (hasGF && hasArso) {
      return {
        winner: 'arsonist',
        coWinnerIds: getCoWinnerIds(players, 'arsonist'),
        reason: '1v1 Killing Duel: Arsonist’s Tier 2 Ignite pierces the Godfather’s Tier 1 Defense.',
      };
    }

    // Serial Killer vs Godfather equal Tier 1 attack/defense -> Stalemate / Duel Resolution
    if (hasGF && hasSK) {
      return {
        winner: 'draw',
        coWinnerIds: getCoWinnerIds(players, 'draw'),
        reason: '1v1 Killing Duel Stalemate: Serial Killer and Godfather hold equal Tier 1 Attack and Defense.',
      };
    }

    // 1 Mafia + 1 Jester (0 Town, 0 NK)
    if (livingSyndicate.length === 1 && livingJester.length === 1) {
      const mafia = livingSyndicate[0]!;
      const mafiaDef = getRoleDef(mafia.role);
      const canKill = mafiaDef.isKillingRole || settings.syndicateProtocol.capoPromotion;
      if (canKill) {
        return {
          winner: 'syndicate',
          coWinnerIds: getCoWinnerIds(players, 'syndicate'),
          reason: 'The Syndicate eliminates the lone remaining Jester at night.',
        };
      }
      // Non-killing Mafia with Capo Promotion OFF and no voting majority -> Draw
      const mafiaVotes = getEffectiveVoteWeight(mafia, currentRound);
      const jesterVotes = getEffectiveVoteWeight(livingJester[0]!, currentRound);
      if (mafiaVotes <= jesterVotes) {
        return {
          winner: 'draw',
          coWinnerIds: getCoWinnerIds(players, 'draw'),
          reason: 'Stalemate: Non-killing Syndicate member without Capo Promotion lacks voting majority against Jester.',
        };
      }
    }
  }

  // Solo Neutral Killer wins when no Town, no Syndicate, and no rival Neutral Killer remain
  if (livingSyndicate.length === 0 && livingTown.length === 0) {
    if (livingSK.length > 0 && livingArsonist.length === 0) {
      return {
        winner: 'serial_killer',
        coWinnerIds: getCoWinnerIds(players, 'serial_killer'),
        reason: 'The Serial Killer is the last killer standing.',
      };
    }
    if (livingArsonist.length > 0 && livingSK.length === 0) {
      return {
        winner: 'arsonist',
        coWinnerIds: getCoWinnerIds(players, 'arsonist'),
        reason: 'The Arsonist reduced the club to ashes.',
      };
    }
  }

  // Town Win: 0 Syndicate and 0 Neutral Killers
  if (livingSyndicate.length === 0 && livingNeutralKillers.length === 0) {
    // Check if Jester blocks Town win (OFF by default)
    if (settings.dayVotingAndWin.jesterBlocksTownWin && livingJester.length > 0) {
      return null;
    }

    // Final Contract Endgame check: if enabled, Syndicate had members in this game, and Detective or Informant exists
    const hadSyndicate = players.some((p) => getRoleDef(p.originalRole).faction === 'syndicate');
    const hasContractTarget = players.some(
      (p) => p.role === 'detective' || p.role === 'informant'
    );

    if (
      settings.syndicateProtocol.finalContractEndgame &&
      hadSyndicate &&
      hasContractTarget &&
      !options?.finalContractResolved
    ) {
      return {
        winner: 'town',
        coWinnerIds: getCoWinnerIds(players, 'town'),
        reason: 'All Syndicate members are eliminated — Final Contract triggered! The Syndicate has 30 seconds to identify the Detective or Informant.',
        finalContractPending: true,
      };
    }

    if (options?.finalContractResolved && options.finalContractSuccess) {
      return {
        winner: 'syndicate',
        coWinnerIds: getCoWinnerIds(players, 'syndicate'),
        reason: 'Final Contract Executed: The Syndicate correctly identified Town’s lead investigator and stole victory!',
      };
    }

    return {
      winner: 'town',
      coWinnerIds: getCoWinnerIds(players, 'town'),
      reason: 'All Syndicate operatives and hostile killers have been eliminated. Town wins!',
    };
  }

  // Syndicate Win: No Neutral Killers remain, and Syndicate holds effective voting parity
  // Note: 1 Mafia + 1 Jester + 1 Town is Kingmaker State (1 < 2), so game continues!
  if (livingSyndicate.length > 0 && livingNeutralKillers.length === 0) {
    // Must have killing capability or strict voting majority to close out
    const hasKillingMafia =
      livingSyndicate.some((p) => getRoleDef(p.role).isKillingRole) ||
      settings.syndicateProtocol.capoPromotion;

    const syndicateEffectiveVotes = livingSyndicate.reduce(
      (sum, p) => sum + getEffectiveVoteWeight(p, currentRound),
      0
    );
    const otherEffectiveVotes = living
      .filter((p) => getRoleDef(p.role).faction !== 'syndicate')
      .reduce((sum, p) => sum + getEffectiveVoteWeight(p, currentRound), 0);

    // If Town is completely gone and only non-hostile Neutrals remain
    if (livingTown.length === 0 && hasKillingMafia) {
      return {
        winner: 'syndicate',
        coWinnerIds: getCoWinnerIds(players, 'syndicate'),
        reason: 'No Town members remain to oppose the Syndicate.',
      };
    }

    // Syndicate reaches voting parity (accounting for Magistrate 2x votes and Silenced players)
    if (
      syndicateEffectiveVotes >= otherEffectiveVotes &&
      syndicateEffectiveVotes > 0 &&
      hasKillingMafia
    ) {
      return {
        winner: 'syndicate',
        coWinnerIds: getCoWinnerIds(players, 'syndicate'),
        reason: `The Syndicate holds voting parity (${syndicateEffectiveVotes} vs ${otherEffectiveVotes} effective votes) and seizes control.`,
      };
    }
  }

  return null;
}
