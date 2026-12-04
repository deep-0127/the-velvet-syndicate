export const CREST_POP_SCROLL_Y = 36;
export const CREST_BASE_SIZE = 66;

export type DockKind = 'header' | 'footer' | 'hero' | 'book' | 'artifact';

export interface DockSnapshot {
  id: string;
  kind: DockKind;
  cx: number;
  cy: number;
  width: number;
  height: number;
  scale?: number;
  rotate?: number;
  rotateY?: number;
  passthrough: boolean;
  opacity: number;
}

export interface CrestTarget {
  id: string;
  mode: 'docked' | 'cruising';
  x: number;
  y: number;
  scale: number;
  rotate: number;
  rotateY: number;
  glow: number;
  opacity: number;
  passthrough: boolean;
}

export interface CrestComputeInput {
  scrollY: number;
  maxScrollY: number;
  vw: number;
  vh: number;
  headerHeight: number;
  docks: DockSnapshot[];
}

export function isCrestPoppedFromHeader(scrollY: number): boolean {
  return scrollY > CREST_POP_SCROLL_Y;
}

export function easeInOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function resolveDockScale(dock: DockSnapshot): number {
  if (typeof dock.scale === 'number' && Number.isFinite(dock.scale) && dock.scale > 0) {
    return dock.scale;
  }
  const refDim = Math.max(dock.width, dock.height);
  if (refDim > 0) {
    return Math.max(0.4, Math.min(1.45, refDim / CREST_BASE_SIZE));
  }
  return 1;
}

/**
 * Pure deterministic selector for where the single living golden TVS crest belongs:
 * 1. Seated in the Top Bar (`header-crest`) at the top of the page (`scrollY <= 36`).
 * 2. Settled permanently in the Footer (`footer-crest`) once the footer enters view.
 * 3. Locked 1:1 onto an in-viewport authentic thematic home (Hero Card Crown,
 *    Active 3D Dossier Hardcover Medallion, Envelope Crimson Wax Seal, or
 *    Midnight Gazette Masthead), mirroring its exact 3D tilt & scale.
 * 4. Gliding cleanly in the right-hand margin corridor when scrolling through
 *    intervening sections so it never obscures photos, lamps, or cards.
 */
export function computeCrestTarget(input: CrestComputeInput): CrestTarget {
  const { scrollY, maxScrollY, vw, vh, headerHeight, docks } = input;
  const popped = isCrestPoppedFromHeader(scrollY);
  const focusY = headerHeight + (vh - headerHeight) * 0.44;

  const headerDock = docks.find((d) => d.kind === 'header');
  const footerDock = docks.find((d) => d.kind === 'footer');

  // 1. Seated in the Top Bar before pop-off
  if (!popped && headerDock) {
    return {
      id: headerDock.id,
      mode: 'docked',
      x: headerDock.cx,
      y: headerDock.cy,
      scale: resolveDockScale(headerDock),
      rotate: 0,
      rotateY: 0,
      glow: 0.55,
      opacity: 1,
      passthrough: headerDock.passthrough,
    };
  }

  // 2. Settled in the Footer once the footer brand crest enters comfortable view
  const nearBottom = maxScrollY > 0 && maxScrollY - scrollY <= 48;
  const footerInView =
    footerDock &&
    footerDock.cy >= headerHeight + 20 &&
    footerDock.cy <= vh - 12;

  if (footerDock && (footerInView || nearBottom)) {
    return {
      id: footerDock.id,
      mode: 'docked',
      x: footerDock.cx,
      y: Math.max(headerHeight + 28, Math.min(vh - 28, footerDock.cy)),
      scale: resolveDockScale(footerDock),
      rotate: 0,
      rotateY: 0,
      glow: 0.46,
      opacity: 1,
      passthrough: footerDock.passthrough,
    };
  }

  // 3. In-viewport authentic thematic content docks
  const contentDocks = docks.filter(
    (d) =>
      d.kind !== 'header' &&
      d.kind !== 'footer' &&
      d.opacity >= 0.35 &&
      d.cy >= headerHeight + 18 &&
      d.cy <= vh - 34
  );

  if (contentDocks.length > 0) {
    let best = contentDocks[0]!;
    let bestScore =
      Math.abs(best.cy - focusY) - best.opacity * 120;

    for (let i = 1; i < contentDocks.length; i += 1) {
      const cand = contentDocks[i]!;
      const score = Math.abs(cand.cy - focusY) - cand.opacity * 120;
      if (score < bestScore) {
        best = cand;
        bestScore = score;
      }
    }

    // For 3D hardcover books, derive proportional scale from live rendered height
    // so the crest scales in lockstep with the book's scroll parallax!
    const computedScale =
      best.kind === 'book' && best.height > 0
        ? Math.max(0.55, Math.min(1.05, (best.height / CREST_BASE_SIZE) * 1.06))
        : resolveDockScale(best);

    return {
      id: best.id,
      mode: 'docked',
      x: best.cx,
      y: best.cy,
      scale: computedScale,
      rotate: best.rotate ?? 0,
      rotateY: best.rotateY ?? 0,
      glow: best.passthrough ? 0.32 : 0.48,
      opacity: Math.max(0.25, Math.min(1, best.opacity)),
      passthrough: best.passthrough,
    };
  }

  // 4. Clean right-hand margin cruise when between authentic thematic docks
  // Keeps photos, lamps, and cards 100% unobstructed while remaining gracefully clickable.
  const isMobile = vw < 640;
  const baseRightX = vw - (isMobile ? 34 : 50);
  const lateralSway = Math.sin(scrollY * 0.0045) * (isMobile ? 3.5 : 8);
  const scrollRatio =
    maxScrollY > 0 ? Math.max(0, Math.min(1, scrollY / maxScrollY)) : 0.5;
  const minCruiseY = headerHeight + 48;
  const maxCruiseY = Math.max(minCruiseY + 24, vh - 116);
  const cruiseY = lerp(
    minCruiseY + (maxCruiseY - minCruiseY) * 0.16,
    minCruiseY + (maxCruiseY - minCruiseY) * 0.78,
    0.5 + 0.5 * Math.sin(scrollRatio * Math.PI * 3 - Math.PI / 2)
  );

  return {
    id: 'flight-corridor',
    mode: 'cruising',
    x: baseRightX + lateralSway,
    y: Math.max(minCruiseY, Math.min(maxCruiseY, cruiseY)),
    scale: isMobile ? 0.76 : 0.88,
    rotate: Math.sin(scrollY * 0.005) * 5,
    rotateY: Math.cos(scrollY * 0.004) * 7,
    glow: 0.56,
    opacity: 0.96,
    passthrough: false,
  };
}
