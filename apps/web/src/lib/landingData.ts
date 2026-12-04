import {
  composeBalancedScript,
  DEFAULT_SETTINGS,
  getRoleDef,
  ROLE_LIST,
  SCRIPT_VIBE_CATALOG,
  VIBE_POOLS,
  type ComposedScript,
  type Faction,
  type RoleDefinition,
  type RoleId,
  type ScriptVibe,
} from '@velvet/engine';
import { buildScriptStory } from './scriptStory';

export const NOIR_ART_ASSETS = {
  heroParlor: '/images/hero_velvet_parlor.jpg',
  actDeal: '/images/noir_act_deal_1796075859886.jpg',
  actMidnight: '/images/noir_act_midnight_1796075861099.jpg',
  actDawn: '/images/noir_act_dawn_1796075863247.jpg',
  stillSyndicate: '/images/noir_still_syndicate_1796075862698.jpg',
  stillTown: '/images/noir_still_town_1796075863665.jpg',
  stillNeutral: '/images/noir_still_neutral_1796075865467.jpg',
  contrabandBriefcase: '/images/noir_contraband_briefcase.jpg',
  blackLinenTexture: '/images/black_linen_paper_texture.jpg',
  crackedBloodWaxSeal: '/images/cracked_blood_wax_seal.jpg',
} as const;

export interface FactionBrief {
  id: Faction;
  volumeLabel: string;
  title: string;
  creed: string;
  accentHex: string;
  plateSrc: string;
  count: number;
  featuredNames: string[];
}

export interface RoleFilterParams {
  faction?: Faction | 'all';
  tier?: 1 | 2 | 3 | 'all';
  query?: string;
}

export interface GazetteEdition {
  issueNumber: string;
  dateline: string;
  headline: string;
  subhead: string;
  verdictStamp: string;
  stampTone: 'crimson' | 'brass' | 'sapphire';
  leadParagraph: string;
  coronerNote: string;
  suspectWhisper: string;
  plateSrc: string;
  featuredRoles: string[];
}

export interface RulesChapter {
  id: string;
  index: string;
  title: string;
  summary: string;
  entries: Array<{ label: string; detail: string }>;
}

export interface ScriptVibeMeta {
  id: ScriptVibe;
  label: string;
  bestFor: string;
  shortDesc: string;
  description: string;
  neutralRatioPct: number;
  signatureRoles: RoleId[];
}

export const SCRIPT_VIBE_META: ScriptVibeMeta[] = SCRIPT_VIBE_CATALOG.map((pool) => ({
  id: pool.id,
  label: pool.label,
  bestFor: pool.bestFor,
  shortDesc: pool.shortDescription,
  description: pool.description,
  neutralRatioPct: pool.neutralRatioPct,
  signatureRoles: pool.signatureRoles,
}));

export function getScriptVibeMeta(vibe: ScriptVibe): ScriptVibeMeta {
  const pool = VIBE_POOLS[vibe];
  return {
    id: pool.id,
    label: pool.label,
    bestFor: pool.bestFor,
    shortDesc: pool.shortDescription,
    description: pool.description,
    neutralRatioPct: pool.neutralRatioPct,
    signatureRoles: pool.signatureRoles,
  };
}

