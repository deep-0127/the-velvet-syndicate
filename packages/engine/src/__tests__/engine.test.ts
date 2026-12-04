import { describe, expect, it } from 'vitest';
import {
  advanceToNight,
  composeBalancedScript,
  createInitialGameState,
  DEFAULT_SETTINGS,
  evaluateConsigliereResult,
  evaluateDetectiveResult,
  evaluateSheriffResult,
  evaluateWhisperSenseCount,
  evaluateWinCondition,
  executeProsecutorCallout,
  getMinimumCitizens,
  getSyndicateCap,
  mergeSettings,
  rematchGame,
  resolveDayVote,
  resolveFinalContract,
  resolveNightPhase,
  restartSameRoles,
  revealMagistrate,
  rewindNight,
  ROLE_LIST,
  startNewScript,
  submitNightPhase,
  undoLastAction,
  type GameSettings,
  type PlayerState,
  type RoleId,
} from '../index';

function makeGame(roles: RoleId[], settings?: GameSettings) {
  const names = roles.map((_, i) => `Player ${i + 1}`);
  const state = createInitialGameState({
    playerNames: names,
    roles,
    settings: settings ?? structuredClone(DEFAULT_SETTINGS),
    seed: 42,
    preserveRoleOrder: true,
  });
  return advanceToNight(state);
}

function getPlayer(players: PlayerState[], idx: number): PlayerState {
  return players[idx]!;
}

describe('Role Compendium', () => {
  it('1. contains all 3 tiers of IP-safe roles with Codex metadata', () => {
    expect(ROLE_LIST.length).toBeGreaterThanOrEqual(39);
    for (const r of ROLE_LIST) {
      expect(r.name.length).toBeGreaterThan(0);
      expect(r.ability.length).toBeGreaterThan(10);
      expect(r.edgeCases.length).toBeGreaterThan(0);
      expect(r.howToBluff.length).toBeGreaterThan(5);
      expect(r.howToCounter.length).toBeGreaterThan(5);
    }
  });
});

describe('Investigation & Alignment Truth Matrix (Section 4B)', () => {
  const base = makeGame([
    'citizen',
    'miller',
    'mafioso',
    'godfather',
    'sleeper_agent',
    'serial_killer',
    'arsonist',
    'jester',
    'survivor',
  ]);

  it('2. Citizen reads Innocent to Detective and Not Suspicious to Sheriff', () => {
    const p = getPlayer(base.players, 0);
    expect(evaluateDetectiveResult(p, base.settings, false)).toBe('Innocent');
    expect(evaluateSheriffResult(p, base.settings, false)).toBe('Not Suspicious');
  });

  it('3. Miller falsely reads Mafia to Detective and Suspicious to Sheriff, but exact to Consigliere', () => {
    const p = getPlayer(base.players, 1);
    expect(evaluateDetectiveResult(p, base.settings, false)).toBe('Mafia');
    expect(evaluateSheriffResult(p, base.settings, false)).toBe('Suspicious');
    expect(evaluateConsigliereResult(p)).toBe('miller');
  });

  it('4. Godfather appears Innocent when godfatherAppearsInnocent is ON, Mafia when OFF', () => {
    const gf = getPlayer(base.players, 3);
    expect(evaluateDetectiveResult(gf, base.settings, false)).toBe('Innocent');
    expect(evaluateSheriffResult(gf, base.settings, false)).toBe('Not Suspicious');
    const exposedSettings = mergeSettings({ syndicateProtocol: { godfatherAppearsInnocent: false } });
    expect(evaluateDetectiveResult(gf, exposedSettings, false)).toBe('Mafia');
    expect(evaluateSheriffResult(gf, exposedSettings, false)).toBe('Suspicious');
  });

  it('5. Sleeper Agent ALWAYS reads Innocent/Not Suspicious even when Godfather is exposed', () => {
    const sleeper = getPlayer(base.players, 4);
    const exposedSettings = mergeSettings({ syndicateProtocol: { godfatherAppearsInnocent: false } });
    expect(evaluateDetectiveResult(sleeper, exposedSettings, false)).toBe('Innocent');
    expect(evaluateSheriffResult(sleeper, exposedSettings, false)).toBe('Not Suspicious');
  });

  it('6. Serial Killer and Arsonist read Innocent to Detective but Suspicious to Sheriff', () => {
    const sk = getPlayer(base.players, 5);
    const arso = getPlayer(base.players, 6);
    expect(evaluateDetectiveResult(sk, base.settings, false)).toBe('Innocent');
    expect(evaluateSheriffResult(sk, base.settings, false)).toBe('Suspicious');
    expect(evaluateDetectiveResult(arso, base.settings, false)).toBe('Innocent');
    expect(evaluateSheriffResult(arso, base.settings, false)).toBe('Suspicious');
  });

  it('7. Framed target reads Mafia/Suspicious tonight only, Consigliere unaffected', () => {
    const citizen = { ...getPlayer(base.players, 0), framedThisNight: true };
    expect(evaluateDetectiveResult(citizen, base.settings, false)).toBe('Mafia');
    expect(evaluateSheriffResult(citizen, base.settings, false)).toBe('Suspicious');
    expect(evaluateConsigliereResult(citizen)).toBe('citizen');
  });

  it('8. Poisoned or Deluded Detective/Sheriff receives inverted result', () => {
    const mafioso = getPlayer(base.players, 2);
    const citizen = getPlayer(base.players, 0);
    expect(evaluateDetectiveResult(mafioso, base.settings, true)).toBe('Innocent');
    expect(evaluateDetectiveResult(citizen, base.settings, true)).toBe('Mafia');
    expect(evaluateSheriffResult(mafioso, base.settings, true)).toBe('Not Suspicious');
  });
});

