export type Faction = 'town' | 'syndicate' | 'neutral';
export type RoleTier = 1 | 2 | 3;
export type CombatTier = 0 | 1 | 2 | 3; // 0: None, 1: Basic, 2: Powerful, 3: Unstoppable

export type RoleId =
  // Tier 1 — Core Classic
  | 'citizen'
  | 'detective'
  | 'doctor'
  | 'bodyguard'
  | 'vigilante'
  | 'magistrate'
  | 'escort'
  | 'godfather'
  | 'mafioso'
  | 'consort'
  | 'framer'
  | 'jester'
  | 'survivor'
  // Tier 2 — Tactical & Deception
  | 'sheriff'
  | 'jailer'
  | 'lookout'
  | 'tracker'
  | 'veteran'
  | 'medium'
  | 'bailiff'
  | 'consigliere'
  | 'janitor'
  | 'blackmailer'
  | 'sleeper_agent'
  | 'back_alley_doc'
  | 'executioner'
  | 'serial_killer'
  | 'amnesiac'
  // Tier 3 — Cross-Genre Deduction & Chaos
  | 'deluded'
  | 'whisper_sense'
  | 'coroner'
  | 'miller'
  | 'informant'
  | 'prosecutor'
  | 'martyr'
  | 'fixer'
  | 'poisoner'
  | 'arsonist'
  | 'puppeteer';

export type EmblemId =
  | 'scales'
  | 'eye'
  | 'caduceus'
  | 'shield'
  | 'revolver'
  | 'gavel'
  | 'rose'
  | 'signet'
  | 'dagger'
  | 'mask'
  | 'frame'
  | 'jester_cap'
  | 'lantern'
  | 'star'
  | 'keys'
  | 'owl'
  | 'compass'
  | 'medallion'
  | 'crystal'
  | 'whistle'
  | 'dossier'
  | 'broom'
  | 'envelope'
  | 'shadow'
  | 'syringe'
  | 'noose'
  | 'razor'
  | 'hourglass'
  | 'cracked_goblet'
  | 'ear'
  | 'scalpel'
  | 'fingerprint'
  | 'whisper_card'
  | 'quill'
  | 'halo'
  | 'arrows'
  | 'vial'
  | 'flame'
  | 'strings';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  faction: Faction;
  tier: RoleTier;
  powerWeight: number;
  passiveDefense: CombatTier;
  isKillingRole: boolean;
  isInfoRole: boolean;
  isSupportRole: boolean;
  isPhysicalVisitor: boolean;
  nightPriority: number; // 0 = no night action, 1-6 = stage
  emblem: EmblemId;
  tagline: string;
  ability: string;
  edgeCases: string[];
  howToBluff: string;
  howToCounter: string;
}

export type SyndicateCoordinationTier = 'blind' | 'acquainted' | 'full_syndicate';
export type DoctorSelfProtectCap = 0 | 1 | -1; // -1 = Unlimited
export type TieVoteRule = 'no_elimination' | 'runoff' | 'moderator_decides' | 'random';
export type JesterMode = 'haunt_and_continue' | 'instant_end';

export interface GameSettings {
  syndicateProtocol: {
    coordinationTier: SyndicateCoordinationTier;
    /** Optional per-role coordination overrides (e.g. Godfather+Mafioso Shared Channel while Consort is Acquainted and Sleeper is Blind Cell). */
    roleCoordinationOverrides: Partial<Record<RoleId, SyndicateCoordinationTier>>;
    factionalKillsPerNight: number;
    capoPromotion: boolean;
    godfatherAppearsInnocent: boolean;
    finalContractEndgame: boolean;
    /** Allow Syndicate to intentionally target known teammates ("bussing"). Default false. */
    allowSyndicateFriendlyFire: boolean;
    /** When true, Sleeper Agent joins known Syndicate roster upon a correct night guess. Default true. */
    sleeperCanAwaken: boolean;
    /** Host chaos override: unlock mechanically restricted coordination tiers. Default false. */
    overrideCoordinationLocks: boolean;
  };
  protectionAndCombat: {
    doctorSelfProtectCap: DoctorSelfProtectCap;
    doctorConsecutiveTargetBanned: boolean;
    saveFeedback: boolean;
    vigilanteBullets: number;
    vigilanteDieOfGuilt: boolean;
    veteranAlerts: number;
  };
  dayVotingAndWin: {
    ghostBallots: boolean;
    revealRoleOnDeath: boolean;
    tieVoteRule: TieVoteRule;
    jesterMode: JesterMode;
    jesterBlocksTownWin: boolean;
    discussionSeconds: number;
    trialDefenseSeconds: number;
    votingSeconds: number;
  };
}

export type GamePhase =
  | 'setup'
  | 'role_reveal'
  | 'night'
  | 'dawn'
  | 'day_discussion'
  | 'day_voting'
  | 'final_contract'
  | 'game_over';

export interface PlayerState {
  id: string;
  name: string;
  seatIndex: number;
  role: RoleId;
  perceivedRole: RoleId; // Same as role except for Deluded
  originalRole: RoleId;
  alive: boolean;
  deathRound: number | null;
  deathCause: string | null;
  cleanedByJanitor: boolean;
  revealedRole: RoleId | null;
  ghostVoteUsed: boolean;
  selfProtectCount: number;
  lastProtectedTargetId: string | null;
  bulletsRemaining: number;
  alertsRemaining: number;
  vestsRemaining: number;
  magistrateRevealed: boolean;
  magistrateVetoUsed: boolean;
  prosecutorUsed: boolean;
  silencedUntilRound: number | null;
  doused: boolean;
  executionerTargetId: string | null;
  vigilanteGuiltPending: boolean;
  jesterHauntPending: boolean;
  jesterGuiltyVoters: string[];
  jesterWon: boolean;
  executionerWon: boolean;
  jailedThisNight: boolean;
  framedThisNight: boolean;
  poisonedThisNight: boolean;
  roleblockedThisNight: boolean;
  sleeperAwakened: boolean;
}