export const LANDING_RULES_CHAPTERS: RulesChapter[] = [
  {
    id: 'night-order',
    index: '01',
    title: 'Six-Stage Midnight Resolution',
    summary:
      'Every night resolves in strict deterministic order inside the engine so conflicts never hinge on host guesswork.',
    entries: [
      {
        label: 'Stage 1 · Control & Poison',
        detail: 'Jailer detains first (Tier 2 protection + block), followed by Poisoner and Escort/Consort roleblocks.',
      },
      {
        label: 'Stage 2 · Misdirection',
        detail: 'Fixer room swaps, Puppeteer redirects, Framer false clues, Janitor cleanups, and Blackmailer/Bailiff silences.',
      },
      {
        label: 'Stage 3 · Defenses & Alerts',
        detail: 'Veteran goes on Tier 2 Alert; Survivor dons a vest; Doctor, Back-Alley Doc, and Bodyguard raise shields.',
      },
      {
        label: 'Stage 4 · Lethal Contracts',
        detail: 'Syndicate kills, Vigilante shots, Serial Killer strikes, Arsonist ignitions, and Jester haunts strike simultaneously.',
      },
      {
        label: 'Stage 5 · Intelligence',
        detail: 'Detective, Sheriff, Lookout, Tracker, Consigliere, Whisper-Sense, and Coroner gather dawn dossiers.',
      },
      {
        label: 'Stage 6 · Dawn & Conversions',
        detail: 'Deaths publish to the Midnight Gazette, Capo Promotion triggers if needed, and Executioners without targets turn Jester.',
      },
    ],
  },
  {
    id: 'defense-tiers',
    index: '02',
    title: 'Attack & Defense Hierarchy',
    summary:
      'An attack succeeds only when its Attack Tier exceeds the target’s highest active Defense Tier.',
    entries: [
      {
        label: 'Tier 0 · Exposed',
        detail: 'Standard undefended guest. Falls to any basic midnight contract.',
      },
      {
        label: 'Tier 1 · Basic Defense',
        detail: 'Doctor heal, Survivor vest, Godfather & Serial Killer passive armor. Stops basic kills.',
      },
      {
        label: 'Tier 2 · Powerful',
        detail: 'Bodyguard counter-kill, Arsonist ignite, Veteran alert, and Jailer holding cell pierce Tier 1.',
      },
      {
        label: 'Tier 3 · Unstoppable',
        detail: 'Jester Haunt and Vigilante Guilt bypass every shield at the table.',
      },
    ],
  },
  {
    id: 'victory',
    index: '03',
    title: 'Victory & Daytime Trials',
    summary:
      'Dawn opens debate. Nominate a suspect, cast ballots, and watch for Magistrates, Prosecutors, and Martyrs.',
    entries: [
      {
        label: 'The Town Wins',
        detail: 'Eliminate every Syndicate operative and every Neutral Killer before parity collapses.',
      },
      {
        label: 'The Syndicate Wins',
        detail: 'Reach voting parity with Town (or trick Town into executing the Martyr during Day).',
      },
      {
        label: 'Neutrals & Co-Winners',
        detail: 'Jesters win on execution; Executioners win when their mark hangs; living Survivors co-win with any victor.',
      },
    ],
  },
];

export function getRoleStillPlate(role: RoleDefinition): string {
  return `/images/roles/${role.id}.jpg`;
}

export function getFactionAccent(faction: Faction): string {
  if (faction === 'syndicate') return '#A61C26';
  if (faction === 'town') return '#4F79A8';
  return '#C68B46';
}

export function getFactionLabel(faction: Faction): string {
  if (faction === 'syndicate') return 'The Syndicate';
  if (faction === 'town') return 'The Town';
  return 'The Neutrals';
}

export function formatTierRoman(tier: 1 | 2 | 3): string {
  if (tier === 1) return 'I';
  if (tier === 2) return 'II';
  return 'III';
}

export function getFactionBriefs(roles: RoleDefinition[] = ROLE_LIST): FactionBrief[] {
  const byFaction = (faction: Faction) => roles.filter((r) => r.faction === faction);
  const town = byFaction('town');
  const syndicate = byFaction('syndicate');
  const neutral = byFaction('neutral');

  return [
    {
      id: 'town',
      volumeLabel: 'VOL. I',
      title: 'The Town',
      creed: 'Outnumbered by lies. Armed only with logic and a vote.',
      accentHex: '#4F79A8',
      plateSrc: NOIR_ART_ASSETS.stillTown,
      count: town.length,
      featuredNames: town.slice(0, 4).map((r) => r.name),
    },
    {
      id: 'syndicate',
      volumeLabel: 'VOL. II',
      title: 'The Syndicate',
      creed: 'United in the dark. Every handshake is an alibi.',
      accentHex: '#A61C26',
      plateSrc: NOIR_ART_ASSETS.stillSyndicate,
      count: syndicate.length,
      featuredNames: syndicate.slice(0, 4).map((r) => r.name),
    },
    {
      id: 'neutral',
      volumeLabel: 'VOL. III',
      title: 'The Neutrals',
      creed: 'Loyal to chaos, vengeance, or survival alone.',
      accentHex: '#C68B46',
      plateSrc: NOIR_ART_ASSETS.stillNeutral,
      count: neutral.length,
      featuredNames: neutral.slice(0, 4).map((r) => r.name),
    },
  ];
}