describe('6-Stage Night Resolution Priority Stack (Section 4C)', () => {
  it('9. Stage 1: Jailer blocks target action AND grants Tier 2 Defense against Arsonist Ignite', () => {
    const g = makeGame(['jailer', 'arsonist', 'citizen', 'mafioso']);
    g.players[2]!.doused = true;
    const { players } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'jail', targetId: 'p-3' },
        { actorId: 'p-2', type: 'arsonist_ignite' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[2]!.alive).toBe(true);
  });

  it('10. Stage 1: Poisoner silently breaks Doctor heal so Mafia kill succeeds', () => {
    const g = makeGame(['poisoner', 'doctor', 'mafioso', 'citizen']);
    const { players } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'poison', targetId: 'p-2' },
        { actorId: 'p-2', type: 'protect', targetId: 'p-4' },
        { actorId: 'p-3', type: 'mafia_kill', targetId: 'p-4' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[3]!.alive).toBe(false);
  });

  it('11. Stage 1: Poisoned Detective receives inverted alignment without block warning', () => {
    const g = makeGame(['poisoner', 'detective', 'mafioso', 'citizen']);
    const { output } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'poison', targetId: 'p-2' },
        { actorId: 'p-2', type: 'detective_investigate', targetId: 'p-3' },
      ],
      g.settings,
      1,
      null
    );
    const report = output.events.find((e) => e.recipientIds?.includes('p-2'));
    expect(report?.message).toContain('Innocent');
  });

  it('12. Stage 1: Escort roleblocks Mafioso and stops Mafia kill', () => {
    const g = makeGame(['escort', 'mafioso', 'citizen', 'citizen']);
    const { players } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'roleblock', targetId: 'p-2' },
        { actorId: 'p-2', type: 'mafia_kill', targetId: 'p-3' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[2]!.alive).toBe(true);
  });

  it('13. Stage 1: Roleblocking a Serial Killer triggers SK counter-kill on Escort/Consort', () => {
    const g = makeGame(['escort', 'serial_killer', 'citizen', 'mafioso']);
    const { players } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'roleblock', targetId: 'p-2' },
        { actorId: 'p-2', type: 'serial_killer_stab', targetId: 'p-3' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[0]!.alive).toBe(false); // Escort counter-killed
    expect(players[2]!.alive).toBe(false); // SK still acted (roleblock-immune)
  });

  it('14. Stage 2: Fixer swaps two houses so Mafia kill targeting A hits B instead', () => {
    const g = makeGame(['fixer', 'mafioso', 'citizen', 'detective']);
    const { players } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'swap', targetId: 'p-3', secondaryTargetId: 'p-4' },
        { actorId: 'p-2', type: 'mafia_kill', targetId: 'p-3' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[2]!.alive).toBe(true); // Citizen spared
    expect(players[3]!.alive).toBe(false); // Detective hit instead
  });

  it('15. Stage 2: Puppeteer redirects Vigilante shot onto another player', () => {
    const g = makeGame(['puppeteer', 'vigilante', 'mafioso', 'citizen']);
    const { players } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'redirect', targetId: 'p-2', secondaryTargetId: 'p-4' },
        { actorId: 'p-2', type: 'vigilante_shoot', targetId: 'p-3' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[2]!.alive).toBe(true);
    expect(players[3]!.alive).toBe(false);
    expect(players[1]!.vigilanteGuiltPending).toBe(true);
  });

  it('16. Stage 2: Janitor cleans a killed target, hiding public role and sending intel to Syndicate', () => {
    const g = makeGame(['janitor', 'mafioso', 'detective', 'citizen']);
    const { players, output } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'clean', targetId: 'p-3' },
        { actorId: 'p-2', type: 'mafia_kill', targetId: 'p-3' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[2]!.alive).toBe(false);
    expect(players[2]!.cleanedByJanitor).toBe(true);
    expect(players[2]!.revealedRole).toBeNull();
    const syndicateEvt = output.events.find((e) => e.visibility === 'syndicate');
    expect(syndicateEvt?.message).toContain('Detective');
  });

  it('17. Stage 3: Veteran on Alert gains Tier 2 Defense and kills ALL physical visitors (Town & Mafia)', () => {
    const g = makeGame(['veteran', 'mafioso', 'doctor', 'detective']);
    const { players } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'alert' },
        { actorId: 'p-2', type: 'mafia_kill', targetId: 'p-1' },
        { actorId: 'p-3', type: 'protect', targetId: 'p-1' },
        { actorId: 'p-4', type: 'detective_investigate', targetId: 'p-1' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[0]!.alive).toBe(true);
    expect(players[1]!.alive).toBe(false);
    expect(players[2]!.alive).toBe(false);
    expect(players[3]!.alive).toBe(false);
    expect(players[0]!.alertsRemaining).toBe(2);
  });

  it('18. Stage 3: Doctor self-protect cap (1 by default) and consecutive target ban are enforced', () => {
    const g = makeGame(['doctor', 'mafioso', 'citizen', 'citizen']);
    // Night 1: Doctor protects self -> succeeds
    const n1 = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'protect', targetId: 'p-1' },
        { actorId: 'p-2', type: 'mafia_kill', targetId: 'p-1' },
      ],
      g.settings,
      1,
      null
    );
    expect(n1.players[0]!.alive).toBe(true);
    expect(n1.players[0]!.selfProtectCount).toBe(1);

    // Night 2: Doctor tries to protect self again -> blocked by cap + consecutive ban -> dies
    const n2 = resolveNightPhase(
      n1.players,
      [
        { actorId: 'p-1', type: 'protect', targetId: 'p-1' },
        { actorId: 'p-2', type: 'mafia_kill', targetId: 'p-1' },
      ],
      g.settings,
      2,
      null
    );
    expect(n2.players[0]!.alive).toBe(false);
  });

  it('19. Stage 3: Doctor cannot protect a revealed Magistrate', () => {
    let g = makeGame(['doctor', 'magistrate', 'mafioso', 'citizen']);
    g = revealMagistrate(g, 'p-2');
    const { players } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'protect', targetId: 'p-2' },
        { actorId: 'p-3', type: 'mafia_kill', targetId: 'p-2' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[1]!.alive).toBe(false);
  });

  it('20. Stage 3: Bodyguard intercepts physical attack, dies, and Tier 2 counter-kills Godfather', () => {
    const g = makeGame(['bodyguard', 'godfather', 'citizen', 'detective']);
    const { players } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'bodyguard', targetId: 'p-3' },
        { actorId: 'p-2', type: 'mafia_kill', targetId: 'p-3' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[2]!.alive).toBe(true); // Citizen saved
    expect(players[0]!.alive).toBe(false); // Bodyguard dies
    expect(players[1]!.alive).toBe(false); // Godfather counter-killed despite Tier 1 passive defense!
  });

  it('21. Stage 3: Survivor Vest stops Tier 1 Mafia kill but fails against Tier 2 Arsonist Ignite', () => {
    const g = makeGame(['survivor', 'mafioso', 'arsonist', 'citizen']);
    const n1 = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'vest' },
        { actorId: 'p-2', type: 'mafia_kill', targetId: 'p-1' },
        { actorId: 'p-3', type: 'arsonist_douse', targetId: 'p-1' },
      ],
      g.settings,
      1,
      null
    );
    expect(n1.players[0]!.alive).toBe(true);
    expect(n1.players[0]!.doused).toBe(true);

    const n2 = resolveNightPhase(
      n1.players,
      [
        { actorId: 'p-1', type: 'vest' },
        { actorId: 'p-3', type: 'arsonist_ignite' },
      ],
      g.settings,
      2,
      null
    );
    expect(n2.players[0]!.alive).toBe(false);
  });

  it('22. Stage 4: Mafia physical-visitor priority insulates Godfather from Lookout while Mafioso lives', () => {
    const g = makeGame(['godfather', 'mafioso', 'lookout', 'citizen']);
    const { output } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'mafia_kill', targetId: 'p-4' },
        { actorId: 'p-3', type: 'lookout_watch', targetId: 'p-4' },
      ],
      g.settings,
      1,
      null
    );
    const loReport = output.events.find((e) => e.recipientIds?.includes('p-3'));
    expect(loReport?.message).toContain('Player 2'); // Mafioso visited
    expect(loReport?.message).not.toContain('Player 1'); // Godfather stayed clean
  });

  it('23. Stage 4: Vigilante shooting Town dies of Tier 3 Unstoppable Guilt next night even if healed/jailed', () => {
    const g = makeGame(['vigilante', 'citizen', 'doctor', 'mafioso']);
    const n1 = resolveNightPhase(
      g.players,
      [{ actorId: 'p-1', type: 'vigilante_shoot', targetId: 'p-2' }],
      g.settings,
      1,
      null
    );
    expect(n1.players[1]!.alive).toBe(false);
    expect(n1.players[0]!.vigilanteGuiltPending).toBe(true);

    const n2 = resolveNightPhase(
      n1.players,
      [{ actorId: 'p-3', type: 'protect', targetId: 'p-1' }],
      g.settings,
      2,
      null
    );
    expect(n2.players[0]!.alive).toBe(false);
  });

  it('24. Stage 4: Jester Haunt (Tier 3 Unstoppable) kills Guilty voter through Doctor & Godfather defense', () => {
    let g = makeGame(['jester', 'godfather', 'doctor', 'citizen', 'detective']);
    g = resolveDayVote(g, {
      nominatorId: 'p-2',
      nomineeId: 'p-1',
      votes: { 'p-2': 'guilty', 'p-4': 'guilty', 'p-5': 'innocent' },
    });
    expect(g.players[0]!.jesterWon).toBe(true);
    expect(g.players[0]!.jesterHauntPending).toBe(true);

    const n2 = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'jester_haunt', targetId: 'p-2' },
        { actorId: 'p-3', type: 'protect', targetId: 'p-2' },
      ],
      g.settings,
      2,
      'p-1'
    );
    expect(n2.players[1]!.alive).toBe(false);
  });

  it('25. Stage 5: Deluded Doctor silently fails heal & Deluded Tracker falsely sees stayed home', () => {
    const g = makeGame(['deluded', 'deluded', 'mafioso', 'citizen']);
    g.players[0]!.perceivedRole = 'doctor';
    g.players[1]!.perceivedRole = 'tracker';

    const { players, output } = resolveNightPhase(
      g.players,
      [
        { actorId: 'p-1', type: 'protect', targetId: 'p-4' },
        { actorId: 'p-2', type: 'tracker_follow', targetId: 'p-3' },
        { actorId: 'p-3', type: 'mafia_kill', targetId: 'p-4' },
      ],
      g.settings,
      1,
      null
    );
    expect(players[3]!.alive).toBe(false); // Deluded Doctor heal failed
    const trackerEvt = output.events.find((e) => e.recipientIds?.includes('p-2'));
    expect(trackerEvt?.message).toContain('stayed home');
  });

  it('26. Stage 5: Whisper-Sense counts living circular neighbors and shifts when a neighbor dies', () => {
    const g = makeGame(['mafioso', 'whisper_sense', 'citizen', 'godfather']);
    // Living circular neighbors of p-2 (seat 1) are p-1 (mafioso) and p-3 (citizen) => 1
    expect(evaluateWhisperSenseCount(g.players, 'p-2', false)).toBe(1);
    // Kill p-3 (citizen) -> new right neighbor wraps to p-4 (godfather) => 2!
    g.players[2]!.alive = false;
    expect(evaluateWhisperSenseCount(g.players, 'p-2', false)).toBe(2);
  });

  it('27. Stage 5: Informant receives Night 1 pair (1 Mafia + 1 Town)', () => {
    const g = makeGame(['informant', 'mafioso', 'citizen', 'doctor']);
    const { output } = resolveNightPhase(g.players, [], g.settings, 1, null);
    const infEvt = output.events.find((e) => e.recipientIds?.includes('p-1'));
    expect(infEvt?.title).toContain('Informant');
    expect(infEvt?.message).toContain('Player 2');
  });

  it('28. Stage 5: Coroner learns true role of previous Day executed player even if Reveal Role on Death is OFF', () => {
    const settings = mergeSettings({ dayVotingAndWin: { revealRoleOnDeath: false } });
    let g = makeGame(['coroner', 'framer', 'mafioso', 'citizen', 'doctor'], settings);
    g = resolveDayVote(g, {
      nominatorId: 'p-1',
      nomineeId: 'p-2',
      votes: { 'p-1': 'guilty', 'p-4': 'guilty', 'p-5': 'guilty' },
    });
    expect(g.players[1]!.revealedRole).toBeNull();
    const { output } = resolveNightPhase(
      g.players,
      [{ actorId: 'p-1', type: 'coroner_autopsy' }],
      g.settings,
      2,
      g.lastExecutedPlayerId
    );
    const corEvt = output.events.find((e) => e.recipientIds?.includes('p-1'));
    expect(corEvt?.message).toContain('Framer');
  });

  it('29. Stage 5: Amnesiac can remember uncleaned dead role but cannot remember Janitor-cleaned role', () => {
    const g = makeGame(['amnesiac', 'detective', 'doctor', 'mafioso']);
    g.players[1]!.alive = false;
    g.players[1]!.cleanedByJanitor = true;
    g.players[2]!.alive = false;

    const r1 = resolveNightPhase(
      g.players,
      [{ actorId: 'p-1', type: 'amnesiac_remember', targetId: 'p-2' }],
      g.settings,
      2,
      null
    );
    expect(r1.players[0]!.role).toBe('amnesiac'); // Cleaned cannot be remembered

    const r2 = resolveNightPhase(
      g.players,
      [{ actorId: 'p-1', type: 'amnesiac_remember', targetId: 'p-3' }],
      g.settings,
      2,
      null
    );
    expect(r2.players[0]!.role).toBe('doctor');
  });

  it('30. Stage 6: Executioner pivots to Jester if their target dies at night', () => {
    const g = makeGame(['executioner', 'citizen', 'mafioso', 'doctor']);
    g.players[0]!.executionerTargetId = 'p-2';
    const { players } = resolveNightPhase(
      g.players,
      [{ actorId: 'p-3', type: 'mafia_kill', targetId: 'p-2' }],
      g.settings,
      1,
      null
    );
    expect(players[0]!.role).toBe('jester');
  });

  it('31. Stage 6: Capo Promotion promotes support Syndicate to Mafioso when all killing Mafia die', () => {
    const g = makeGame(['mafioso', 'framer', 'vigilante', 'citizen', 'doctor']);
    const { players, output } = resolveNightPhase(
      g.players,
      [{ actorId: 'p-3', type: 'vigilante_shoot', targetId: 'p-1' }],
      g.settings,
      1,
      null
    );
    expect(players[0]!.alive).toBe(false);
    expect(players[1]!.role).toBe('mafioso');
    expect(output.promotedPlayerId).toBe('p-2');
  });
});

