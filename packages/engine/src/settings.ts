import type { GameSettings } from './types';

export const DEFAULT_SETTINGS: GameSettings = {
  syndicateProtocol: {
    coordinationTier: 'full_syndicate',
    roleCoordinationOverrides: {},
    factionalKillsPerNight: 1,
    capoPromotion: true,
    godfatherAppearsInnocent: true,
    finalContractEndgame: false,
    allowSyndicateFriendlyFire: false,
    sleeperCanAwaken: true,
    overrideCoordinationLocks: false,
  },
  protectionAndCombat: {
    doctorSelfProtectCap: 1,
    doctorConsecutiveTargetBanned: true,
    saveFeedback: true,
    vigilanteBullets: 2,
    vigilanteDieOfGuilt: true,
    veteranAlerts: 3,
  },
  dayVotingAndWin: {
    ghostBallots: true,
    revealRoleOnDeath: true,
    tieVoteRule: 'no_elimination',
    jesterMode: 'haunt_and_continue',
    jesterBlocksTownWin: false,
    discussionSeconds: 180,
    trialDefenseSeconds: 45,
    votingSeconds: 45,
  },
};

export function mergeSettings(partial?: {
  syndicateProtocol?: Partial<GameSettings['syndicateProtocol']>;
  protectionAndCombat?: Partial<GameSettings['protectionAndCombat']>;
  dayVotingAndWin?: Partial<GameSettings['dayVotingAndWin']>;
}): GameSettings {
  return {
    syndicateProtocol: {
      ...DEFAULT_SETTINGS.syndicateProtocol,
      ...(partial?.syndicateProtocol ?? {}),
    },
    protectionAndCombat: {
      ...DEFAULT_SETTINGS.protectionAndCombat,
      ...(partial?.protectionAndCombat ?? {}),
    },
    dayVotingAndWin: {
      ...DEFAULT_SETTINGS.dayVotingAndWin,
      ...(partial?.dayVotingAndWin ?? {}),
    },
  };
}
