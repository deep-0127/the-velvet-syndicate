import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from '@velvet/engine';
import {
  mergeCloudAndLocalRulePresets,
  normalizePresetName,
  type SavedRulePreset,
} from './rulePresetsSync';

test('normalizePresetName collapses extra spaces and trims ends', () => {
  assert.equal(normalizePresetName('  Friday   High  Stakes  '), 'Friday High Stakes');
  assert.equal(normalizePresetName('   '), '');
});

test('mergeCloudAndLocalRulePresets prefers cloud presets on case-insensitive match and sorts newest first', () => {
  const cloudPreset: SavedRulePreset = {
    id: 'cloud-1',
    name: 'Tournament Noir',
    settings: {
      ...structuredClone(DEFAULT_SETTINGS),
      dayVotingAndWin: {
        ...DEFAULT_SETTINGS.dayVotingAndWin,
        discussionSeconds: 120,
      },
    },
    createdAt: '2026-12-02T10:00:00.000Z',
  };

  const duplicateLocal: SavedRulePreset = {
    id: 'local-dup',
    name: '  tournament noir ',
    settings: structuredClone(DEFAULT_SETTINGS),
    createdAt: '2026-12-03T10:00:00.000Z',
  };

  const uniqueLocal: SavedRulePreset = {
    id: 'local-2',
    name: 'Blind Chaos',
    settings: structuredClone(DEFAULT_SETTINGS),
    createdAt: '2026-12-04T10:00:00.000Z',
  };

  const merged = mergeCloudAndLocalRulePresets(
    [cloudPreset],
    [duplicateLocal, uniqueLocal]
  );

  assert.equal(merged.length, 2);
  assert.equal(merged[0]?.id, 'local-2');
  assert.equal(merged[1]?.id, 'cloud-1');
  assert.equal(merged[1]?.settings.dayVotingAndWin.discussionSeconds, 120);
});
