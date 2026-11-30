'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface NoirThreeCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
}

export function NoirThreeCanvas({ scrollProgressRef }: NoirThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x110d0d, 0.065);

    const camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    camera.position.set(0, 0, 11);

    // Candlelight + Crimson Velvet Rim Lighting
    const ambient = new THREE.AmbientLight(0x2a1818, 1.4);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0xe8c08c, 36, 30, 1.6);
    keyLight.position.set(0, 4.5, 6);
    scene.add(keyLight);

    const crimsonLeft = new THREE.PointLight(0x9e1c20, 28, 26, 1.5);
    crimsonLeft.position.set(-7.5, -1.5, 4);
    scene.add(crimsonLeft);

    const crimsonRight = new THREE.PointLight(0x9e1c20, 28, 26, 1.5);
    crimsonRight.position.set(7.5, 1.5, 4);
    scene.add(crimsonRight);

    // 1. Floating 3D Dossier / Tarot Cards (InstancedMesh for 60fps performance)
    const CARD_COUNT = 26;
    const cardGeo = new THREE.BoxGeometry(0.74, 1.12, 0.025);
    const cardMat = new THREE.MeshStandardMaterial({
      color: 0x1b1414,
      metalness: 0.55,
      roughness: 0.32,
      emissive: 0x2a0c0d,
      emissiveIntensity: 0.35,
    });
    const cardMesh = new THREE.InstancedMesh(cardGeo, cardMat, CARD_COUNT);

    // Subtle brass border frame instanced on top of each card
    const trimGeo = new THREE.BoxGeometry(0.77, 1.15, 0.012);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xe8c08c,
      metalness: 0.85,
      roughness: 0.25,
      transparent: true,
      opacity: 0.42,
    });
    const trimMesh = new THREE.InstancedMesh(trimGeo, trimMat, CARD_COUNT);

    interface CardSeed {
      x: number;
      y: number;
      z: number;
      rx: number;
      ry: number;
      rz: number;
      speed: number;
      phase: number;
      amp: number;
    }

    const seeds: CardSeed[] = [];
    for (let i = 0; i < CARD_COUNT; i++) {
      // Arrange in a wide theatrical ring outside the center focal zone
      const angle = (i / CARD_COUNT) * Math.PI * 2 + (i % 3) * 0.27;
      const radius = 3.8 + (i % 5) * 1.15;
      const x = Math.cos(angle) * radius * 1.35;
      const y = (Math.sin(angle * 1.7) * 3.6) + ((i % 4) - 1.5) * 0.7;
      const z = -1.5 - (i % 6) * 1.6;
      seeds.push({
        x,
        y,
        z,
        rx: (i * 0.7) % Math.PI,
        ry: (i * 1.1) % Math.PI,
        rz: ((i % 7) - 3) * 0.14,
        speed: 0.22 + (i % 5) * 0.07,
        phase: i * 1.37,
        amp: 0.22 + (i % 3) * 0.1,
      });
    }

    scene.add(cardMesh);
    scene.add(trimMesh);

    // 2. Floating Brass Embers & Crimson Velvet Dust Motes
    const EMBER_COUNT = 160;
    const positions = new Float32Array(EMBER_COUNT * 3);
    const colors = new Float32Array(EMBER_COUNT * 3);
    const speeds = new Float32Array(EMBER_COUNT);

    const brassColor = new THREE.Color(0xe8c08c);
    const crimsonColor = new THREE.Color(0xc93035);
    const ivoryColor = new THREE.Color(0xffddb3);

    for (let i = 0; i < EMBER_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 1;
      speeds[i] = 0.15 + Math.random() * 0.35;

      const c = i % 3 === 0 ? crimsonColor : i % 5 === 0 ? ivoryColor : brassColor;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    emberGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Soft circular ember sprite via offscreen canvas
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const sCtx = spriteCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 64, 64);
    }
    const spriteTex = new THREE.CanvasTexture(spriteCanvas);

    const emberMat = new THREE.PointsMaterial({
      size: 0.16,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const embers = new THREE.Points(emberGeo, emberMat);
    scene.add(embers);

    // Smooth pointer parallax tracking
    const targetPointer = { x: 0, y: 0 };
    const currentPointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      targetPointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      targetPointer.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container || !renderer) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const dummy = new THREE.Object3D();
    const startTime = performance.now();

    const updateFrame = () => {
      if (!renderer) return;
      const t = (performance.now() - startTime) * 0.001;
      const scrollP = scrollProgressRef.current;

      // Smooth camera parallax + gentle forward dolly on scroll
      currentPointer.x += (targetPointer.x - currentPointer.x) * 0.05;
      currentPointer.y += (targetPointer.y - currentPointer.y) * 0.05;
      camera.position.x = currentPointer.x * 0.85;
      camera.position.y = currentPointer.y * 0.55;
      camera.position.z = 11 - scrollP * 2.6;
      camera.lookAt(0, 0, 0);

      // Update floating 3D cards
      for (let i = 0; i < CARD_COUNT; i++) {
        const s = seeds[i]!;
        const driftY = reducedMotion ? 0 : Math.sin(t * s.speed + s.phase) * s.amp;
        dummy.position.set(s.x, s.y + driftY + scrollP * 1.4, s.z);
        dummy.rotation.set(
          s.rx + (reducedMotion ? 0 : t * s.speed * 0.35) + scrollP * 0.6,
          s.ry + (reducedMotion ? 0 : t * s.speed * 0.48) + scrollP * 0.9,
          s.rz
        );
        dummy.updateMatrix();
        cardMesh.setMatrixAt(i, dummy.matrix);
        trimMesh.setMatrixAt(i, dummy.matrix);
      }
      cardMesh.instanceMatrix.needsUpdate = true;
      trimMesh.instanceMatrix.needsUpdate = true;

      // Drift embers slowly upward
      if (!reducedMotion) {
        const posAttr = emberGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < EMBER_COUNT; i++) {
          let y = posAttr.getY(i) + speeds[i]! * 0.012;
          if (y > 7) y = -7;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
      }

      // Subtle candlelight pulse
      keyLight.intensity = 34 + Math.sin(t * 2.3) * 3.5 + scrollP * 14;

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      updateFrame();
    } else {
      renderer.setAnimationLoop(updateFrame);
    }

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      if (renderer) {
        renderer.setAnimationLoop(null);
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
      cardGeo.dispose();
      cardMat.dispose();
      trimGeo.dispose();
      trimMat.dispose();
      emberGeo.dispose();
      emberMat.dispose();
      spriteTex.dispose();
    };
  }, [scrollProgressRef]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none z-0 opacity-95"
    />
  );
}
