'use client';

import { useEffect, useRef, useState } from 'react';
import type * as ThreeTypes from 'three';
import type { RoleDefinition } from '@velvet/engine';
import { playParlorSfx } from './ParlorAudioController';

interface SyndicateHoloCardProps {
  role: RoleDefinition;
  flipped: boolean;
  onToggleFlip: () => void;
  heightClassName?: string;
}

const FACTION_PALETTE: Record<
  RoleDefinition['faction'],
  { hex: string; rgb: [number, number, number]; label: string; accent: string; plate: string }
> = {
  syndicate: {
    hex: '#A61C26',
    rgb: [0.72, 0.14, 0.19],
    label: 'THE SYNDICATE',
    accent: '#D4B47C',
    plate: '/noir/vol-syndicate.jpg',
  },
  town: {
    hex: '#3D6085',
    rgb: [0.3, 0.48, 0.68],
    label: 'THE TOWN',
    accent: '#E2E6EC',
    plate: '/noir/vol-town.jpg',
  },
  neutral: {
    hex: '#B87D3B',
    rgb: [0.78, 0.54, 0.26],
    label: 'THE NEUTRALS',
    accent: '#E2C38B',
    plate: '/noir/vol-neutral.jpg',
  },
};

const TIER_ROMAN: Record<RoleDefinition['tier'], string> = {
  1: 'TIER I · CLASSIC',
  2: 'TIER II · TACTICAL',
  3: 'TIER III · CHAOS',
};

const plateCache = new Map<string, HTMLImageElement>();

function loadPlateImage(src: string): Promise<HTMLImageElement | null> {
  if (plateCache.has(src)) return Promise.resolve(plateCache.get(src)!);
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      plateCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(' ');
  let line = '';
  let drawn = 0;
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i]!;
    if (ctx.measureText(test).width > maxWidth && line) {
      drawn++;
      if (drawn >= maxLines) {
        ctx.fillText(line.trim() + '…', x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line.trim(), x, curY);
      line = words[i]!;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line.trim(), x, curY);
    curY += lineHeight;
  }
  return curY;
}

