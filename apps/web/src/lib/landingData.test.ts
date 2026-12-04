import test from 'node:test';
import assert from 'node:assert/strict';
import { ROLE_LIST, SCRIPT_VIBE_CATALOG } from '@velvet/engine';
import {
  buildSampleGazetteEditions,
  composeLandingPreviewScript,
  drawNextRandomRole,
  filterRoles,
  getFactionBriefs,
  getNoirEnvelopeDossier,
  getRoleStillPlate,
  getScriptVibeMeta,
  getSpotlightRoles,
  isValidRoomCode,
  sanitizeRoomCode,
  SCRIPT_VIBE_META,
} from './landingData';

test('getNoirEnvelopeDossier returns cynical noir metadata for every role', () => {
  for (const role of ROLE_LIST) {
    const dossier = getNoirEnvelopeDossier(role);
    assert.ok(dossier.caseCode.length > 5);
    assert.ok(dossier.courierStamp.length > 5);
    assert.ok(dossier.cynicalMaxims[0].length > 15);
    assert.ok(dossier.burnNotice.length > 20);
    assert.equal(dossier.alibiInstruction, role.howToBluff);
    assert.equal(dossier.counterWarning, role.howToCounter);
    assert.ok(dossier.deadDropLocation.length > 5);
    assert.ok(dossier.threatVerdict.length > 5);
    assert.equal(dossier.ransomCutoutWords.length, 4);
    assert.ok(dossier.polaroidCaption.includes(role.name.toUpperCase()));
    assert.ok(dossier.greasePencilNote.length > 5);
    assert.ok(dossier.matchbookWarning.length > 10);
  }
});

test('getFactionBriefs accounts for every role in ROLE_LIST dynamically', () => {
  const briefs = getFactionBriefs(ROLE_LIST);
  assert.equal(briefs.length, 3);
  const sum = briefs.reduce((acc, b) => acc + b.count, 0);
  assert.equal(sum, ROLE_LIST.length);
  assert.ok(briefs.every((b) => b.count > 0));
});

test('getSpotlightRoles returns 3 curated distinct roles for all or any single faction', () => {
  const allSpotlight = getSpotlightRoles(ROLE_LIST, 'all');
  assert.equal(allSpotlight.length, 3);
  assert.equal(new Set(allSpotlight.map((r) => r.faction)).size, 3);

  for (const faction of ['town', 'syndicate', 'neutral'] as const) {
    const picked = getSpotlightRoles(ROLE_LIST, faction);
    assert.equal(picked.length, 3);
    assert.ok(picked.every((r) => r.faction === faction));
    assert.equal(new Set(picked.map((r) => r.id)).size, 3);
  }
});

test('filterRoles filters cleanly by faction, tier, and free-text query', () => {
  const syndicateOnly = filterRoles(ROLE_LIST, { faction: 'syndicate' });
  assert.ok(syndicateOnly.length > 0);
  assert.ok(syndicateOnly.every((r) => r.faction === 'syndicate'));

  const tier3Town = filterRoles(ROLE_LIST, { faction: 'town', tier: 3 });
  assert.ok(tier3Town.length > 0);
  assert.ok(tier3Town.every((r) => r.faction === 'town' && r.tier === 3));

  const poisonerMatch = filterRoles(ROLE_LIST, { query: 'poisoner' });
  assert.equal(poisonerMatch.length, 1);
  assert.equal(poisonerMatch[0]?.id, 'poisoner');
});

test('drawNextRandomRole never immediately repeats the current role when multiple roles exist', () => {
  const first = ROLE_LIST[0];
  assert.ok(first);
  for (let i = 0; i < 20; i += 1) {
    const drawn = drawNextRandomRole(ROLE_LIST, first.id, () => (i * 0.049) % 1);
    assert.notEqual(drawn.id, first.id);
  }
});

test('sanitizeRoomCode and isValidRoomCode normalize and validate 4-char codes', () => {
  assert.equal(sanitizeRoomCode(' vl-vt99 '), 'VLVT');
  assert.equal(isValidRoomCode('vlvt'), true);
  assert.equal(isValidRoomCode('A1B2'), true);
  assert.equal(isValidRoomCode('AB'), false);
  assert.equal(isValidRoomCode(''), false);
});