describe('Edge-Case Win Conditions & Day Mechanics (Section 4D)', () => {
  it('32. Jester + Town (0 Mafia, 0 NK) -> Town wins immediately when jesterBlocksTownWin is OFF', () => {
    const g = makeGame(['jester', 'citizen', 'doctor']);
    const win = evaluateWinCondition(g.players, g.settings, 2);
    expect(win?.winner).toBe('town');
  });

  it('33. Jester + Town does NOT end when jesterBlocksTownWin is ON', () => {
    const settings = mergeSettings({ dayVotingAndWin: { jesterBlocksTownWin: true } });
    const g = makeGame(['jester', 'citizen', 'doctor'], settings);
    const win = evaluateWinCondition(g.players, g.settings, 2);
    expect(win).toBeNull();
  });

  it('34. 1 Mafia + 1 Jester (0 Town) -> Mafia wins; non-killing Mafia with Capo OFF -> Draw', () => {
    const g1 = makeGame(['mafioso', 'jester']);
    expect(evaluateWinCondition(g1.players, g1.settings, 3)?.winner).toBe('syndicate');

    const settingsNoCapo = mergeSettings({ syndicateProtocol: { capoPromotion: false } });
    const g2 = makeGame(['framer', 'jester'], settingsNoCapo);
    expect(evaluateWinCondition(g2.players, g2.settings, 3)?.winner).toBe('draw');
  });

  it('35. 1 Mafia + 1 Jester + 1 Town -> Kingmaker State continues (null win)', () => {
    const g = makeGame(['mafioso', 'jester', 'citizen']);
    expect(evaluateWinCondition(g.players, g.settings, 3)).toBeNull();
  });

  it('36. Voting Parity accounts for revealed Magistrate 2x votes and Silenced players', () => {
    let g = makeGame(['mafioso', 'magistrate', 'citizen']);
    // 1 Mafia vs 2 Town -> continues
    expect(evaluateWinCondition(g.players, g.settings, 2)).toBeNull();
    // Kill Citizen -> 1 Mafia vs 1 unrevealed Magistrate -> Syndicate parity!
    g.players[2]!.alive = false;
    expect(evaluateWinCondition(g.players, g.settings, 2)?.winner).toBe('syndicate');
    // Reveal Magistrate -> 1 Mafia vs 2 effective votes -> Game continues!
    g = revealMagistrate(g, 'p-2');
    expect(evaluateWinCondition(g.players, g.settings, 2)).toBeNull();
    // Silence Magistrate -> 1 Mafia vs 0 effective votes -> Syndicate wins!
    g.players[1]!.silencedUntilRound = 2;
    expect(evaluateWinCondition(g.players, g.settings, 2)?.winner).toBe('syndicate');
  });

  it('37. 1v1 Killing Duels: Arsonist beats Godfather; SK vs Godfather is Draw/Stalemate', () => {
    const gArso = makeGame(['arsonist', 'godfather']);
    expect(evaluateWinCondition(gArso.players, gArso.settings, 4)?.winner).toBe('arsonist');

    const gSK = makeGame(['serial_killer', 'godfather']);
    expect(evaluateWinCondition(gSK.players, gSK.settings, 4)?.winner).toBe('draw');
  });

  it('38. Survivor automatically co-wins on Victory Screen if alive at game end', () => {
    const g = makeGame(['survivor', 'citizen', 'doctor']);
    const win = evaluateWinCondition(g.players, g.settings, 3);
    expect(win?.winner).toBe('town');
    expect(win?.coWinnerIds).toContain('p-1');
  });

  it('39. Martyr executed during Day triggers immediate Syndicate victory', () => {
    let g = makeGame(['martyr', 'mafioso', 'citizen', 'doctor']);
    g = resolveDayVote(g, {
      nominatorId: 'p-2',
      nomineeId: 'p-1',
      votes: { 'p-2': 'guilty', 'p-3': 'guilty', 'p-4': 'innocent' },
    });
    expect(g.phase).toBe('game_over');
    expect(g.winResult?.winner).toBe('syndicate');
  });

  it('40. Final Contract Endgame: Syndicate guessing Detective steals victory; wrong guess gives Town win', () => {
    const settings = mergeSettings({ syndicateProtocol: { finalContractEndgame: true } });
    let g = makeGame(['mafioso', 'detective', 'citizen', 'doctor'], settings);
    g = resolveDayVote(g, {
      nominatorId: 'p-2',
      nomineeId: 'p-1',
      votes: { 'p-2': 'guilty', 'p-3': 'guilty', 'p-4': 'guilty' },
    });
    expect(g.phase).toBe('final_contract');

    const stolen = resolveFinalContract(g, 'p-2');
    expect(stolen.phase).toBe('game_over');
    expect(stolen.winResult?.winner).toBe('syndicate');

    const townWin = resolveFinalContract(g, 'p-3');
    expect(townWin.phase).toBe('game_over');
    expect(townWin.winResult?.winner).toBe('town');
  });

  it('41. Ghost Ballot allows dead player 1 single-use vote and prevents second use', () => {
    let g = makeGame(['citizen', 'mafioso', 'doctor', 'detective', 'framer']);
    g.players[0]!.alive = false;
    g = resolveDayVote(g, {
      nominatorId: 'p-3',
      nomineeId: 'p-5',
      votes: { 'p-1': 'guilty', 'p-3': 'guilty', 'p-2': 'innocent' },
    });
    expect(g.players[0]!.ghostVoteUsed).toBe(true);
    expect(g.voteHistory[0]!.ghostVoterIds).toContain('p-1');
    expect(g.voteHistory[0]!.guiltyCount).toBe(2);

    // Next vote: p-1 cannot vote again
    g = resolveDayVote(g, {
      nominatorId: 'p-3',
      nomineeId: 'p-2',
      votes: { 'p-1': 'guilty', 'p-2': 'innocent' },
    });
    expect(g.voteHistory[1]!.guiltyCount).toBe(0);
  });

  it('42. Magistrate Executive Veto cancels Day execution (even against a Jester)', () => {
    let g = makeGame(['magistrate', 'jester', 'mafioso', 'citizen']);
    g = revealMagistrate(g, 'p-1');
    g = resolveDayVote(g, {
      nominatorId: 'p-3',
      nomineeId: 'p-2',
      votes: { 'p-3': 'guilty', 'p-4': 'guilty' },
      magistrateVetoById: 'p-1',
    });
    expect(g.players[1]!.alive).toBe(true);
    expect(g.players[0]!.magistrateVetoUsed).toBe(true);
    expect(g.voteHistory[0]!.outcome).toBe('vetoed');
  });

  it('43. Prosecutor right callout exposes & blocks target; wrong callout silences Prosecutor for 2 days', () => {
    const g1 = makeGame(['prosecutor', 'godfather', 'citizen', 'doctor']);
    const hit = executeProsecutorCallout(g1, 'p-1', 'p-2', 'godfather');
    expect(hit.players[1]!.revealedRole).toBe('godfather');
    expect(hit.players[1]!.roleblockedThisNight).toBe(true);

    const miss = executeProsecutorCallout(g1, 'p-1', 'p-2', 'framer');
    expect(miss.players[0]!.silencedUntilRound).toBe(g1.round + 2);
  });
});