function buildRoleTexture(
  THREE: typeof ThreeTypes,
  role: RoleDefinition,
  side: 'front' | 'back',
  plateImg: HTMLImageElement | null
): ThreeTypes.CanvasTexture {
  const W = 768;
  const H = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const pal = FACTION_PALETTE[role.faction];

  // Deep obsidian textured stock
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#141215');
  bg.addColorStop(0.5, '#0A090B');
  bg.addColorStop(1, '#060607');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle guilloche diagonal engraving
  ctx.save();
  ctx.strokeStyle = 'rgba(212, 180, 124, 0.055)';
  ctx.lineWidth = 1;
  for (let x = -H; x < W + H; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + H * 0.45, H);
    ctx.stroke();
  }
  ctx.restore();

  // Outer brass foil double-rule border
  ctx.strokeStyle = 'rgba(212, 180, 124, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.strokeStyle = 'rgba(240, 236, 228, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(34, 34, W - 68, H - 68);

  // Engraved corner brackets
  ctx.strokeStyle = '#D4B47C';
  ctx.lineWidth = 3;
  const corners = [
    [22, 22, 1, 1],
    [W - 22, 22, -1, 1],
    [22, H - 22, 1, -1],
    [W - 22, H - 22, -1, -1],
  ] as const;
  corners.forEach(([cx, cy, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * 28);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * 28, cy);
    ctx.stroke();
  });

  if (side === 'front') {
    // Top broadsheet metadata bar
    ctx.fillStyle = '#A8A39B';
    ctx.font = '500 19px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(pal.label, 58, 82);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#D4B47C';
    ctx.fillText(TIER_ROMAN[role.tier], W - 58, 82);

    ctx.strokeStyle = 'rgba(240, 236, 228, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(54, 106);
    ctx.lineTo(W - 54, 106);
    ctx.stroke();

    // Photographic 35mm Noir Crime-Scene Plate
    const px = 56;
    const py = 136;
    const pw = W - 112;
    const ph = 500;
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();

    if (plateImg && plateImg.naturalWidth > 0) {
      const scale = Math.max(pw / plateImg.naturalWidth, ph / plateImg.naturalHeight);
      const dw = plateImg.naturalWidth * scale;
      const dh = plateImg.naturalHeight * scale;
      ctx.drawImage(plateImg, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
      // Deep chiaroscuro color grade + vignette
      const vig = ctx.createRadialGradient(W / 2, py + ph * 0.42, 60, W / 2, py + ph * 0.5, pw * 0.72);
      vig.addColorStop(0, `${pal.hex}20`);
      vig.addColorStop(0.65, 'rgba(7,7,8,0.42)');
      vig.addColorStop(1, 'rgba(7,7,8,0.92)');
      ctx.fillStyle = vig;
      ctx.fillRect(px, py, pw, ph);
    } else {
      const fallback = ctx.createRadialGradient(W / 2, py + ph * 0.4, 20, W / 2, py + ph * 0.45, 300);
      fallback.addColorStop(0, `${pal.hex}48`);
      fallback.addColorStop(1, '#070708');
      ctx.fillStyle = fallback;
      ctx.fillRect(px, py, pw, ph);
    }

    // Subtle brass crosshair reticles inside photographic plate
    ctx.strokeStyle = 'rgba(212, 180, 124, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(W / 2, py + ph / 2, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = 'rgba(212, 180, 124, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, py, pw, ph);

    // Role Name in monumental Bodoni Moda
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F0ECE4';
    ctx.font = '600 68px "Bodoni Moda", "Didot", Georgia, serif';
    ctx.fillText(role.name.toUpperCase(), W / 2, 738);

    // Faction accent rule
    ctx.strokeStyle = pal.hex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 76, 766);
    ctx.lineTo(W / 2 + 76, 766);
    ctx.stroke();

    // Italic editorial tagline
    ctx.fillStyle = '#D4B47C';
    ctx.font = 'italic 30px "Bodoni Moda", "Didot", Georgia, serif';
    wrapCanvasText(ctx, `“${role.tagline}”`, W / 2, 824, W - 124, 42, 3);

    // Bottom dossier ledger line
    ctx.strokeStyle = 'rgba(240, 236, 228, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(54, H - 114);
    ctx.lineTo(W - 54, H - 114);
    ctx.stroke();

    ctx.fillStyle = '#8E8A84';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`STAGE ${role.nightPriority > 0 ? `0${role.nightPriority}` : 'DAY'}`, 58, H - 70);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F0ECE4';
    ctx.fillText('CLICK TO FLIP DOSSIER ↻', W - 58, H - 70);
  } else {
    // BACK SIDE — CLASSIFIED DOSSIER INTEL
    ctx.textAlign = 'left';
    ctx.fillStyle = '#D4B47C';
    ctx.font = '600 20px "IBM Plex Mono", monospace';
    ctx.fillText(`CLASSIFIED CASE FILE · ${role.name.toUpperCase()}`, 58, 84);

    ctx.strokeStyle = 'rgba(240, 236, 228, 0.18)';
    ctx.beginPath();
    ctx.moveTo(54, 110);
    ctx.lineTo(W - 54, 110);
    ctx.stroke();

    let y = 166;
    const drawSection = (heading: string, body: string, maxLines: number) => {
      ctx.fillStyle = '#D4B47C';
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      ctx.fillText(heading, 58, y);
      y += 34;
      ctx.fillStyle = '#F0ECE4';
      ctx.font = '400 25px "Plus Jakarta Sans", sans-serif';
      y = wrapCanvasText(ctx, body, 58, y, W - 116, 36, maxLines);
      y += 28;
      ctx.strokeStyle = 'rgba(240, 236, 228, 0.12)';
      ctx.beginPath();
      ctx.moveTo(58, y - 14);
      ctx.lineTo(W - 58, y - 14);
      ctx.stroke();
      y += 18;
    };

    drawSection('NIGHT ABILITY', role.ability, 5);
    drawSection('HOW TO BLUFF', role.howToBluff, 4);
    drawSection('HOW TO COUNTER', role.howToCounter, 4);

    ctx.fillStyle = pal.hex;
    ctx.fillRect(58, H - 104, 12, 34);
    ctx.fillStyle = '#F0ECE4';
    ctx.font = '600 20px "IBM Plex Mono", monospace';
    ctx.fillText(
      `${pal.label} · WEIGHT ${role.powerWeight > 0 ? `+${role.powerWeight}` : role.powerWeight}`,
      84,
      H - 80
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const HOLO_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

// ThreeUI-inspired holographic prismatic foil + candlelit specular + Fresnel rim shader
const HOLO_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uPointer;
  uniform float uTime;
  uniform vec3 uFactionColor;
  uniform float uBackFace;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  vec3 foilIridescence(float phase) {
    // Restrained luxury palette: champagne brass -> rose copper -> warm pearl -> oxblood glint
    vec3 a = vec3(0.76, 0.62, 0.44);
    vec3 b = vec3(0.24, 0.18, 0.16);
    vec3 c = vec3(1.0, 0.9, 0.75);
    vec3 d = vec3(0.05, 0.22, 0.48);
    return a + b * cos(6.28318 * (c * phase + d));
  }

  void main() {
    vec2 uv = uBackFace > 0.5 ? vec2(1.0 - vUv.x, vUv.y) : vUv;
    vec4 baseTex = texture2D(uMap, uv);

    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(vec3(uPointer.x * 1.6, 0.85 - uPointer.y * 1.25, 1.9));
    vec3 H = normalize(L + V);

    float ndoth = max(dot(N, H), 0.0);
    float specSharp = pow(ndoth, 46.0);
    float specBroad = pow(ndoth, 12.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

    // Prismatic foil interference bands reacting to pointer tilt
    float diag = uv.x * 3.8 + uv.y * 2.4 - (uPointer.x * 2.8 + uPointer.y * 1.9) + uTime * 0.35;
    float foilMask = smoothstep(0.45, 0.98, sin(diag) * 0.5 + 0.5);
    float microLine = sin(uv.y * 320.0 + uPointer.x * 18.0) * 0.02;

    // Mask stronger foil onto bright gold typography & border regions
    float luma = dot(baseTex.rgb, vec3(0.299, 0.587, 0.114));
    float metallicBoost = smoothstep(0.22, 0.75, luma);

    vec3 iri = foilIridescence(diag * 0.22 + fresnel * 0.6);
    vec3 brass = vec3(0.84, 0.71, 0.49);

    vec3 color = baseTex.rgb
      + iri * (foilMask * 0.14 * (0.4 + metallicBoost))
      + brass * (specSharp * 0.48 + specBroad * 0.09 + microLine)
      + uFactionColor * (fresnel * 0.52);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function SyndicateHoloCard({
  role,
  flipped,
  onToggleFlip,
  heightClassName = 'h-[440px] sm:h-[520px]',
}: SyndicateHoloCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const flippedRef = useRef(flipped);
  const roleRef = useRef(role);
  const pointerRef = useRef({ x: 0, y: 0 });
  const threeRef = useRef<typeof ThreeTypes | null>(null);
  const frontMatRef = useRef<ThreeTypes.ShaderMaterial | null>(null);
  const backMatRef = useRef<ThreeTypes.ShaderMaterial | null>(null);
  const rimLightRef = useRef<ThreeTypes.PointLight | null>(null);
  const swapSpinRef = useRef(0);
  const [fallbackMode, setFallbackMode] = useState(false);

  flippedRef.current = flipped;
  roleRef.current = role;

  useEffect(() => {
    const THREE = threeRef.current;
    const frontMat = frontMatRef.current;
    const backMat = backMatRef.current;
    if (!THREE || !frontMat || !backMat) return;

    let cancelled = false;
    const pal = FACTION_PALETTE[role.faction];
    void loadPlateImage(pal.plate).then((plateImg) => {
      if (cancelled) return;
      const oldFront = frontMat.uniforms.uMap?.value as ThreeTypes.Texture | undefined;
      const oldBack = backMat.uniforms.uMap?.value as ThreeTypes.Texture | undefined;

      const newFront = buildRoleTexture(THREE, role, 'front', plateImg);
      const newBack = buildRoleTexture(THREE, role, 'back', plateImg);

      frontMat.uniforms.uMap!.value = newFront;
      backMat.uniforms.uMap!.value = newBack;
      frontMat.uniforms.uFactionColor!.value = new THREE.Vector3(...pal.rgb);
      backMat.uniforms.uFactionColor!.value = new THREE.Vector3(...pal.rgb);

      if (rimLightRef.current) rimLightRef.current.color.set(pal.hex);
      swapSpinRef.current = 0.72;

      oldFront?.dispose();
      oldBack?.dispose();
    });

    return () => {
      cancelled = true;
    };
  }, [role]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setFallbackMode(true);
      return;
    }

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    void (async () => {
      try {
        const curRole = roleRef.current;
        const pal = FACTION_PALETTE[curRole.faction];
        const [THREE, plateImg] = await Promise.all([
          import('three'),
          loadPlateImage(pal.plate),
        ]);
        if (cancelled || !container) return;
        threeRef.current = THREE;

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(container.clientWidth, container.clientHeight);
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
          33,
          container.clientWidth / Math.max(container.clientHeight, 1),
          0.1,
          30
        );
        camera.position.set(0, 0, 5.25);

        const rimLight = new THREE.PointLight(pal.hex, 2.8, 12);
        rimLight.position.set(0, 1.9, -1.6);
        scene.add(rimLight);
        rimLightRef.current = rimLight;

        const keyLight = new THREE.DirectionalLight(0xffe6bd, 2.2);
        keyLight.position.set(1.6, 2.6, 3.2);
        scene.add(keyLight);

        const cardGroup = new THREE.Group();
        scene.add(cardGroup);

        const frontTex = buildRoleTexture(THREE, curRole, 'front', plateImg);
        const backTex = buildRoleTexture(THREE, curRole, 'back', plateImg);

        const frontMat = new THREE.ShaderMaterial({
          vertexShader: HOLO_VERT,
          fragmentShader: HOLO_FRAG,
          uniforms: {
            uMap: { value: frontTex },
            uPointer: { value: new THREE.Vector2(0, 0) },
            uTime: { value: 0 },
            uFactionColor: { value: new THREE.Vector3(...pal.rgb) },
            uBackFace: { value: 0 },
          },
        });
        const backMat = new THREE.ShaderMaterial({
          vertexShader: HOLO_VERT,
          fragmentShader: HOLO_FRAG,
          uniforms: {
            uMap: { value: backTex },
            uPointer: { value: new THREE.Vector2(0, 0) },
            uTime: { value: 0 },
            uFactionColor: { value: new THREE.Vector3(...pal.rgb) },
            uBackFace: { value: 1 },
          },
        });
        frontMatRef.current = frontMat;
        backMatRef.current = backMat;

        const cardW = 2.02;
        const cardH = 2.94;
        const cardD = 0.04;

        const frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(cardW, cardH), frontMat);
        frontPlane.position.z = cardD / 2 + 0.001;
        const backPlane = new THREE.Mesh(new THREE.PlaneGeometry(cardW, cardH), backMat);
        backPlane.rotation.y = Math.PI;
        backPlane.position.z = -(cardD / 2 + 0.001);

        const edgeMat = new THREE.MeshStandardMaterial({
          color: 0xd4b47c,
          metalness: 0.92,
          roughness: 0.2,
        });
        const core = new THREE.Mesh(new THREE.BoxGeometry(cardW, cardH, cardD), edgeMat);
        cardGroup.add(core, frontPlane, backPlane);

        // Rising golden candlelit ember sparks
        const moteCount = 48;
        const motePos = new Float32Array(moteCount * 3);
        for (let i = 0; i < moteCount; i++) {
          motePos[i * 3] = (Math.random() - 0.5) * 4.4;
          motePos[i * 3 + 1] = (Math.random() - 0.5) * 4.6;
          motePos[i * 3 + 2] = -0.6 - Math.random() * 1.8;
        }
        const moteGeo = new THREE.BufferGeometry();
        moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
        const moteMat = new THREE.PointsMaterial({
          color: 0xe6c78c,
          size: 0.036,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        });
        const motes = new THREE.Points(moteGeo, moteMat);
        scene.add(motes);

        let rafId = 0;
        const clock = new THREE.Clock();
        const curRot = { x: 0, y: 0 };
        const curPtr = { x: 0, y: 0 };

        const animate = () => {
          rafId = requestAnimationFrame(animate);
          const t = clock.getElapsedTime();

          curPtr.x += (pointerRef.current.x - curPtr.x) * 0.08;
          curPtr.y += (pointerRef.current.y - curPtr.y) * 0.08;
          swapSpinRef.current *= 0.88;

          const targetY =
            (flippedRef.current ? Math.PI : 0) + curPtr.x * 0.38 + swapSpinRef.current;
          const targetX = -curPtr.y * 0.26 + Math.sin(t * 0.85) * 0.025;

          curRot.x += (targetX - curRot.x) * 0.1;
          curRot.y += (targetY - curRot.y) * 0.1;

          cardGroup.rotation.set(curRot.x, curRot.y, Math.sin(t * 0.55) * 0.012);
          cardGroup.position.y = Math.sin(t * 1.05) * 0.06;

          frontMat.uniforms.uTime!.value = t;
          backMat.uniforms.uTime!.value = t;
          (frontMat.uniforms.uPointer!.value as ThreeTypes.Vector2).set(curPtr.x, curPtr.y);
          (backMat.uniforms.uPointer!.value as ThreeTypes.Vector2).set(curPtr.x, curPtr.y);

          const posAttr = moteGeo.getAttribute('position') as ThreeTypes.BufferAttribute;
          for (let i = 0; i < moteCount; i++) {
            let y = posAttr.getY(i) + 0.0045;
            if (y > 2.4) y = -2.4;
            posAttr.setY(i, y);
          }
          posAttr.needsUpdate = true;

          renderer.render(scene, camera);
        };
        animate();

        const onResize = () => {
          if (!container) return;
          const w = container.clientWidth;
          const h = Math.max(container.clientHeight, 1);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        window.addEventListener('resize', onResize);

        cleanup = () => {
          cancelAnimationFrame(rafId);
          window.removeEventListener('resize', onResize);
          frontTex.dispose();
          backTex.dispose();
          frontMat.dispose();
          backMat.dispose();
          edgeMat.dispose();
          moteGeo.dispose();
          moteMat.dispose();
          renderer.dispose();
        };
      } catch {
        if (!cancelled) setFallbackMode(true);
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    pointerRef.current = { x: nx, y: ny };
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: 0, y: 0 };
  };

  const handleClick = () => {
    playParlorSfx('paper');
    onToggleFlip();
  };

  if (fallbackMode) {
    const pal = FACTION_PALETTE[role.faction];
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`w-full max-w-[320px] ${heightClassName} border border-[#D4B47C]/50 bg-[#0E0E10] p-6 text-left flex flex-col justify-between transition-colors hover:border-[#D4B47C]`}
      >
        <div className="flex items-center justify-between tabular-mono text-[11px] uppercase tracking-[0.16em] text-[#8E8A84]">
          <span>{pal.label}</span>
          <span className="text-[#D4B47C]">{TIER_ROMAN[role.tier]}</span>
        </div>
        {!flipped ? (
          <div className="space-y-3 text-center my-auto">
            <h3 className="font-display text-4xl uppercase text-[#F0ECE4]">{role.name}</h3>
            <p className="font-display italic text-lg text-[#D4B47C]">“{role.tagline}”</p>
          </div>
        ) : (
          <div className="space-y-3 my-auto text-sm text-[#F0ECE4]">
            <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
              ABILITY
            </p>
            <p className="text-[#F0ECE4]/90 leading-relaxed">{role.ability}</p>
            <p className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C] pt-2">
              BLUFF ANGLE
            </p>
            <p className="text-[#A8A39B] leading-relaxed">{role.howToBluff}</p>
          </div>
        )}
        <div className="tabular-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8A84] text-right">
          {flipped ? 'SHOW FRONT ↻' : 'FLIP DOSSIER ↻'}
        </div>
      </button>
    );
  }

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      aria-label={`${role.name} interactive 3D dossier card. Press Enter or click to flip.`}
      className={`relative w-full ${heightClassName} cursor-pointer select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]`}
    />
  );
}