export function filterRoles(
  roles: RoleDefinition[],
  { faction = 'all', tier = 'all', query = '' }: RoleFilterParams
): RoleDefinition[] {
  const normalized = query.trim().toLowerCase();
  return roles.filter((role) => {
    if (faction !== 'all' && role.faction !== faction) return false;
    if (tier !== 'all' && role.tier !== tier) return false;
    if (!normalized) return true;
    return (
      role.name.toLowerCase().includes(normalized) ||
      role.tagline.toLowerCase().includes(normalized) ||
      role.ability.toLowerCase().includes(normalized) ||
      role.howToBluff.toLowerCase().includes(normalized) ||
      role.faction.toLowerCase().includes(normalized)
    );
  });
}

const SPOTLIGHT_ORDER: Record<Faction | 'all', readonly RoleId[]> = {
  all: ['detective', 'godfather', 'jester'],
  town: ['detective', 'doctor', 'jailer'],
  syndicate: ['godfather', 'poisoner', 'consigliere'],
  neutral: ['jester', 'arsonist', 'serial_killer'],
};

export function getSpotlightRoles(
  roles: RoleDefinition[] = ROLE_LIST,
  faction: Faction | 'all' = 'all'
): RoleDefinition[] {
  const pool = faction === 'all' ? roles : roles.filter((r) => r.faction === faction);
  const preferred = SPOTLIGHT_ORDER[faction];
  const picked: RoleDefinition[] = [];
  const seen = new Set<string>();

  for (const id of preferred) {
    const match = pool.find((r) => r.id === id);
    if (match && !seen.has(match.id)) {
      picked.push(match);
      seen.add(match.id);
    }
  }

  for (const role of pool) {
    if (picked.length >= 3) break;
    if (!seen.has(role.id)) {
      picked.push(role);
      seen.add(role.id);
    }
  }

  return picked;
}

export function drawNextRandomRole(
  roles: RoleDefinition[],
  currentRoleId: RoleId | null,
  rng: () => number = Math.random
): RoleDefinition {
  if (roles.length === 0) {
    return getRoleDef('godfather');
  }
  if (roles.length === 1) {
    return roles[0] ?? getRoleDef('godfather');
  }
  const pool = currentRoleId ? roles.filter((r) => r.id !== currentRoleId) : roles;
  const source = pool.length > 0 ? pool : roles;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * source.length);
  return source[idx] ?? getRoleDef('godfather');
}

export interface NoirEnvelopeDossier {
  caseCode: string;
  courierStamp: string;
  cynicalMaxims: [string, string];
  burnNotice: string;
  alibiInstruction: string;
  counterWarning: string;
  deadDropLocation: string;
  payoffSum: string;
  threatVerdict: string;
  riskTag: string;
  ransomCutoutWords: [string, string, string, string];
  polaroidCaption: string;
  greasePencilNote: string;
  matchbookWarning: string;
}

const FACTION_CYNICAL_MAXIMS: Record<Faction, [string, string]> = {
  syndicate: [
    'Smile when they pour the rye. Your alibi is already paid for in blood.',
    'Everyone at this table wants a savior. Pour them a drink and pick your mark.',
  ],
  town: [
    'Trust no handshake after midnight. Three smiles at this table are already rehearsing your eulogy.',
    'A clean conscience will not stop a blade in the corridor. Keep your notes locked and your back to the wall.',
  ],
  neutral: [
    'Let the righteous and the wicked bleed each other dry. You only need the ashes.',
    'Loyalty is an expensive habit. Sell yours to whichever side is losing by dawn.',
  ],
};

const FACTION_RANSOM_CUTOUTS: Record<Faction, [string, string, string, string]> = {
  syndicate: ['NO', 'PRECINCT', 'SELL YOUR', 'ALIBI'],
  town: ['TRUST', 'NO SMILE', 'GUARD THE', 'BALLOT'],
  neutral: ['BURN', 'BOTH SIDES', 'TAKE THE', 'ASHES'],
};

const DEAD_DROP_LOCATIONS = [
  'ROOM 404 · COATROOM LOCKER',
  'BOOTH 7 · UNDER THE ASHTRAY',
  'CELLAR DOOR · BEHIND THE RYE CRATE',
  'WEST CORRIDOR · TELEPHONE NICHE',
  'MEZZANINE · VELVET CURTAIN HEM',
  'BACK ALLEY · SERVICE DUMBWAITER',
] as const;

