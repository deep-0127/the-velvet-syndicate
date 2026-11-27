'use client';

import {
  evaluateConsigliereResult,
  evaluateDetectiveResult,
  evaluateSheriffResult,
  evaluateWhisperSenseCount,
  getRoleDef,
  type GameState,
  type NightActionType,
  type PlayerState,
} from '@velvet/engine';

export interface NightDraftEntry {
  type: NightActionType;
  targetId: string;
  secondaryTargetId?: string;
}

export interface LiveSignal {
  verdict: string;
  tone: 'danger' | 'safe' | 'neutral' | 'blocked';
  note?: string;
}

/**
 * Computes real-time Tabletop Host signals BEFORE Night is resolved,
 * honoring Stage 1 (Jailer, Poisoner, Roleblockers) and Stage 2 (Fixer, Puppeteer, Framer)
 * already entered above Stage 5 in the Guided Night Order.
 */
export function computeLiveInvestigatorSignal(
  game: GameState,
  actor: PlayerState,
  draft: NightDraftEntry,
  allDrafts: Record<string, NightDraftEntry>
): LiveSignal | null {
  const byId = new Map(game.players.map((p) => [p.id, p]));

  // Stage 1: Jailer, Poisoner, Roleblockers
  const jailed = new Set<string>();
  const blocked = new Set<string>();
  const poisoned = new Set<string>();
  const framed = new Set<string>();
  const swapPairs: Array<[string, string]> = [];
  const redirects = new Map<string, string>();

  for (const p of game.players) {
    if (!p.alive) continue;
    const d = allDrafts[p.id];
    if (!d?.targetId) continue;
    if (d.type === 'jail' && p.role === 'jailer') {
      jailed.add(d.targetId);
      blocked.add(d.targetId);
    }
  }

  for (const p of game.players) {
    if (!p.alive || blocked.has(p.id)) continue;
    const d = allDrafts[p.id];
    if (!d?.targetId) continue;
    if (d.type === 'poison' && p.role === 'poisoner' && !jailed.has(d.targetId)) {
      poisoned.add(d.targetId);
    } else if (
      d.type === 'roleblock' &&
      (p.role === 'escort' || p.role === 'consort') &&
      !jailed.has(d.targetId)
    ) {
      const target = byId.get(d.targetId);
      if (target && target.role !== 'serial_killer') {
        blocked.add(d.targetId);
      }
    }
  }

  // Stage 2: Fixer swap, Puppeteer redirect, Framer
  for (const p of game.players) {
    if (!p.alive || blocked.has(p.id)) continue;
    const d = allDrafts[p.id];
    if (!d?.targetId) continue;
    if (d.type === 'swap' && p.role === 'fixer' && d.secondaryTargetId) {
      if (!jailed.has(d.targetId) && !jailed.has(d.secondaryTargetId)) {
        swapPairs.push([d.targetId, d.secondaryTargetId]);
      }
    } else if (d.type === 'redirect' && p.role === 'puppeteer' && d.secondaryTargetId) {
      if (!jailed.has(d.targetId)) {
        redirects.set(d.targetId, d.secondaryTargetId);
      }
    }
  }

  const resolveTargetId = (actorId: string, rawTargetId: string): { id: string; swapped: boolean } => {
    let tid = redirects.get(actorId) ?? rawTargetId;
    let swapped = redirects.has(actorId);
    for (const [a, b] of swapPairs) {
      if (tid === a) {
        tid = b;
        swapped = true;
      } else if (tid === b) {
        tid = a;
        swapped = true;
      }
    }
    return { id: tid, swapped };
  };

  for (const p of game.players) {
    if (!p.alive || blocked.has(p.id)) continue;
    const d = allDrafts[p.id];
    if (d?.type === 'frame' && p.role === 'framer' && d.targetId) {
      const resolved = resolveTargetId(p.id, d.targetId).id;
      if (!jailed.has(resolved)) framed.add(resolved);
    }
  }

  // Check if investigator is blocked/jailed
  if (
    draft.type === 'detective_investigate' ||
    draft.type === 'sheriff_investigate' ||
    draft.type === 'consigliere_investigate' ||
    draft.type === 'whisper_sense' ||
    draft.type === 'coroner_autopsy' ||
    draft.type === 'sleeper_guess'
  ) {
    if (blocked.has(actor.id)) {
      return {
        verdict: jailed.has(actor.id) ? 'JAILED — Give No Result' : 'ROLEBLOCKED — Give No Result',
        tone: 'blocked',
      };
    }
  }

  const isImpaired = poisoned.has(actor.id) || actor.role === 'deluded';
  const impairNote =
    actor.role === 'deluded'
      ? 'Deluded — inverted/false read'
      : poisoned.has(actor.id)
      ? 'Poisoned — inverted/false read'
      : undefined;

  if (draft.type === 'whisper_sense') {
    const count = evaluateWhisperSenseCount(game.players, actor.id, isImpaired);
    return {
      verdict: `Show ${count} Finger${count === 1 ? '' : 's'} (${count} Evil Neighbor${count === 1 ? '' : 's'})`,
      tone: count > 0 ? 'danger' : 'safe',
      note: impairNote,
    };
  }

  if (draft.type === 'coroner_autopsy') {
    if (!game.lastExecutedPlayerId) {
      return { verdict: 'No Day execution to autopsy yet', tone: 'neutral' };
    }
    const ex = byId.get(game.lastExecutedPlayerId);
    if (!ex) return null;
    return {
      verdict: `Executed: ${ex.name} was ${getRoleDef(ex.role).name}`,
      tone: 'neutral',
    };
  }

  if (!draft.targetId) return null;

  const { id: effectiveTargetId, swapped } = resolveTargetId(actor.id, draft.targetId);
  const rawTarget = byId.get(effectiveTargetId);
  if (!rawTarget) return null;

  const targetWithFrame: PlayerState = {
    ...rawTarget,
    framedThisNight: framed.has(rawTarget.id),
  };

  const notes: string[] = [];
  if (swapped) notes.push(`Redirected → ${rawTarget.name}`);
  if (framed.has(rawTarget.id)) notes.push('Framed tonight');
  if (rawTarget.role === 'miller') notes.push('Miller false positive');
  if (rawTarget.role === 'godfather' && game.settings.syndicateProtocol.godfatherAppearsInnocent) {
    notes.push('Godfather appears Innocent');
  }
  if (rawTarget.role === 'sleeper_agent') notes.push('Sleeper always reads Innocent');
  if (impairNote) notes.push(impairNote);

  if (draft.type === 'detective_investigate') {
    const result = evaluateDetectiveResult(targetWithFrame, game.settings, isImpaired);
    return {
      verdict: result === 'Mafia' ? 'MAFIA (Thumbs Down 👎)' : 'INNOCENT (Thumbs Up 👍)',
      tone: result === 'Mafia' ? 'danger' : 'safe',
      note: notes.join(' · ') || undefined,
    };
  }

  if (draft.type === 'sheriff_investigate') {
    const result = evaluateSheriffResult(targetWithFrame, game.settings, isImpaired);
    return {
      verdict: result === 'Suspicious' ? 'SUSPICIOUS (Thumbs Down 👎)' : 'NOT SUSPICIOUS (Thumbs Up 👍)',
      tone: result === 'Suspicious' ? 'danger' : 'safe',
      note: notes.join(' · ') || undefined,
    };
  }

  if (draft.type === 'consigliere_investigate') {
    const exact = evaluateConsigliereResult(targetWithFrame);
    return {
      verdict: `Exact Role: ${getRoleDef(exact).name}`,
      tone: 'neutral',
      note: swapped ? `Redirected → ${rawTarget.name}` : undefined,
    };
  }

  if (draft.type === 'sleeper_guess') {
    const isHit =
      getRoleDef(rawTarget.role).faction === 'syndicate' && rawTarget.id !== actor.id;
    return {
      verdict: isHit ? 'SYNDICATE MATCH (Nod Yes)' : 'NOT SYNDICATE (Shake Head)',
      tone: isHit ? 'danger' : 'neutral',
    };
  }

  return null;
}
