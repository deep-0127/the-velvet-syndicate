'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { RoleDefinition } from '@velvet/engine';
import {
  formatTierRoman,
  getFactionAccent,
  getFactionLabel,
  getRoleStillPlate,
} from '@/lib/landingData';
import { RoleIcon } from './RoleIcon';

interface SyndicateHoloCardProps {
  role: RoleDefinition;
  dossierIndex: number;
  totalRoles: number;
  flipped: boolean;
  onToggleFlip: () => void;
  compact?: boolean;
  className?: string;
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let y = startY;
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    if (!word) continue;
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      linesDrawn += 1;
      if (linesDrawn >= maxLines) {
        ctx.fillText(`${line.slice(0, Math.max(0, line.length - 1))}…`, x, y);
        return y + lineHeight;
      }
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function drawEmblemGlyph(
  ctx: CanvasRenderingContext2D,
  emblem: string,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;

  // Outer engraved compass medallion ring
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2.2;

  const r = radius * 0.48;
  switch (emblem) {
    case 'eye':
    case 'owl': {
      ctx.beginPath();
      ctx.moveTo(-r * 1.1, 0);
      ctx.quadraticCurveTo(0, -r * 0.9, r * 1.1, 0);
      ctx.quadraticCurveTo(0, r * 0.9, -r * 1.1, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'dagger':
    case 'razor':
    case 'scalpel': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.2);
      ctx.lineTo(r * 0.24, r * 0.35);
      ctx.lineTo(0, r * 0.55);
      ctx.lineTo(-r * 0.24, r * 0.35);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, r * 0.35);
      ctx.lineTo(r * 0.55, r * 0.35);
      ctx.moveTo(0, r * 0.55);
      ctx.lineTo(0, r * 1.05);
      ctx.stroke();
      break;
    }
    case 'shield':
    case 'medallion': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.lineTo(r * 0.85, -r * 0.65);
      ctx.lineTo(r * 0.72, r * 0.28);
      ctx.quadraticCurveTo(0, r * 1.05, 0, r * 1.1);
      ctx.quadraticCurveTo(0, r * 1.05, -r * 0.72, r * 0.28);
      ctx.lineTo(-r * 0.85, -r * 0.65);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'flame':
    case 'lantern': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.bezierCurveTo(r * 0.95, -r * 0.15, r * 0.75, r * 0.95, 0, r * 1.0);
      ctx.bezierCurveTo(-r * 0.75, r * 0.95, -r * 0.95, -r * 0.15, 0, -r * 1.15);
      ctx.stroke();
      break;
    }
    case 'scales':
    case 'gavel': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.lineTo(0, r * 0.95);
      ctx.moveTo(-r * 0.85, -r * 0.4);
      ctx.lineTo(r * 0.85, -r * 0.4);
      ctx.moveTo(-r * 0.55, r * 0.95);
      ctx.lineTo(r * 0.55, r * 0.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.85, r * 0.15, r * 0.28, 0, Math.PI);
      ctx.arc(r * 0.85, r * 0.15, r * 0.28, 0, Math.PI);
      ctx.stroke();
      break;
    }
    case 'signet': {
      // Crown
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * 0.55);
      ctx.lineTo(-r * 0.9, -r * 0.45);
      ctx.lineTo(-r * 0.35, 0);
      ctx.lineTo(0, -r * 0.75);
      ctx.lineTo(r * 0.35, 0);
      ctx.lineTo(r * 0.9, -r * 0.45);
      ctx.lineTo(r * 0.9, r * 0.55);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'caduceus':
    case 'syringe': {
      // Medical cross & staff
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.lineTo(0, r * 0.95);
      ctx.moveTo(-r * 0.65, -r * 0.25);
      ctx.lineTo(r * 0.65, -r * 0.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.25, r * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'revolver': {
      // Crosshair reticle
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.moveTo(-r * 1.1, 0);
      ctx.lineTo(-r * 0.35, 0);
      ctx.moveTo(r * 0.35, 0);
      ctx.lineTo(r * 1.1, 0);
      ctx.moveTo(0, -r * 1.1);
      ctx.lineTo(0, -r * 0.35);
      ctx.moveTo(0, r * 0.35);
      ctx.lineTo(0, r * 1.1);
      ctx.stroke();
      break;
    }
    case 'star':
    case 'halo': {
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const rad = i % 2 === 0 ? r * 1.05 : r * 0.45;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'keys': {
      ctx.beginPath();
      ctx.arc(-r * 0.45, 0, r * 0.38, 0, Math.PI * 2);
      ctx.moveTo(-r * 0.07, 0);
      ctx.lineTo(r * 0.98, 0);
      ctx.moveTo(r * 0.62, 0);
      ctx.lineTo(r * 0.62, r * 0.38);
      ctx.moveTo(r * 0.92, 0);
      ctx.lineTo(r * 0.92, r * 0.3);
      ctx.stroke();
      break;
    }
    case 'compass': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.lineTo(r * 0.36, 0);
      ctx.lineTo(0, r * 1.05);
      ctx.lineTo(-r * 0.36, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, 0);
      ctx.lineTo(r * 0.85, 0);
      ctx.stroke();
      break;
    }
    case 'hourglass': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, -r * 0.92);
      ctx.lineTo(r * 0.72, -r * 0.92);
      ctx.lineTo(-r * 0.72, r * 0.92);
      ctx.lineTo(r * 0.72, r * 0.92);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'envelope':
    case 'dossier':
    case 'whisper_card': {
      ctx.strokeRect(-r * 0.85, -r * 0.58, r * 1.7, r * 1.16);
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.58);
      ctx.lineTo(0, r * 0.14);
      ctx.lineTo(r * 0.85, -r * 0.58);
      ctx.stroke();
      break;
    }
    case 'vial':
    case 'cracked_goblet': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.92);
      ctx.lineTo(r * 0.35, -r * 0.92);
      ctx.moveTo(-r * 0.22, -r * 0.92);
      ctx.lineTo(-r * 0.22, -r * 0.3);
      ctx.lineTo(-r * 0.76, r * 0.88);
      ctx.lineTo(r * 0.76, r * 0.88);
      ctx.lineTo(r * 0.22, -r * 0.3);
      ctx.lineTo(r * 0.22, -r * 0.92);
      ctx.stroke();
      break;
    }
    case 'mask':
    case 'jester_cap': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, -r * 0.1);
      ctx.quadraticCurveTo(-r * 0.45, -r * 0.75, 0, -r * 0.25);
      ctx.quadraticCurveTo(r * 0.45, -r * 0.75, r * 0.95, -r * 0.1);
      ctx.quadraticCurveTo(r * 0.65, r * 0.75, 0, r * 0.35);
      ctx.quadraticCurveTo(-r * 0.65, r * 0.75, -r * 0.95, -r * 0.1);
      ctx.stroke();
      break;
    }
    case 'rose': {
      ctx.beginPath();
      ctx.arc(0, -r * 0.22, r * 0.44, 0, Math.PI * 2);
      ctx.moveTo(0, r * 0.22);
      ctx.lineTo(0, r * 0.98);
      ctx.moveTo(0, r * 0.62);
      ctx.lineTo(r * 0.42, r * 0.38);
      ctx.stroke();
      break;
    }
    case 'frame': {
      ctx.strokeRect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56);
      ctx.strokeRect(-r * 0.44, -r * 0.44, r * 0.88, r * 0.88);
      break;
    }
    case 'crystal':
    case 'shadow': {
      ctx.beginPath();
      ctx.arc(0, -r * 0.15, r * 0.68, 0, Math.PI * 2);
      ctx.moveTo(-r * 0.65, r * 0.84);
      ctx.lineTo(r * 0.65, r * 0.84);
      ctx.stroke();
      break;
    }
    case 'ear':
    case 'whistle': {
      ctx.beginPath();
      ctx.arc(-r * 0.15, 0, r * 0.42, -Math.PI * 0.7, Math.PI * 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.15, 0, r * 0.78, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.stroke();
      break;
    }
    case 'fingerprint': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, Math.PI * 0.2, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, Math.PI * 0.6, Math.PI * 2.1);
      ctx.stroke();
      break;
    }
    case 'quill':
    case 'broom': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.82);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.6, r * 0.85, -r * 0.85);
      ctx.quadraticCurveTo(r * 0.52, r * 0.22, -r * 0.78, r * 0.82);
      ctx.stroke();
      break;
    }
    case 'arrows':
    case 'strings': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, -r * 0.38);
      ctx.lineTo(r * 0.8, -r * 0.38);
      ctx.lineTo(r * 0.45, -r * 0.72);
      ctx.moveTo(r * 0.8, r * 0.38);
      ctx.lineTo(-r * 0.8, r * 0.38);
      ctx.lineTo(-r * 0.45, r * 0.72);
      ctx.stroke();
      break;
    }
    case 'noose': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.0);
      ctx.lineTo(0, -r * 0.32);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, r * 0.34, r * 0.52, r * 0.64, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.lineTo(r * 0.78, 0);
      ctx.lineTo(0, r * 1.05);
      ctx.lineTo(-r * 0.78, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function renderCardTextures(
  role: RoleDefinition,
  dossierIndex: number,
  totalRoles: number,
  plateImg: HTMLImageElement | null
): { frontCanvas: HTMLCanvasElement; backCanvas: HTMLCanvasElement } {
  const W = 768;
  const H = 1120;
  const accent = getFactionAccent(role.faction);
  const brass = '#D4B47C';
  const bone = '#F0ECE4';
  const muted = '#9B948A';

  // ── FRONT TEXTURE (FULL-BLEED CINEMA POSTER CARD) ──────────────────────
  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = W;
  frontCanvas.height = H;
  const fctx = frontCanvas.getContext('2d')!;

  // Deep obsidian base before photograph loads
  const bgGrad = fctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#141216');
  bgGrad.addColorStop(0.5, '#09090B');
  bgGrad.addColorStop(1, '#120F13');
  fctx.fillStyle = bgGrad;
  fctx.fillRect(0, 0, W, H);

  // Full-bleed cinema photograph taking up the ENTIRE card (0, 0, W, H)
  if (plateImg && plateImg.naturalWidth > 0 && plateImg.naturalHeight > 0) {
    const scale = Math.max(W / plateImg.naturalWidth, H / plateImg.naturalHeight);
    const drawW = plateImg.naturalWidth * scale;
    const drawH = plateImg.naturalHeight * scale;
    const dx = (W - drawW) / 2;
    // Anchor slightly upward so faces/eyes sit in the prime upper cinema frame
    const dy = (H - drawH) * 0.22;
    fctx.drawImage(plateImg, dx, dy, drawW, drawH);
  }

  // Subtle top cinema gradient for crisp header metadata readability
  const topScrim = fctx.createLinearGradient(0, 0, 0, 220);
  topScrim.addColorStop(0, 'rgba(6, 6, 8, 0.84)');
  topScrim.addColorStop(0.55, 'rgba(6, 6, 8, 0.36)');
  topScrim.addColorStop(1, 'rgba(6, 6, 8, 0)');
  fctx.fillStyle = topScrim;
  fctx.fillRect(0, 0, W, 220);

  // Smooth bottom cinema poster gradient leaving the full portrait crisp above
  const botScrim = fctx.createLinearGradient(0, H * 0.48, 0, H);
  botScrim.addColorStop(0, 'rgba(6, 6, 8, 0)');
  botScrim.addColorStop(0.32, 'rgba(6, 6, 8, 0.45)');
  botScrim.addColorStop(0.62, 'rgba(6, 6, 8, 0.86)');
  botScrim.addColorStop(1, 'rgba(5, 5, 7, 0.97)');
  fctx.fillStyle = botScrim;
  fctx.fillRect(0, H * 0.48, W, H * 0.52);

  // Subtle edge vignette to integrate the full-bleed still into the brass frame
  const edgeVignette = fctx.createRadialGradient(
    W * 0.5,
    H * 0.38,
    W * 0.34,
    W * 0.5,
    H * 0.46,
    H * 0.72
  );
  edgeVignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  edgeVignette.addColorStop(1, 'rgba(4, 4, 6, 0.46)');
  fctx.fillStyle = edgeVignette;
  fctx.fillRect(0, 0, W, H);

  // Architectural double-rule gold foil border etched over the full-bleed still
  fctx.strokeStyle = 'rgba(212, 180, 124, 0.76)';
  fctx.lineWidth = 2;
  fctx.strokeRect(24, 24, W - 48, H - 48);
  fctx.strokeStyle = 'rgba(212, 180, 124, 0.32)';
  fctx.lineWidth = 1;
  fctx.strokeRect(34, 34, W - 68, H - 68);

  // Top metadata header bar
  fctx.fillStyle = brass;
  fctx.font = '600 18px "IBM Plex Mono", monospace';
  fctx.textAlign = 'left';
  fctx.fillText(
    `FILE ${String(dossierIndex).padStart(2, '0')} / ${String(totalRoles).padStart(2, '0')}`,
    54,
    74
  );
  fctx.textAlign = 'right';
  fctx.fillStyle = '#DCD5C9';
  fctx.fillText(`TIER ${formatTierRoman(role.tier)} · ${role.faction.toUpperCase()}`, W - 54, 74);

  // Engraved medallion floating above lower cinema title block
  const medY = 742;
  fctx.save();
  fctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
  fctx.beginPath();
  fctx.arc(W / 2, medY, 44, 0, Math.PI * 2);
  fctx.fill();
  drawEmblemGlyph(fctx, role.emblem, W / 2, medY, 39, brass);
  fctx.restore();

  // Faction rule line & label
  fctx.fillStyle = accent;
  fctx.fillRect(W / 2 - 42, 804, 84, 3);

  fctx.textAlign = 'center';
  fctx.fillStyle = brass;
  fctx.font = '600 17px "IBM Plex Mono", monospace';
  fctx.fillText(getFactionLabel(role.faction).toUpperCase(), W / 2, 838);

  // Role Title in commanding broadsheet serif
  fctx.fillStyle = bone;
  const titleSize = role.name.length > 13 ? 52 : 62;
  fctx.font = `600 ${titleSize}px Georgia, "Times New Roman", serif`;
  fctx.fillText(role.name.toUpperCase(), W / 2, 908);

  // Tagline in italic editorial serif
  fctx.fillStyle = '#DFD8CC';
  fctx.font = 'italic 23px Georgia, "Times New Roman", serif';
  wrapCanvasText(fctx, `“${role.tagline}”`, W / 2, 956, W - 140, 32, 2);

  // Footer micro-rule
  fctx.strokeStyle = 'rgba(240, 236, 228, 0.18)';
  fctx.beginPath();
  fctx.moveTo(54, H - 78);
  fctx.lineTo(W - 54, H - 78);
  fctx.stroke();

  fctx.fillStyle = muted;
  fctx.font = '500 15px "IBM Plex Mono", monospace';
  fctx.textAlign = 'left';
  fctx.fillText('THE VELVET SYNDICATE', 54, H - 50);
  fctx.textAlign = 'right';
  fctx.fillStyle = brass;
  fctx.fillText('CLICK TO FLIP DOSSIER', W - 54, H - 50);

  // ── BACK TEXTURE (CLASSIFIED REVERSE) ───────────────────────────────────
  const backCanvas = document.createElement('canvas');
  backCanvas.width = W;
  backCanvas.height = H;
  const bctx = backCanvas.getContext('2d')!;

  bctx.fillStyle = '#0B0B0D';
  bctx.fillRect(0, 0, W, H);

  bctx.strokeStyle = 'rgba(212, 180, 124, 0.72)';
  bctx.lineWidth = 2;
  bctx.strokeRect(28, 28, W - 56, H - 56);
  bctx.strokeStyle = 'rgba(212, 180, 124, 0.25)';
  bctx.lineWidth = 1;
  bctx.strokeRect(40, 40, W - 80, H - 80);

  // Header
  bctx.textAlign = 'left';
  bctx.fillStyle = accent;
  bctx.font = '600 18px "IBM Plex Mono", monospace';
  bctx.fillText('CLASSIFIED REVERSE · CASE INTEL', 68, 92);

  bctx.fillStyle = bone;
  bctx.font = '600 46px Georgia, "Times New Roman", serif';
  bctx.fillText(role.name.toUpperCase(), 68, 156);

  bctx.strokeStyle = 'rgba(240, 236, 228, 0.16)';
  bctx.beginPath();
  bctx.moveTo(68, 182);
  bctx.lineTo(W - 68, 182);
  bctx.stroke();

  // Section 1: Night Ability
  bctx.fillStyle = brass;
  bctx.font = '600 17px "IBM Plex Mono", monospace';
  bctx.fillText('01 · NIGHT MANDATE', 68, 230);
  bctx.fillStyle = bone;
  bctx.font = '400 24px system-ui, -apple-system, sans-serif';
  let cursorY = wrapCanvasText(bctx, role.ability, 68, 272, W - 136, 36, 5);

  cursorY += 22;
  bctx.strokeStyle = 'rgba(240, 236, 228, 0.12)';
  bctx.beginPath();
  bctx.moveTo(68, cursorY);
  bctx.lineTo(W - 68, cursorY);
  bctx.stroke();

  // Section 2: How to Bluff
  cursorY += 42;
  bctx.fillStyle = brass;
  bctx.font = '600 17px "IBM Plex Mono", monospace';
  bctx.fillText('02 · HOW TO BLUFF', 68, cursorY);
  bctx.fillStyle = '#D5CFC5';
  bctx.font = '400 22px system-ui, -apple-system, sans-serif';
  cursorY = wrapCanvasText(bctx, role.howToBluff, 68, cursorY + 38, W - 136, 33, 4);

  cursorY += 20;
  bctx.strokeStyle = 'rgba(240, 236, 228, 0.12)';
  bctx.beginPath();
  bctx.moveTo(68, cursorY);
  bctx.lineTo(W - 68, cursorY);
  bctx.stroke();

  // Section 3: How to Counter
  cursorY += 42;
  bctx.fillStyle = brass;
  bctx.font = '600 17px "IBM Plex Mono", monospace';
  bctx.fillText('03 · HOW TO COUNTER', 68, cursorY);
  bctx.fillStyle = '#D5CFC5';
  bctx.font = '400 22px system-ui, -apple-system, sans-serif';
  wrapCanvasText(bctx, role.howToCounter, 68, cursorY + 38, W - 136, 33, 4);

  // Bottom tabular tactical ledger
  const ledgerY = H - 188;
  bctx.strokeStyle = 'rgba(212, 180, 124, 0.35)';
  bctx.strokeRect(68, ledgerY, W - 136, 92);

  const cols = [
    { label: 'NIGHT STAGE', val: role.nightPriority === 0 ? 'DAY' : `STAGE ${role.nightPriority}` },
    { label: 'DEFENSE', val: `TIER ${role.passiveDefense}` },
    { label: 'VISITOR', val: role.isPhysicalVisitor ? 'YES' : 'NO' },
    { label: 'WEIGHT', val: `${role.powerWeight > 0 ? '+' : ''}${role.powerWeight.toFixed(1)}` },
  ];
  const colW = (W - 136) / cols.length;
  cols.forEach((col, i) => {
    const cx = 68 + i * colW + colW / 2;
    if (i > 0) {
      bctx.strokeStyle = 'rgba(212, 180, 124, 0.22)';
      bctx.beginPath();
      bctx.moveTo(68 + i * colW, ledgerY);
      bctx.lineTo(68 + i * colW, ledgerY + 92);
      bctx.stroke();
    }
    bctx.textAlign = 'center';
    bctx.fillStyle = muted;
    bctx.font = '500 14px "IBM Plex Mono", monospace';
    bctx.fillText(col.label, cx, ledgerY + 34);
    bctx.fillStyle = bone;
    bctx.font = '600 22px "IBM Plex Mono", monospace';
    bctx.fillText(col.val, cx, ledgerY + 68);
  });

  bctx.textAlign = 'center';
  bctx.fillStyle = brass;
  bctx.font = '500 15px "IBM Plex Mono", monospace';
  bctx.fillText('CLICK TO RETURN TO FRONT PLATE', W / 2, H - 56);

  return { frontCanvas, backCanvas };
}

const FOIL_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FOIL_FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform vec2 uTilt;
  uniform float uTime;
  uniform vec3 uFactionColor;
  uniform vec3 uBrassColor;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vec4 base = texture2D(uMap, vUv);
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);

    // Overhead candlelit directional specular
    vec3 lightDir = normalize(vec3(uTilt.x * 1.4 + 0.15, 0.75 - uTilt.y * 0.9, 1.35));
    vec3 H = normalize(lightDir + V);
    float spec = pow(max(dot(N, H), 0.0), 28.0);

    // Diagonal brushed-brass holographic sheen band reacting to pointer tilt
    float diag = dot(vUv - 0.5, vec2(0.82, 0.57));
    float sweepPos = (uTilt.x * 0.55 - uTilt.y * 0.35) + sin(uTime * 0.65) * 0.06;
    float sheen = exp(-pow((diag - sweepPos) * 5.2, 2.0));

    // Micro engraving shimmer weighted onto bright brass border/typography pixels
    float luma = dot(base.rgb, vec3(0.299, 0.587, 0.114));
    float foilMask = smoothstep(0.26, 0.78, luma);
    float holoWave = 0.5 + 0.5 * sin(vUv.x * 26.0 + vUv.y * 18.0 + uTilt.x * 6.0);
    vec3 holoTint = mix(uBrassColor, uFactionColor * 1.35 + vec3(0.18), holoWave * 0.32);

    // Subtle candlelit Fresnel edge rim
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    vec3 color = base.rgb;
    color += holoTint * sheen * (0.14 + foilMask * 0.38);
    color += uBrassColor * spec * (0.16 + foilMask * 0.34);
    color += mix(uBrassColor, uFactionColor, 0.55) * fresnel * 0.42;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function SyndicateHoloCard({
  role,
  dossierIndex,
  totalRoles,
  flipped,
  onToggleFlip,
  compact = false,
  className = '',
}: SyndicateHoloCardProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    targetTiltX: 0,
    targetTiltY: 0,
    curTiltX: 0,
    curTiltY: 0,
    targetFlipY: flipped ? Math.PI : 0,
    curFlipY: flipped ? Math.PI : 0,
    dealScale: 1,
    swapPulse: 0,
    isHovering: false,
  });

  const sceneApiRef = useRef<{
    updateRoleTextures: (
      nextRole: RoleDefinition,
      idx: number,
      total: number
    ) => void;
    requestRender: () => void;
  } | null>(null);

  // Sync flip target smoothly without tearing down WebGL
  useEffect(() => {
    stateRef.current.targetFlipY = flipped ? Math.PI : 0;
    sceneApiRef.current?.requestRender();
  }, [flipped]);

  // Update textures & deal impulse whenever role changes
  useEffect(() => {
    stateRef.current.swapPulse = 1;
    sceneApiRef.current?.updateRoleTextures(role, dossierIndex, totalRoles);
    sceneApiRef.current?.requestRender();
  }, [role, dossierIndex, totalRoles]);

  // Mount Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    renderer.setSize(width, height, false);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio environment map on hardware GPU; software WebGL uses calibrated key+hemi lights for instant startup
    let envTexture: THREE.Texture | null = null;
    if (!isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      scene.environmentIntensity = 0.52;
      pmrem.dispose();
    }

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.05, compact ? 5.65 : 5.45);

    // Warm key + cool hemisphere lighting for physical metallic rim bezel
    const keyLight = new THREE.DirectionalLight(0xffe6c2, 2.2);
    keyLight.position.set(2.4, 3.6, 4.0);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x6b7fa3, 0x161210, 0.9);
    scene.add(hemiLight);

    // Card assembly (3-part composite: Brass chamfered frame + Front Shader Plate + Back Shader Plate)
    const cardGroup = new THREE.Group();
    scene.add(cardGroup);

    const cardW = 2.18;
    const cardH = 3.18;
    const cardDepth = 0.048;

    const frameGeom = new THREE.BoxGeometry(cardW + 0.032, cardH + 0.032, cardDepth);
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xb89455,
      metalness: isSoftwareGl ? 0.35 : 0.78,
      roughness: isSoftwareGl ? 0.42 : 0.34,
    });
    const frameMesh = new THREE.Mesh(frameGeom, frameMat);
    cardGroup.add(frameMesh);

    const initialTextures = renderCardTextures(role, dossierIndex, totalRoles, null);
    const frontTex = new THREE.CanvasTexture(initialTextures.frontCanvas);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const backTex = new THREE.CanvasTexture(initialTextures.backCanvas);
    backTex.colorSpace = THREE.SRGBColorSpace;
    backTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const factionColor = new THREE.Color(getFactionAccent(role.faction));
    const brassColor = new THREE.Color('#D4B47C');

    const frontMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: frontTex },
        uTilt: { value: new THREE.Vector2(0, 0) },
        uTime: { value: 0 },
        uFactionColor: { value: factionColor.clone() },
        uBrassColor: { value: brassColor.clone() },
      },
      vertexShader: FOIL_VERTEX_SHADER,
      fragmentShader: FOIL_FRAGMENT_SHADER,
    });

    const backMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: backTex },
        uTilt: { value: new THREE.Vector2(0, 0) },
        uTime: { value: 0 },
        uFactionColor: { value: factionColor.clone() },
        uBrassColor: { value: brassColor.clone() },
      },
      vertexShader: FOIL_VERTEX_SHADER,
      fragmentShader: FOIL_FRAGMENT_SHADER,
    });

    const faceGeom = new THREE.PlaneGeometry(cardW, cardH);
    const frontMesh = new THREE.Mesh(faceGeom, frontMat);
    frontMesh.position.z = cardDepth / 2 + 0.002;
    cardGroup.add(frontMesh);

    const backMesh = new THREE.Mesh(faceGeom, backMat);
    backMesh.position.z = -(cardDepth / 2 + 0.002);
    backMesh.rotation.y = Math.PI;
    cardGroup.add(backMesh);

    // Subtle candlelit dust/ember motes behind the card
    const emberCount = 28;
    const emberPos = new Float32Array(emberCount * 3);
    const emberPhase = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i += 1) {
      emberPos[i * 3] = (Math.random() - 0.5) * 4.4;
      emberPos[i * 3 + 1] = (Math.random() - 0.5) * 4.4;
      emberPos[i * 3 + 2] = -0.6 - Math.random() * 1.4;
      emberPhase[i] = Math.random() * Math.PI * 2;
    }
    const emberGeom = new THREE.BufferGeometry();
    emberGeom.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    emberGeom.setAttribute('aPhase', new THREE.BufferAttribute(emberPhase, 1));

    const emberMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#D4B47C') },
      },
      vertexShader: `
        attribute float aPhase;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * 0.14 + aPhase, 4.4) - 2.2;
          p.x += sin(uTime * 0.45 + aPhase) * 0.12;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (18.0 / -mvPos.z) * (0.6 + 0.4 * sin(uTime + aPhase));
          vAlpha = 0.25 + 0.35 * sin(uTime * 1.2 + aPhase);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          float soft = smoothstep(0.5, 0.08, d);
          gl_FragColor = vec4(uColor, soft * vAlpha * 0.65);
        }
      `,
    });
    const embers = new THREE.Points(emberGeom, emberMat);
    scene.add(embers);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let loadToken = 0;

    const updateRoleTextures = (
      nextRole: RoleDefinition,
      idx: number,
      total: number
    ) => {
      loadToken += 1;
      const token = loadToken;
      const nextColor = new THREE.Color(getFactionAccent(nextRole.faction));
      frontMat.uniforms['uFactionColor']?.value.copy(nextColor);
      backMat.uniforms['uFactionColor']?.value.copy(nextColor);

      const applyCanvases = (img: HTMLImageElement | null) => {
        if (disposed || token !== loadToken) return;
        const { frontCanvas, backCanvas } = renderCardTextures(
          nextRole,
          idx,
          total,
          img
        );
        const fCtx = (frontTex.image as HTMLCanvasElement).getContext('2d');
        const bCtx = (backTex.image as HTMLCanvasElement).getContext('2d');
        if (fCtx) {
          fCtx.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
          fCtx.drawImage(frontCanvas, 0, 0);
          frontTex.needsUpdate = true;
        }
        if (bCtx) {
          bCtx.clearRect(0, 0, backCanvas.width, backCanvas.height);
          bCtx.drawImage(backCanvas, 0, 0);
          backTex.needsUpdate = true;
        }
        if (isSoftwareGl || prefersReducedMotion) {
          stepAndRender(performance.now());
        }
        requestRender();
      };

      // Paint immediately with vector/gradient fallback, then composite noir still plate when loaded
      applyCanvases(null);
      const plateSrc = getRoleStillPlate(nextRole);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => applyCanvases(img);
      img.src = plateSrc;
    };

    // On-demand / paced rendering following threejs skill for software WebGL stability
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let elapsed = 0;
    let lastTs = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function stepAndRender(now: number): boolean {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      const st = stateRef.current;
      const idleTiltX =
        !st.isHovering && !prefersReducedMotion && !isSoftwareGl
          ? Math.sin(elapsed * 0.75) * 0.14
          : 0;
      const idleTiltY =
        !st.isHovering && !prefersReducedMotion && !isSoftwareGl
          ? Math.cos(elapsed * 0.55) * 0.08
          : 0;

      const destX = st.isHovering ? st.targetTiltX : idleTiltX;
      const destY = st.isHovering ? st.targetTiltY : idleTiltY;

      st.curTiltX = THREE.MathUtils.damp(st.curTiltX, destX, 7.5, dt);
      st.curTiltY = THREE.MathUtils.damp(st.curTiltY, destY, 7.5, dt);
      st.curFlipY = THREE.MathUtils.damp(st.curFlipY, st.targetFlipY, 8.5, dt);

      if (st.swapPulse > 0.001) {
        st.swapPulse = THREE.MathUtils.damp(st.swapPulse, 0, 10, dt);
      } else {
        st.swapPulse = 0;
      }

      const flipDir = Math.cos(st.curFlipY) >= 0 ? 1 : -1;
      cardGroup.rotation.y = st.curFlipY + st.curTiltX * 0.34;
      cardGroup.rotation.x = -st.curTiltY * 0.24 * flipDir;
      cardGroup.rotation.z = -st.curTiltX * 0.04;
      cardGroup.position.y =
        (!prefersReducedMotion && !isSoftwareGl ? Math.sin(elapsed * 1.1) * 0.05 : 0) -
        st.swapPulse * 0.14;
      const s = 1 - st.swapPulse * 0.045;
      cardGroup.scale.set(s, s, s);

      frontMat.uniforms['uTilt']?.value.set(st.curTiltX, st.curTiltY);
      if (frontMat.uniforms['uTime']) frontMat.uniforms['uTime'].value = elapsed;
      backMat.uniforms['uTilt']?.value.set(-st.curTiltX, st.curTiltY);
      if (backMat.uniforms['uTime']) backMat.uniforms['uTime'].value = elapsed;
      if (emberMat.uniforms['uTime']) emberMat.uniforms['uTime'].value = elapsed;

      renderer.render(scene, camera);

      const settling =
        Math.abs(st.curTiltX - destX) > 0.003 ||
        Math.abs(st.curTiltY - destY) > 0.003 ||
        Math.abs(st.curFlipY - st.targetFlipY) > 0.004 ||
        st.swapPulse > 0.005;

      return settling;
    }

    function requestRender() {
      if (disposed) return;
      if (isSoftwareGl || prefersReducedMotion) {
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = window.requestAnimationFrame((now) => {
          if (disposed) return;
          renderDirty = false;
          const stillSettling = stepAndRender(now);
          const done = () => {
            renderBusy = false;
            if (!disposed && (renderDirty || stillSettling)) {
              requestRender();
            }
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      }
    }

    function gpuLoop(now: number) {
      if (disposed) return;
      stepAndRender(now);
      frameId = window.requestAnimationFrame(gpuLoop);
    }

    sceneApiRef.current = { updateRoleTextures, requestRender };
    updateRoleTextures(role, dossierIndex, totalRoles);
    // Guarantee an immediate first paint in the preserved drawing buffer
    stepAndRender(performance.now());

    if (isSoftwareGl || prefersReducedMotion) {
      requestRender();
    } else {
      frameId = window.requestAnimationFrame(gpuLoop);
    }

    let lastW = width;
    let lastH = height;
    let resizeRafId = 0;
    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(240, Math.floor(entry.contentRect.width));
      const h = Math.max(300, Math.floor(entry.contentRect.height));
      if (w === lastW && h === lastH) return;
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        if (disposed) return;
        if (w === lastW && h === lastH) return;
        lastW = w;
        lastH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        stepAndRender(performance.now());
        requestRender();
      });
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      sceneApiRef.current = null;
      resizeObserver.disconnect();
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      frameGeom.dispose();
      frameMat.dispose();
      faceGeom.dispose();
      frontMat.dispose();
      backMat.dispose();
      frontTex.dispose();
      backTex.dispose();
      emberGeom.dispose();
      emberMat.dispose();
      envTexture?.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
    // Mount once; role/flip updates flow through refs & texture updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    stateRef.current.isHovering = true;
    stateRef.current.targetTiltX = Math.max(-1, Math.min(1, nx));
    stateRef.current.targetTiltY = Math.max(-1, Math.min(1, ny));
    sceneApiRef.current?.requestRender();
  };

  const handlePointerLeave = () => {
    stateRef.current.isHovering = false;
    stateRef.current.targetTiltX = 0;
    stateRef.current.targetTiltY = 0;
    sceneApiRef.current?.requestRender();
  };

  if (webglFailed) {
    const fallbackAccent = getFactionAccent(role.faction);
    return (
      <button
        type="button"
        onClick={onToggleFlip}
        aria-label={`Inspect ${role.name} dossier card`}
        className={`relative w-full max-w-[300px] aspect-[768/1120] border border-[#D4B47C]/65 bg-[#0C0B0E] p-5 text-left flex flex-col justify-between overflow-hidden ${className}`}
      >
        <img
          src={getRoleStillPlate(role)}
          alt={`${role.name} cinema still`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(6,6,8,0.72) 0%, rgba(6,6,8,0.08) 32%, rgba(6,6,8,0.58) 66%, rgba(5,5,7,0.96) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 border border-[#D4B47C]/40"
        />
        <div className="relative flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-[#D4B47C]">
          <span>
            FILE {String(dossierIndex).padStart(2, '0')} / {String(totalRoles).padStart(2, '0')}
          </span>
          <span className="uppercase text-[#DDD6CA]">{role.faction}</span>
        </div>
        <div className="relative flex flex-col items-center text-center mt-auto pt-12 pb-3">
          <div
            className="w-10 h-10 rounded-full border border-[#D4B47C]/65 bg-[#09090B]/90 flex items-center justify-center mb-2.5"
            style={{ color: fallbackAccent }}
          >
            <RoleIcon emblem={role.emblem} className="w-4 h-4" />
          </div>
          <p className="font-display text-2xl tracking-tight text-[#F0ECE4]">
            {role.name}
          </p>
          <p className="mt-1 text-xs italic text-[#D8D0C4]">“{role.tagline}”</p>
          {flipped && (
            <p className="mt-2.5 text-xs leading-relaxed text-[#E4DFD6] border-t border-[#F0ECE4]/18 pt-2.5 text-left">
              {role.ability}
            </p>
          )}
        </div>
        <span className="relative font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4B47C]">
          {flipped ? 'Click for Front Plate' : 'Click to Flip Dossier'}
        </span>
      </button>
    );
  }

  return (
    <div
      data-testid="syndicate-holo-card"
      data-role-id={role.id}
      data-flipped={String(flipped)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onToggleFlip}
      role="button"
      tabIndex={0}
      aria-label={`${role.name} dossier card. ${flipped ? 'Showing classified back.' : 'Showing front plate.'} Press Enter or click to flip.`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggleFlip();
        }
      }}
      className={`relative w-full cursor-pointer select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C] ${
        compact ? 'h-[350px] sm:h-[390px]' : 'h-[385px] sm:h-[440px] lg:h-[460px]'
      } ${className}`}
    >
      {/* Dedicated isolated WebGL canvas container (zero sibling overlays with backdrop-blur) */}
      <div ref={mountRef} className="relative w-full h-full overflow-hidden" />
    </div>
  );
}