export function getNoirEnvelopeDossier(role: RoleDefinition): NoirEnvelopeDossier {
  const idx = Math.max(1, ROLE_LIST.findIndex((r) => r.id === role.id) + 1);
  const codeNum = String(idx * 17 + 104).padStart(4, '0');
  const prefix =
    role.faction === 'syndicate'
      ? 'SYN-BLACK'
      : role.faction === 'town'
      ? 'TWN-WATCH'
      : 'NTR-ROGUE';

  const courierStamp =
    role.faction === 'syndicate'
      ? 'WET WORK · BLOOD CONTRACT'
      : role.faction === 'town'
      ? 'MIDNIGHT SUBPOENA · EYES ONLY'
      : 'ROGUE WARRANT · NO ALLEGIANCE';

  const riskTag =
    role.tier === 3
      ? 'LETHAL EXPOSURE · TIER III'
      : role.tier === 2
      ? 'MARKED TARGET · TIER II'
      : 'DEEP COVER · TIER I';

  const threatVerdict =
    role.faction === 'syndicate'
      ? 'ACCOMPLICE IN THE DARK'
      : role.faction === 'town'
      ? 'EXPENDABLE WITNESS'
      : 'UNBOUGHT WILDCARD';

  const payoffSum =
    role.faction === 'syndicate'
      ? 'BLOOD OATH · NO RECEIPT'
      : role.faction === 'town'
      ? 'ONE BULLET · ZERO BACKUP'
      : 'WINNER TAKES THE ASHES';

  const deadDropLocation =
    DEAD_DROP_LOCATIONS[idx % DEAD_DROP_LOCATIONS.length] ??
    DEAD_DROP_LOCATIONS[0];

  const burnNotice =
    role.faction === 'syndicate'
      ? 'Memorize your accomplice signal, strike the matchbook on release, and look mournful when the first chair turns up cold.'
      : role.faction === 'town'
      ? 'Memorize your cover story before the match flares. If the table smells your badge before sunrise, you will never reach the ballot.'
      : 'You owe nothing to the badge or the signet ring. Memorize your angle and let the matchbook eat the evidence.';

  const polaroidCaption = `EXHIBIT ${String.fromCharCode(65 + (idx % 6))}-${codeNum} · ${role.name.toUpperCase()}`;

  const greasePencilNote =
    role.faction === 'syndicate'
      ? 'ALIBI BOUGHT · WATCH THE HANDS'
      : role.faction === 'town'
      ? 'MARKED WITNESS · DO NOT EXPOSE'
      : 'LONE OPERATOR · NO LOYALTY';

  const matchbookWarning =
    'CLOSE COVER BEFORE STRIKING · RELEASE HOLD TO TORCH EVIDENCE';

  return {
    caseCode: `${prefix} · NO. ${codeNum}`,
    courierStamp,
    cynicalMaxims: FACTION_CYNICAL_MAXIMS[role.faction],
    burnNotice,
    alibiInstruction: role.howToBluff,
    counterWarning: role.howToCounter,
    deadDropLocation,
    payoffSum,
    threatVerdict,
    riskTag,
    ransomCutoutWords: FACTION_RANSOM_CUTOUTS[role.faction],
    polaroidCaption,
    greasePencilNote,
    matchbookWarning,
  };
}

export function sanitizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
}

export function isValidRoomCode(raw: string): boolean {
  return /^[A-Z0-9]{4}$/.test(sanitizeRoomCode(raw));
}

export function composeLandingPreviewScript(
  playerCount: number,
  vibe: ScriptVibe,
  seed: number
): {
  script: ComposedScript;
  counts: { town: number; syndicate: number; neutral: number };
  storyTitle: string;
  openingHook: string;
} {
  const clamped = Math.max(4, Math.min(20, Math.round(playerCount)));
  const script = composeBalancedScript({
    playerCount: clamped,
    vibe,
    settings: DEFAULT_SETTINGS,
    seed,
  });

  let town = 0;
  let syndicate = 0;
  let neutral = 0;
  for (const roleId of script.roles) {
    const f = getRoleDef(roleId).faction;
    if (f === 'town') town += 1;
    else if (f === 'syndicate') syndicate += 1;
    else neutral += 1;
  }

  const story = buildScriptStory(script.roles, vibe, DEFAULT_SETTINGS);

  return {
    script,
    counts: { town, syndicate, neutral },
    storyTitle: story.episodeTitle,
    openingHook: story.openingHook,
  };
}