test('composeLandingPreviewScript clamps player counts and aligns all 5 script modes with engine catalog', () => {
  assert.equal(SCRIPT_VIBE_META.length, SCRIPT_VIBE_CATALOG.length);
  for (const mode of SCRIPT_VIBE_META) {
    const engineMeta = getScriptVibeMeta(mode.id);
    assert.equal(mode.label, engineMeta.label);
    assert.equal(mode.neutralRatioPct, engineMeta.neutralRatioPct);
    assert.ok(mode.shortDesc.length > 30);
    const preview = composeLandingPreviewScript(10, mode.id, 1337);
    assert.equal(preview.script.roles.length, 10);
    assert.equal(
      preview.counts.town + preview.counts.syndicate + preview.counts.neutral,
      10
    );
    assert.ok(preview.storyTitle.length > 0);
  }

  const clampedLow = composeLandingPreviewScript(2, 'classic_noir', 99);
  assert.equal(clampedLow.script.roles.length, 4);
});

test('buildSampleGazetteEditions produces rich dawn issues', () => {
  const editions = buildSampleGazetteEditions(ROLE_LIST);
  assert.ok(editions.length >= 3);
  assert.ok(editions.every((e) => e.headline.length > 10 && e.coronerNote.length > 10));
});

test('every role in ROLE_LIST resolves to a unique, existing cinema photograph', () => {
  const fs = require('node:fs') as typeof import('node:fs');
  const path = require('node:path') as typeof import('node:path');
  const crypto = require('node:crypto') as typeof import('node:crypto');
  const seenUrls = new Set<string>();
  const seenHashes = new Set<string>();
  const publicDir = path.resolve(__dirname, '../../public');

  for (const role of ROLE_LIST) {
    const plateSrc = getRoleStillPlate(role);
    assert.equal(plateSrc, `/images/roles/${role.id}.jpg`);
    assert.equal(seenUrls.has(plateSrc), false, `Duplicate plate URL for ${role.id}`);
    seenUrls.add(plateSrc);

    const diskPath = path.join(publicDir, plateSrc);
    assert.equal(fs.existsSync(diskPath), true, `Missing cinema photo on disk: ${diskPath}`);
    const bytes = fs.readFileSync(diskPath);
    assert.ok(bytes.length > 5000, `Suspiciously small image for ${role.id}`);
    assert.equal(bytes[0], 0xff, `Not a JPEG file for ${role.id}`);
    assert.equal(bytes[1], 0xd8, `Not a JPEG file for ${role.id}`);

    const hash = crypto.createHash('sha256').update(bytes).digest('hex');
    assert.equal(seenHashes.has(hash), false, `Duplicate photo binary for ${role.id}`);
    seenHashes.add(hash);
  }

  assert.equal(seenUrls.size, ROLE_LIST.length);
  assert.equal(seenHashes.size, ROLE_LIST.length);
});

test('editorial data and role copy contain zero parlor references', () => {
  const briefs = getFactionBriefs(ROLE_LIST);
  const editions = buildSampleGazetteEditions(ROLE_LIST);
  const allCopy: string[] = [
    ...briefs.flatMap((b) => [b.title, b.volumeLabel, b.creed]),
    ...editions.flatMap((e) => [
      e.headline,
      e.subhead,
      e.leadParagraph,
      e.coronerNote,
      e.suspectWhisper,
      e.issueNumber,
      e.dateline,
    ]),
    ...SCRIPT_VIBE_META.flatMap((m) => [m.label, m.bestFor, m.shortDesc, m.description]),
    ...ROLE_LIST.flatMap((r) => [
      r.name,
      r.tagline,
      r.ability,
      r.howToBluff,
      r.howToCounter,
      ...r.edgeCases,
    ]),
  ];
  for (const text of allCopy) {
    assert.equal(/parlor/i.test(text), false, `Found "parlor" in: ${text}`);
  }
});

