import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState, DEFAULT_SETTINGS } from '@velvet/engine';
import {
  buildNightActionsFromDrafts,
  buildNightRoleSlots,
  createInitialNightDrafts,
} from './nightStagePlanner';

test('buildNightRoleSlots orders active roles strictly by Stage 1 through Stage 5 and suppresses duplicate Godfather kill when Mafioso lives', () => {
  const game = createInitialGameState({
    playerNames: ['Elena', 'Marcus', 'Priya', 'Devon', 'Julian', 'Clara'],
    roles: ['godfather', 'mafioso', 'detective', 'doctor', 'jailer', 'fixer'],
    settings: structuredClone(DEFAULT_SETTINGS),
    preserveRoleOrder: true,
  });

  const slots = buildNightRoleSlots(game);
  const slotRoles = slots.map((s) => s.actor.role);

  // Stage 1: jailer, Stage 2: fixer, Stage 3: doctor, Stage 4: mafioso (godfather suppressed since 1 kill/night), Stage 5: detective
  assert.deepEqual(slotRoles, ['jailer', 'fixer', 'doctor', 'mafioso', 'detective']);
});

test('buildNightActionsFromDrafts converts single, dual, toggle, and auto drafts into valid NightAction items', () => {
  const game = createInitialGameState({
    playerNames: ['Elena', 'Marcus', 'Priya', 'Devon', 'Julian', 'Clara'],
    roles: ['veteran', 'fixer', 'mafioso', 'whisper_sense', 'arsonist', 'citizen'],
    settings: structuredClone(DEFAULT_SETTINGS),
    preserveRoleOrder: true,
  });

  const slots = buildNightRoleSlots(game);
  const drafts = createInitialNightDrafts(game, slots);

  // Toggle Veteran alert (p-1)
  drafts['p-1'] = { type: 'alert', targetId: 'ACTIVE' };
  // Dual target Fixer (p-2) swaps p-3 and p-4
  drafts['p-2'] = { type: 'swap', targetId: 'p-3', secondaryTargetId: 'p-4' };
  // Single target Mafioso (p-3) kills p-6
  drafts['p-3'] = { type: 'mafia_kill', targetId: 'p-6' };
  // Arsonist (p-5) ignites
  drafts['p-5'] = { type: 'arsonist_ignite', targetId: 'IGNITE' };

  const actions = buildNightActionsFromDrafts(slots, drafts);

  assert.equal(actions.length, 5); // veteran, fixer, mafioso, arsonist, whisper_sense (auto)
  assert.deepEqual(
    actions.find((a) => a.actorId === 'p-2'),
    { actorId: 'p-2', type: 'swap', targetId: 'p-3', secondaryTargetId: 'p-4' }
  );
  assert.deepEqual(
    actions.find((a) => a.actorId === 'p-5'),
    { actorId: 'p-5', type: 'arsonist_ignite' }
  );
  assert.deepEqual(
    actions.find((a) => a.actorId === 'p-4'),
    { actorId: 'p-4', type: 'whisper_sense' }
  );
});