export function buildSampleGazetteEditions(roles: RoleDefinition[] = ROLE_LIST): GazetteEdition[] {
  const has = (id: RoleId) => roles.some((r) => r.id === id);
  const editions: GazetteEdition[] = [
    {
      issueNumber: 'NO. 047 · DAWN EDITION',
      dateline: 'FIRST LIGHT · RAIN OVER THE VELVET TABLE',
      headline: 'SEAT FOUR FOUND COLD: CRIME SCENE SCRUBBED CLEAN',
      subhead:
        'No calling card left on the mahogany. Night staff report footsteps outside Room 4 before sunrise.',
      verdictStamp: has('janitor') ? 'CLEANED BY JANITOR' : 'SYNDICATE CONTRACT',
      stampTone: 'crimson',
      leadParagraph:
        'Guests assembled in the velvet lounge at first light to discover an empty armchair and an untouched tumbler of rye. Every document inside the victim’s coat pocket vanished before the morning bell.',
      coronerNote:
        'CORONER LEDGER: True affiliation withheld from public record. Only a Medium or the Syndicate’s own fixer knows what seat four truly carried.',
      suspectWhisper:
        'MIDNIGHT RUMOR: Two guests claimed to have stayed indoors all night, yet mud stained the marble threshold beside the Detective’s suite.',
      plateSrc: NOIR_ART_ASSETS.actDawn,
      featuredRoles: ['Godfather', 'Janitor', 'Detective', 'Lookout'],
    },
    {
      issueNumber: 'NO. 048 · EXTRA EDITION',
      dateline: 'MORNING EXTRA · QUIET HALLS, SHAKEN ALIBIS',
      headline: 'NO BODY FOUND AT DAWN: SOMEONE CHEATED THE BLADE',
      subhead:
        'A single splintered chair in the west corridor hints at an interrupted ambush before sunrise.',
      verdictStamp: 'PROTECTED · SAVED',
      stampTone: 'sapphire',
      leadParagraph:
        'Against all odds, every guest answered the morning roll call. A hurried medical kit left beside the velvet drapes suggests a razor-close rescue, or a killer who struck an armored target.',
      coronerNote:
        'FORENSIC NOTE: Check whether a Doctor spent their self-save, a Survivor burned a vest, or the Godfather absorbed a midnight Vigilante round.',
      suspectWhisper:
        'MIDNIGHT RUMOR: Seat nine refuses to explain why the Bailiff’s brass whistle was heard echoing from the cellar at midnight.',
      plateSrc: NOIR_ART_ASSETS.actMidnight,
      featuredRoles: ['Doctor', 'Bodyguard', 'Vigilante', 'Survivor'],
    },
    {
      issueNumber: 'NO. 049 · LATE BREAKING',
      dateline: 'SPECIAL EDITION · SMOKE IN THE COATROOM',
      headline: 'THREE SEATS IGNITED AT ONCE: THE MANOR BURNS',
      subhead:
        'Kerosene traces found beneath three velvet cushions; both Town and Syndicate lose key voices before breakfast.',
      verdictStamp: has('arsonist') ? 'TIER II IGNITION' : 'DOUBLE CASUALTY',
      stampTone: 'brass',
      leadParagraph:
        'While Town debated Syndicate suspects yesterday afternoon, a lone hand worked quietly in the coatroom. By dawn, three dossiers had turned to ash, piercing even basic bedside protection.',
      coronerNote:
        'CORONER LEDGER: Tier 2 ignition bypassed standard shields. Remaining survivors face immediate voting parity unless the Magistrate steps forward.',
      suspectWhisper:
        'MIDNIGHT RUMOR: A single struck matchbook was recovered beneath the brass chandelier, bearing no Syndicate crest at all.',
      plateSrc: NOIR_ART_ASSETS.stillNeutral,
      featuredRoles: ['Arsonist', 'Magistrate', 'Tracker', 'Sheriff'],
    },
  ];

  return editions;
}
