import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCrestTarget,
  CREST_POP_SCROLL_Y,
  easeInOutCubic,
  isCrestPoppedFromHeader,
  type DockSnapshot,
} from './crestFlight';

const BASE_DOCKS: DockSnapshot[] = [
  {
    id: 'header-crest',
    kind: 'header',
    cx: 78,
    cy: 48,
    width: 76,
    height: 76,
    passthrough: false,
    opacity: 1,
  },
  {
    id: 'hero-card-crown',
    kind: 'hero',
    cx: 1020,
    cy: 240,
    width: 56,
    height: 56,
    scale: 0.92,
    passthrough: false,
    opacity: 1,
  },
  {
    id: 'book-syndicate',
    kind: 'book',
    cx: 790,
    cy: 410,
    width: 48,
    height: 48,
    rotateY: -28,
    passthrough: true,
    opacity: 1,
  },
  {
    id: 'envelope-seal',
    kind: 'artifact',
    cx: 860,
    cy: 470,
    width: 40,
    height: 40,
    scale: 0.64,
    rotate: -8,
    passthrough: true,
    opacity: 1,
  },
  {
    id: 'footer-crest',
    kind: 'footer',
    cx: 96,
    cy: 680,
    width: 64,
    height: 64,
    passthrough: false,
    opacity: 1,
  },
];

test('isCrestPoppedFromHeader triggers strictly after threshold', () => {
  assert.equal(isCrestPoppedFromHeader(0), false);
  assert.equal(isCrestPoppedFromHeader(CREST_POP_SCROLL_Y), false);
  assert.equal(isCrestPoppedFromHeader(CREST_POP_SCROLL_Y + 1), true);
});

test('crest starts seated dead-center in top bar at scrollY = 0', () => {
  const target = computeCrestTarget({
    scrollY: 0,
    maxScrollY: 8000,
    vw: 1440,
    vh: 900,
    headerHeight: 96,
    docks: [BASE_DOCKS[0]!, BASE_DOCKS[1]!],
  });
  assert.equal(target.id, 'header-crest');
  assert.equal(target.mode, 'docked');
  assert.equal(target.x, 78);
  assert.equal(target.y, 48);
  assert.ok(target.scale > 1.1);
});

test('crest pops off top bar onto hero card crown after scroll threshold', () => {
  const target = computeCrestTarget({
    scrollY: 120,
    maxScrollY: 8000,
    vw: 1440,
    vh: 900,
    headerHeight: 96,
    docks: [BASE_DOCKS[0]!, BASE_DOCKS[1]!],
  });
  assert.equal(target.id, 'hero-card-crown');
  assert.equal(target.mode, 'docked');
  assert.equal(target.x, 1020);
  assert.equal(target.y, 240);
});

test('crest mirrors active dossier book 3D rotateY angle and position', () => {
  const target = computeCrestTarget({
    scrollY: 3200,
    maxScrollY: 8000,
    vw: 1440,
    vh: 900,
    headerHeight: 96,
    docks: [BASE_DOCKS[0]!, BASE_DOCKS[2]!],
  });
  assert.equal(target.id, 'book-syndicate');
  assert.equal(target.mode, 'docked');
  assert.equal(target.x, 790);
  assert.equal(target.y, 410);
  assert.equal(target.rotateY, -28);
  assert.equal(target.passthrough, true);
});

test('crest glides cleanly in right-hand margin corridor when no authentic dock is in view', () => {
  const target = computeCrestTarget({
    scrollY: 1600,
    maxScrollY: 8000,
    vw: 1440,
    vh: 900,
    headerHeight: 96,
    docks: [
      BASE_DOCKS[0]!,
      { ...BASE_DOCKS[1]!, cy: -500 },
      { ...BASE_DOCKS[2]!, cy: 1400 },
      { ...BASE_DOCKS[4]!, cy: 6000 },
    ],
  });
  assert.equal(target.id, 'flight-corridor');
  assert.equal(target.mode, 'cruising');
  assert.ok(target.x > 1350 && target.x < 1430);
  assert.ok(target.y >= 140 && target.y <= 784);
  assert.equal(target.passthrough, false);
});

test('crest settles into footer brand emblem slot when footer enters viewport', () => {
  const target = computeCrestTarget({
    scrollY: 7850,
    maxScrollY: 8000,
    vw: 1440,
    vh: 900,
    headerHeight: 96,
    docks: [BASE_DOCKS[0]!, BASE_DOCKS[4]!],
  });
  assert.equal(target.id, 'footer-crest');
  assert.equal(target.mode, 'docked');
  assert.equal(target.x, 96);
  assert.equal(target.y, 680);
});

test('easeInOutCubic clamps endpoints smoothly', () => {
  assert.equal(easeInOutCubic(-0.5), 0);
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.equal(easeInOutCubic(1), 1);
  assert.equal(easeInOutCubic(2), 1);
});