export type NightActionType =
  | 'jail'
  | 'poison'
  | 'roleblock'
  | 'swap'
  | 'redirect'
  | 'frame'
  | 'clean'
  | 'silence'
  | 'blackmail'
  | 'alert'
  | 'vest'
  | 'protect'
  | 'bodyguard'
  | 'mafia_kill'
  | 'vigilante_shoot'
  | 'serial_killer_stab'
  | 'arsonist_douse'
  | 'arsonist_ignite'
  | 'jester_haunt'
  | 'detective_investigate'
  | 'sheriff_investigate'
  | 'consigliere_investigate'
  | 'lookout_watch'
  | 'tracker_follow'
  | 'whisper_sense'
  | 'coroner_autopsy'
  | 'sleeper_guess'
  | 'amnesiac_remember'
  | 'medium_seance';

export interface NightAction {
  actorId: string;
  type: NightActionType;
  targetId?: string;
  secondaryTargetId?: string;
  guessedRole?: RoleId;
}

export type VoteChoice = 'guilty' | 'innocent' | 'abstain';

export interface ForensicVoteRecord {
  round: number;
  nominatorId: string | null;
  nomineeId: string;
  votes: Record<string, VoteChoice>;
  ghostVoterIds: string[];
  guiltyCount: number;
  innocentCount: number;
  abstainCount: number;
  outcome: 'executed' | 'spared' | 'vetoed' | 'tied_no_elim' | 'runoff';
  magistrateVetoed?: boolean;
}

export interface GameEvent {
  id: string;
  round: number;
  phase: GamePhase;
  visibility: 'public' | 'syndicate' | 'private';
  recipientIds?: string[];
  title: string;
  message: string;
  category:
    | 'death'
    | 'clean'
    | 'save'
    | 'info'
    | 'promotion'
    | 'vote'
    | 'prosecutor'
    | 'system'
    | 'win';
}

export interface WinResult {
  winner: 'town' | 'syndicate' | 'jester' | 'serial_killer' | 'arsonist' | 'executioner' | 'draw';
  coWinnerIds: string[];
  reason: string;
  finalContractPending?: boolean;
}

export interface NightResolutionOutput {
  deaths: Array<{
    playerId: string;
    cause: string;
    cleaned: boolean;
    attackTier: CombatTier;
  }>;
  events: GameEvent[];
  savedPlayerIds: string[];
  promotedPlayerId: string | null;
}

export interface GameStateSnapshot {
  round: number;
  phase: GamePhase;
  players: PlayerState[];
  settings: GameSettings;
  events: GameEvent[];
  voteHistory: ForensicVoteRecord[];
  lastExecutedPlayerId: string | null;
  lastNightActions: NightAction[];
  lastNightDeaths: string[];
  winResult: WinResult | null;
  seed: number;
}

export interface GameState extends GameStateSnapshot {
  history: GameStateSnapshot[];
}

export type ScriptVibe =
  | 'classic_noir'
  | 'smoke_and_mirrors'
  | 'velvet_tribunal'
  | 'bloodbath'
  | 'chaos_and_wildcards';

export interface CoordinationTierStatus {
  tier: SyndicateCoordinationTier;
  allowed: boolean;
  overridden: boolean;
  reasons: string[];
}

export interface RoleCoordinationInfo {
  roleId: RoleId;
  effectiveTier: SyndicateCoordinationTier;
  allowedTiers: SyndicateCoordinationTier[];
  isAutoLocked: boolean;
  lockReason?: string;
}

export interface CoordinationEvaluation {
  minimumRequiredTier: SyndicateCoordinationTier;
  effectiveTier: SyndicateCoordinationTier;
  tiers: Record<SyndicateCoordinationTier, CoordinationTierStatus>;
  perRole: RoleCoordinationInfo[];
  hasMixedTiers: boolean;
  hasHiddenSleeper: boolean;
  friendlyFireRiskPct: number;
  coordinationWeightDelta: number;
  summary: string;
}

export interface RoleSwapRecommendation {
  roleId: RoleId;
  score: number;
  badge: 'Top Fit' | 'Balance Fit' | 'Vibe Synergy' | 'Counterplay' | 'Alternative' | 'Caution';
  reason: string;
  projectedTownPct: number;
  projectedSyndicatePct: number;
  projectedNeutralPct: number;
  coordinationNote?: string;
  isRecommended: boolean;
}

export interface ComposedScript {
  vibe: ScriptVibe;
  vibeDescription: string;
  playerCount: number;
  roles: RoleId[];
  balanceGauge: {
    townPct: number;
    syndicatePct: number;
    neutralPct: number;
  };
  statChips: {
    infoDensity: 'Low' | 'Moderate' | 'High';
    lethality: 'Low' | 'Moderate' | 'High';
    misinfo: 'Low' | 'Moderate' | 'High';
    chaos: 'Low' | 'Moderate' | 'High';
  };
  justificationBullets: string[];
  signature: string;
  townPower: number;
  syndicatePower: number;
  friendlyFireRiskPct: number;
  coordinationSummary: string;
}