describe('Event-Sourced Undo, Rewind & Restart Modes (Section 4D)', () => {
  it('44. Undo Last Action & Rewind Night restore exact prior state and pre-filled night actions', () => {
    const g0 = makeGame(['mafioso', 'doctor', 'citizen', 'detective']);
    const actions = [{ actorId: 'p-1', type: 'mafia_kill' as const, targetId: 'p-3' }];
    const g1 = submitNightPhase(g0, actions);
    expect(g1.players[2]!.alive).toBe(false);
    expect(g1.phase).toBe('dawn');

    const undone = undoLastAction(g1);
    expect(undone.phase).toBe('night');
    expect(undone.players[2]!.alive).toBe(true);

    const rewound = rewindNight(g1);
    expect(rewound.phase).toBe('night');
    expect(rewound.players[2]!.alive).toBe(true);
    expect(rewound.lastNightActions).toEqual(actions);
  });

  it('45. Restart Same Roles, Rematch, and New Script work cleanly', () => {
    let g = makeGame(['godfather', 'mafioso', 'detective', 'doctor', 'citizen', 'citizen']);
    g = submitNightPhase(g, [{ actorId: 'p-2', type: 'mafia_kill', targetId: 'p-5' }]);

    const restarted = restartSameRoles(g);
    expect(restarted.round).toBe(1);
    expect(restarted.phase).toBe('night');
    expect(restarted.players.every((p) => p.alive)).toBe(true);
    expect(restarted.players.map((p) => p.role)).toEqual(g.players.map((p) => p.originalRole));

    const rematched = rematchGame(g, 999);
    expect(rematched.players.length).toBe(6);
    expect([...rematched.players.map((p) => p.role)].sort()).toEqual(
      [...g.players.map((p) => p.originalRole)].sort()
    );

    const scripted = startNewScript(g, [
      'godfather',
      'framer',
      'sheriff',
      'bodyguard',
      'citizen',
      'citizen',
    ]);
    expect(scripted.players.map((p) => p.role).sort()).toEqual(
      ['bodyguard', 'citizen', 'citizen', 'framer', 'godfather', 'sheriff'].sort()
    );
  });
});

