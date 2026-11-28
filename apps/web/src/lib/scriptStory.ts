import {
  getRoleDef,
  type GameSettings,
  type RoleId,
  type ScriptVibe,
} from '@velvet/engine';

export interface StoryTwist {
  tag: string;
  tone: 'crimson' | 'gold' | 'sapphire' | 'emerald';
  title: string;
  narrative: string;
}

export interface ScriptStory {
  episodeTitle: string;
  openingHook: string;
  twists: StoryTwist[];
  closingStakes: string;
}

const VIBE_TITLES: Record<ScriptVibe, string> = {
  classic_noir: 'VELVET & ALIBIS',
  smoke_and_mirrors: 'GLASSES OF POISON & MIRRORS',
  bloodbath: 'MIDNIGHT RECKONING',
  chaos_and_wildcards: 'THE MASQUERADE UNRAVELS',
};

export function buildScriptStory(
  roles: RoleId[],
  vibe: ScriptVibe,
  settings: GameSettings
): ScriptStory {
  const has = (id: RoleId) => roles.includes(id);
  const countFaction = (faction: 'town' | 'syndicate' | 'neutral') =>
    roles.filter((r) => getRoleDef(r).faction === faction).length;

  const total = roles.length;
  const syndCount = countFaction('syndicate');
  const neutralCount = countFaction('neutral');

  const openingHook =
    neutralCount > 0
      ? `Behind closed velvet curtains, ${total} guests take their seats. ${syndCount} wear the Syndicate's hidden signet, ${neutralCount} answer to no one at all—and every smile across the table could be a cover story.`
      : `Behind closed velvet curtains, ${total} guests gather in candlelight. Somewhere in the room, ${syndCount} Syndicate conspirators are already picking their first target—while everyone else tries to read the lies before dawn.`;

  const twists: StoryTwist[] = [];

  // 1. Syndicate Deception & Mastermind twists
  if (has('godfather') && (has('detective') || has('sheriff'))) {
    twists.push({
      tag: 'False Clearance',
      tone: 'crimson',
      title: 'The Untouchable Mastermind',
      narrative:
        'The Godfather looks completely innocent to night investigators. One confident "they checked out clean!" at breakfast could hand the Syndicate the entire room.',
    });
  }

  if (has('poisoner')) {
    twists.push({
      tag: 'Twisted Clues',
      tone: 'crimson',
      title: 'A Poisoned Lead at Dawn',
      narrative:
        'The Poisoner can slip a drop into a guest’s glass—quietly inverting an investigator’s clue or dulling a protector’s hands, turning Town’s sharpest voice into an unwitting decoy.',
    });
  }

  if (has('janitor')) {
    twists.push({
      tag: 'Stolen Identity',
      tone: 'crimson',
      title: 'A Body With No Name',
      narrative:
        'When the Janitor scrubs a crime scene clean, the morning paper hides the victim’s role—giving the Syndicate a dead guest’s identity to claim as their own.',
    });
  }

  if (has('framer') || has('consort') || has('blackmailer')) {
    const actor = has('framer') ? 'Framer' : has('blackmailer') ? 'Blackmailer' : 'Consort';
    twists.push({
      tag: 'Sabotage',
      tone: 'crimson',
      title:
        actor === 'Framer'
          ? 'Planting Dirty Evidence'
          : actor === 'Blackmailer'
          ? 'Silenced Before the Vote'
          : 'A Distraction in the Dark',
      narrative:
        actor === 'Framer'
          ? 'The Framer can rig an innocent guest to look guilty overnight, baiting Town into lynching one of their own.'
          : actor === 'Blackmailer'
          ? 'Someone wakes up gagged and unable to defend themselves—forcing the table to guess whether they were silenced for knowing too much.'
          : 'The Consort locks a key player out of their night move, leaving Town wondering why a crucial clue or save never happened.',
    });
  }

  if (has('sleeper_agent')) {
    twists.push({
      tag: 'Blind Cell',
      tone: 'crimson',
      title: 'The Sleeper Awakens',
      narrative:
        'A hidden Syndicate operative starts completely in the dark—even their own allies could accidentally target them until the moment they awaken.',
    });
  }

  // 2. Town Heroics & Counter-plays
  if (has('doctor') || has('bodyguard') || has('back_alley_doc')) {
    twists.push({
      tag: 'Midnight Save',
      tone: 'emerald',
      title: 'A Razor-Close Rescue',
      narrative: has('bodyguard')
        ? 'If the Bodyguard reads the Syndicate’s target right, an ambush erupts in the hallway—stopping the hit cold and taking the attacker down too.'
        : 'One sharp read from the Doctor turns a lethal midnight contract into an eerie quiet morning—and suddenly everyone asks who was saved.',
    });
  }

  if (has('detective') || has('lookout') || has('tracker') || has('sheriff')) {
    twists.push({
      tag: 'Paper Trail',
      tone: 'sapphire',
      title: 'Caught in the Hallway',
      narrative:
        has('lookout') || has('tracker')
          ? 'Footsteps don’t lie—a Lookout or Tracker catching someone outside a victim’s door can blow a rock-solid alibi wide open by sunrise.'
          : 'Quiet night investigations build a web of evidence—the real thrill is deciding when to reveal your clues before the Syndicate silences you.',
    });
  }

  if (has('deluded')) {
    twists.push({
      tag: 'Mirage',
      tone: 'gold',
      title: 'The Confident Mirage',
      narrative:
        'One guest believes they hold real power—and will swear by clues that are completely untrue until the table unravels the illusion.',
    });
  }

  if (has('fixer') || has('puppeteer')) {
    twists.push({
      tag: 'Swapped Rooms',
      tone: 'gold',
      title: 'Nothing Lands Where Expected',
      narrative:
        'Under cover of darkness, targets get swapped or redirected—an assassin’s blade or a detective’s gaze could hit a completely different seat.',
    });
  }

  // 3. Daytime Shockers & Lone Wildcards
  if (has('jester') || has('executioner')) {
    twists.push({
      tag: 'Wildcard Trap',
      tone: 'gold',
      title: has('jester') ? 'The Smile on the Gallows' : 'A Personal Vendetta',
      narrative: has('jester')
        ? 'The Jester wants you to suspect them. Vote them out in a rush and they walk away laughing—dragging a guilty voter down with them.'
        : 'The Executioner is quietly steering the table toward one specific innocent guest. Trust the loudest accuser at your own risk.',
    });
  }

  if (has('serial_killer') || has('arsonist')) {
    twists.push({
      tag: 'Lone Predator',
      tone: 'crimson',
      title: has('arsonist') ? 'Gasoline & a Single Match' : 'A Second Blade in the Dark',
      narrative: has('arsonist')
        ? 'While Town and Syndicate trade accusations, the Arsonist quietly douses seats night after night—waiting for one catastrophic ignition.'
        : 'Not every body belongs to the Syndicate. A Serial Killer hunts alone in the dark, turning even a quiet night into a double headline.',
    });
  }

  if (has('magistrate') || has('prosecutor') || has('vigilante') || has('veteran')) {
    twists.push({
      tag: 'High Stakes',
      tone: 'sapphire',
      title: 'One Bold Call Flips the Table',
      narrative: has('magistrate')
        ? 'At any tense vote, the Magistrate can slam the gavel and reveal their badge—multiplying their vote or overruling a fatal execution.'
        : has('prosecutor')
        ? 'The Prosecutor can point across the room in broad daylight and name a suspect’s exact role—get it right and they fall instantly; miss, and the Prosecutor pays the price.'
        : 'Town isn’t helpless at night—a Vigilante shot or Veteran alert can eliminate a Syndicate threat in one stroke, or misfire catastrophically on an ally.',
    });
  }

  // Fallback classic tension if minimal cast
  if (twists.length < 3) {
    twists.push({
      tag: 'Table Tension',
      tone: 'gold',
      title: 'Every Vote Leaves a Footprint',
      narrative:
        'With few places to hide, hesitation during nominations and last-second vote switches become the loudest clues in the room.',
    });
  }

  const closingStakes =
    settings.syndicateProtocol.coordinationTier === 'blind'
      ? 'With Syndicate cells operating blind, paranoia cuts both ways—nobody knows who truly has their back until the final gavel falls.'
      : 'Every night reshapes the room; survive the dark, read the morning headlines, and choose carefully who you trust before the lights go out again.';

  return {
    episodeTitle: VIBE_TITLES[vibe],
    openingHook,
    twists: twists.slice(0, 4),
    closingStakes,
  };
}