describe('Weighted Monte Carlo Script Composer ("The Matchmaker" — Section 6)', () => {
  it('46. enforces hard rules across all 5 vibes and player counts (6 to 14)', () => {
    const vibes = [
      'classic_noir',
      'smoke_and_mirrors',
      'velvet_tribunal',
      'bloodbath',
      'chaos_and_wildcards',
    ] as const;

    for (const vibe of vibes) {
      for (const count of [6, 8, 10, 12, 14]) {
        const script = composeBalancedScript({ playerCount: count, vibe, seed: count * 31 });
        expect(script.roles.length).toBe(count);

        const mafiaCount = script.roles.filter((r) =>
          [
            'godfather',
            'mafioso',
            'consort',
            'framer',
            'consigliere',
            'janitor',
            'blackmailer',
            'sleeper_agent',
            'back_alley_doc',
            'poisoner',
          ].includes(r)
        ).length;
        expect(mafiaCount).toBeLessThanOrEqual(getSyndicateCap(count));
        expect(mafiaCount).toBeGreaterThanOrEqual(1);

        const citizens = script.roles.filter((r) => r === 'citizen').length;
        expect(citizens).toBeGreaterThanOrEqual(getMinimumCitizens(count));

        // Balance gauge sums to 100
        expect(
          script.balanceGauge.townPct +
            script.balanceGauge.syndicatePct +
            script.balanceGauge.neutralPct
        ).toBe(100);

        expect(script.justificationBullets.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('47. penalizes recently played signatures so repeated clicks produce fresh scripts', () => {
    const first = composeBalancedScript({
      playerCount: 10,
      vibe: 'smoke_and_mirrors',
      seed: 1001,
    });
    const second = composeBalancedScript({
      playerCount: 10,
      vibe: 'smoke_and_mirrors',
      recentSignatures: [first.signature],
      seed: 1002,
    });
    expect(second.signature).not.toBe(first.signature);
  });
});
