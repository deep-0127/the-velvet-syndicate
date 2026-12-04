'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type * as ThreeTypes from 'three';
import {
  ROLE_LIST,
  composeBalancedScript,
  getRoleDef,
  type ScriptVibe,
} from '@velvet/engine';
import { playParlorSfx } from './ParlorAudioController';

const CHAPTERS = [
  {
    id: 0,
    time: '22:00',
    title: 'The Script Composer',
    kicker: 'LIVE ENGINE CAST ARCHITECT',
    copy: 'No spreadsheet balancing. No broken nights. Slide your headcount from 4 to 20, pick the evening’s mood, and watch the engine assemble a razor-balanced cast.',
  },
  {
    id: 1,
    time: '23:15',
    title: 'The Secret Deal',
    kicker: '3D SEALED ENVELOPE & SPOTLIGHT PEEK',
    copy: 'Zero shoulder-surfing. Zero leaked identities. Press and hold the dark-linen envelope to crack the signet and slide your foil dossier halfway into the light.',
  },
  {
    id: 2,
    time: '02:00',
    title: 'The Velvet Table',
    kicker: '3D BLENDER-READY PARLOR ROOM DIORAMA',
    copy: 'Every chair holds an alibi. Watch the live circular room shift between blood-crimson Nightfall and warm brass Day Trial as accusations fly.',
  },
  {
    id: 3,
    time: '06:00',
    title: 'The Midnight Gazette',
    kicker: 'INTERACTIVE FOLDED CRIME BROADSHEET',
    copy: 'Dawn breaks in ink and rumor. Every night’s saves, poisonings, and casualties print automatically into a morning broadsheet ready to read aloud.',
  },
] as const;

const VIBE_OPTIONS: Array<{ id: ScriptVibe; label: string }> = [
  { id: 'classic_noir', label: 'Classic Noir' },
  { id: 'smoke_and_mirrors', label: 'Smoke & Mirrors' },
  { id: 'bloodbath', label: 'Bloodbath' },
  { id: 'chaos_and_wildcards', label: 'Chaos & Wildcards' },
];

const GAZETTE_EDITIONS = [
  {
    issue: 'NO. 047',
    weather: 'RAIN OVER THE PARLOR',
    headline: 'TWO EMPTY CHAIRS BEFORE SUNRISE; NO WITNESSES FOUND',
    stamp: 'CLEANED',
    lead: 'Sunrise found an overturned tumbler at Seat 04 and a spotless hallway outside Seat 11. Whatever took place after midnight left no signature behind.',
    coroner: [
      '01. Seat 04 — Lethal contract executed in Stage 4.',
      '02. Seat 11 — Identity scrubbed clean by Syndicate Janitor.',
      '03. Doctor intervention logged on Seat 07 — target survived.',
    ],
  },
  {
    issue: 'NO. 048',
    weather: 'FOG ALONG THE COLONNADE',
    headline: 'QUIET NIGHT CONFIRMED: DOCTOR INTERCEPTS MIDNIGHT STRIKE',
    stamp: 'PROTECTED',
    lead: 'Despite heavy footsteps reported near the east staircase, every guest answered the morning roll call. Someone at the table knows who was targeted.',
    coroner: [
      '01. Tier 1 Syndicate strike blocked by Town Doctor.',
      '02. Bailiff mute notice delivered to Seat 09 for Day Trial.',
      '03. Zero casualties — tension shifts to daytime testimony.',
    ],
  },
  {
    issue: 'NO. 049',
    weather: 'EMBER HAZE AT DAWN',
    headline: 'KEROSENE MATCH IGNITES THREE SEATS IN SINGLE FLASH',
    stamp: 'NO BODY FOUND',
    lead: 'An independent arsonist waited three quiet nights before striking a single match. Neither Town nor Syndicate saw the inferno coming.',
    coroner: [
      '01. Tier 2 Ignite pierced passive Godfather defense.',
      '02. Three marked dossiers consumed simultaneously.',
      '03. Remaining living guests enter emergency parity vote.',
    ],
  },
];

// ── CHAPTER 1 STAGE: LIVE @velvet/engine SCRIPT COMPOSER ──
function LiveScriptComposerStage() {
  const [playerCount, setPlayerCount] = useState(12);
  const [vibe, setVibe] = useState<ScriptVibe>('classic_noir');
  const [seed, setSeed] = useState(1042);

  const script = useMemo(
    () => composeBalancedScript({ playerCount, vibe, seed }),
    [playerCount, vibe, seed]
  );

  const grouped = useMemo(() => {
    const counts = new Map<string, { name: string; faction: string; count: number }>();
    for (const id of script.roles) {
      const def = getRoleDef(id);
      const prev = counts.get(id);
      if (prev) prev.count += 1;
      else counts.set(id, { name: def.name, faction: def.faction, count: 1 });
    }
    return Array.from(counts.values());
  }, [script.roles]);

  return (
    <div className="w-full h-full p-6 lg:p-10 flex flex-col justify-between gap-6">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F0ECE4]/12">
          <div>
            <p className="tabular-mono text-[10px] uppercase tracking-[0.22em] text-[#D4B47C]">
              LIVE @VELVET/ENGINE MATCHMAKER
            </p>
            <h3 className="font-display text-2xl text-[#F0ECE4] mt-1">
              {playerCount} Guests · {VIBE_OPTIONS.find((v) => v.id === vibe)?.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playParlorSfx('click');
              setSeed((s) => s + 137);
            }}
            className="px-4 py-2 border border-[#D4B47C]/50 hover:bg-[#D4B47C] text-[#D4B47C] hover:text-[#070708] tabular-mono text-[11px] uppercase tracking-[0.16em] transition-colors"
          >
            Shuffle New Script ↻
          </button>
        </div>

        {/* Slider + Vibe Selector */}
        <div className="space-y-4">
          <div className="flex items-center justify-between tabular-mono text-xs">
            <label htmlFor="composer-count" className="text-[#8E8A84] uppercase tracking-[0.16em]">
              GUEST HEADCOUNT
            </label>
            <span className="text-[#F0ECE4]">{playerCount} SEATS</span>
          </div>
          <input
            id="composer-count"
            type="range"
            min={4}
            max={20}
            value={playerCount}
            onChange={(e) => {
              playParlorSfx('click');
              setPlayerCount(Number(e.target.value));
            }}
            className="w-full accent-[#D4B47C] cursor-pointer"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {VIBE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  playParlorSfx('click');
                  setVibe(opt.id);
                }}
                className={`py-2 px-2.5 border tabular-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                  vibe === opt.id
                    ? 'border-[#D4B47C] bg-[#161518] text-[#F0ECE4]'
                    : 'border-[#F0ECE4]/14 bg-[#070708] text-[#8E8A84] hover:text-[#F0ECE4]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Balance Gauge */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between tabular-mono text-[11px]">
            <span className="text-[#8EAED1]">TOWN {script.balanceGauge.townPct}%</span>
            {script.balanceGauge.neutralPct > 0 && (
              <span className="text-[#D4B47C]">NEUTRAL {script.balanceGauge.neutralPct}%</span>
            )}
            <span className="text-[#E0525E]">SYNDICATE {script.balanceGauge.syndicatePct}%</span>
          </div>
          <div className="w-full h-1.5 bg-[#161518] flex overflow-hidden">
            <div style={{ width: `${script.balanceGauge.townPct}%` }} className="bg-[#3D6085]" />
            <div style={{ width: `${script.balanceGauge.neutralPct}%` }} className="bg-[#B87D3B]" />
            <div
              style={{ width: `${script.balanceGauge.syndicatePct}%` }}
              className="bg-[#A61C26]"
            />
          </div>
        </div>
      </div>

      {/* Overhead Brass Seat-Ring + Dealt Roster */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pt-4 border-t border-[#F0ECE4]/12">
        <div className="sm:col-span-5 flex justify-center">
          <svg viewBox="0 0 180 180" className="w-40 h-40" aria-hidden="true">
            <circle cx="90" cy="90" r="68" fill="none" stroke="#D4B47C" strokeWidth="0.75" opacity="0.5" />
            {script.roles.map((rId, idx) => {
              const angle = (idx / script.roles.length) * Math.PI * 2 - Math.PI / 2;
              const x = 90 + Math.cos(angle) * 68;
              const y = 90 + Math.sin(angle) * 68;
              const faction = getRoleDef(rId).faction;
              const fill =
                faction === 'syndicate' ? '#A61C26' : faction === 'town' ? '#3D6085' : '#B87D3B';
              return <circle key={`${rId}-${idx}`} cx={x} cy={y} r="5.5" fill={fill} stroke="#070708" strokeWidth="1" />;
            })}
            <text x="90" y="94" textAnchor="middle" fill="#D4B47C" fontSize="12" fontFamily="monospace">
              {playerCount}P
            </text>
          </svg>
        </div>

        <div className="sm:col-span-7 grid grid-cols-2 gap-x-4 gap-y-2 tabular-mono text-xs">
          {grouped.map((item) => (
            <div key={item.name} className="flex items-center justify-between border-b border-[#F0ECE4]/8 pb-1">
              <span
                className={
                  item.faction === 'syndicate'
                    ? 'text-[#E0525E]'
                    : item.faction === 'neutral'
                    ? 'text-[#D4B47C]'
                    : 'text-[#F0ECE4]'
                }
              >
                {item.name}
              </span>
              <span className="text-[#8E8A84]">×{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── CHAPTER 2 STAGE: 3D SEALED DOSSIER ENVELOPE & SPOTLIGHT PEEK ──
function SealedEnvelopeStage() {
  const [holding, setHolding] = useState(false);
  const [roleIdx, setRoleIdx] = useState(7); // Godfather default
  const role = ROLE_LIST[roleIdx] ?? ROLE_LIST[0]!;

  const startHold = () => {
    playParlorSfx('crack');
    setHolding(true);
  };

  const endHold = () => {
    if (holding) {
      playParlorSfx('paper');
      setHolding(false);
    }
  };

  const drawNext = () => {
    playParlorSfx('click');
    setHolding(false);
    setRoleIdx((i) => (i + 5) % ROLE_LIST.length);
  };

  return (
    <div className="w-full h-full p-6 lg:p-10 flex flex-col justify-between items-center relative overflow-hidden">
      {/* Narrow overhead spotlight beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_48%_60%_at_50%_20%,rgba(212,180,124,0.16)_0%,rgba(166,28,38,0.06)_42%,transparent_75%)]"
      />

      <div className="relative z-10 w-full flex items-center justify-between tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]">
        <span>PRESS &amp; HOLD ENVELOPE TO PEEK</span>
        <button
          type="button"
          onClick={drawNext}
          className="text-[#D4B47C] hover:text-[#F0ECE4] transition-colors"
        >
          Draw Another Secret ↻
        </button>
      </div>

      {/* 3D Tilted Physical Black-Linen Dossier Envelope */}
      <div
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            startHold();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') endHold();
        }}
        aria-label="Hold to crack seal and slide out secret role card"
        className="relative z-10 my-auto w-full max-w-[360px] h-[280px] select-none cursor-pointer flex items-end justify-center"
        style={{ perspective: '1100px' }}
      >
        {/* Sliding Foil Role Card inside sleeve */}
        <div
          className="absolute left-5 right-5 bottom-8 h-[200px] border border-[#D4B47C]/65 bg-gradient-to-b from-[#171413] to-[#0B0B0D] p-5 flex flex-col justify-between shadow-2xl transition-transform"
          style={{
            transitionDuration: holding ? '320ms' : '160ms',
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            transform: holding ? 'translateY(-112px) scale(1.02)' : 'translateY(0px) scale(0.96)',
            opacity: holding ? 1 : 0.25,
          }}
        >
          <div className="flex items-center justify-between tabular-mono text-[10px] uppercase tracking-[0.18em]">
            <span className="text-[#D4B47C]">{role.faction}</span>
            <span className="text-[#8E8A84]">EYES ONLY</span>
          </div>
          <div>
            <h4 className="font-display text-3xl text-[#F0ECE4]">{role.name}</h4>
            <p className="text-xs text-[#A8A39B] mt-1.5 line-clamp-2 leading-relaxed">
              {role.ability}
            </p>
          </div>
        </div>

        {/* Front Envelope Sleeve */}
        <div
          className="relative w-full h-[196px] bg-[#0F0F11] border border-[#F0ECE4]/20 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-visible"
          style={{
            transform: 'rotateX(12deg)',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Hinged Top Envelope Flap */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[96px] origin-top border-b border-[#D4B47C]/35 bg-[#151417] transition-transform"
            style={{
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              transitionDuration: holding ? '260ms' : '160ms',
              transform: holding ? 'rotateX(155deg)' : 'rotateX(0deg)',
            }}
          />

          {/* Embossed Oxblood Signet Stamp with glowing fracture lines on hold */}
          <div
            className={`absolute left-1/2 top-[76px] -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-[#D4B47C]/60 bg-[#7A141C] flex items-center justify-center transition-all duration-200 ${
              holding ? 'scale-90 opacity-30' : 'scale-100 opacity-100'
            }`}
          >
            <span className="font-display text-xs text-[#D4B47C] tracking-widest">VS</span>
          </div>

          <div className="absolute inset-x-0 bottom-5 text-center tabular-mono text-[10px] uppercase tracking-[0.22em] text-[#8E8A84]">
            {holding ? 'RELEASE TO SNAP SHUT' : 'HOLD TO CRACK SIGNET'}
          </div>
        </div>
      </div>

      <p className="relative z-10 tabular-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8A84]">
        SNAP-SHUT LATENCY · 160MS · SHOULDER-SAFE
      </p>
    </div>
  );
}

// ── CHAPTER 3 STAGE: THREE.JS 3D VELVET PARLOR TABLE DIORAMA (BLENDER .GLB READY) ──
function VelvetTableDioramaStage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [phaseLight, setPhaseLight] = useState<'night' | 'trial'>('night');
  const [selectedSeat, setSelectedSeat] = useState(3);
  const phaseRef = useRef<'night' | 'trial'>('night');
  const seatRef = useRef(3);
  phaseRef.current = phaseLight;
  seatRef.current = selectedSeat;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    void (async () => {
      try {
        const THREE = await import('three');
        if (cancelled || !container) return;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(container.clientWidth, container.clientHeight);
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
          40,
          container.clientWidth / Math.max(container.clientHeight, 1),
          0.1,
          30
        );
        camera.position.set(0, 3.4, 4.4);
        camera.lookAt(0, 0.2, 0);

        const ambient = new THREE.AmbientLight(0x281f1c, 1.0);
        scene.add(ambient);

        const overhead = new THREE.SpotLight(0xa61c26, 8.5, 14, Math.PI * 0.34, 0.65);
        overhead.position.set(0, 4.2, 0.4);
        scene.add(overhead);

        const brassRim = new THREE.PointLight(0xd4b47c, 2.2, 10);
        brassRim.position.set(2.4, 1.8, 2.2);
        scene.add(brassRim);

        const tableGroup = new THREE.Group();
        const tabletop = new THREE.Mesh(
          new THREE.CylinderGeometry(1.55, 1.55, 0.12, 48),
          new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.65, metalness: 0.15 })
        );
        const felt = new THREE.Mesh(
          new THREE.CylinderGeometry(1.38, 1.38, 0.13, 48),
          new THREE.MeshStandardMaterial({ color: 0x111012, roughness: 0.9, metalness: 0.05 })
        );
        const brassTrim = new THREE.Mesh(
          new THREE.TorusGeometry(1.56, 0.025, 10, 48),
          new THREE.MeshStandardMaterial({ color: 0xd4b47c, roughness: 0.25, metalness: 0.9 })
        );
        brassTrim.rotation.x = Math.PI / 2;
        brassTrim.position.y = 0.05;
        tableGroup.add(tabletop, felt, brassTrim);

        const ringMeshes: ThreeTypes.Mesh[] = [];
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const cx = Math.cos(a) * 2.05;
          const cz = Math.sin(a) * 2.05;
          const chair = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.72, 0.12),
            new THREE.MeshStandardMaterial({ color: 0x141214, roughness: 0.85 })
          );
          chair.position.set(cx, 0.15, cz);
          chair.lookAt(0, 0.15, 0);
          tableGroup.add(chair);

          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.11, 0.15, 24),
            new THREE.MeshBasicMaterial({ color: 0xd4b47c, side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(Math.cos(a) * 1.15, 0.075, Math.sin(a) * 1.15);
          tableGroup.add(ring);
          ringMeshes.push(ring);
        }
        scene.add(tableGroup);

        let rafId = 0;
        const clock = new THREE.Clock();
        const animate = () => {
          rafId = requestAnimationFrame(animate);
          const t = clock.getElapsedTime();
          tableGroup.rotation.y = t * 0.12;

          const isNight = phaseRef.current === 'night';
          overhead.color.lerp(new THREE.Color(isNight ? 0xa61c26 : 0xe8c78a), 0.08);
          overhead.intensity += ((isNight ? 9.5 : 7.0) - overhead.intensity) * 0.08;

          ringMeshes.forEach((m, idx) => {
            const mat = m.material as ThreeTypes.MeshBasicMaterial;
            if (idx === seatRef.current) mat.color.set(0xa61c26);
            else mat.color.set(idx === 7 ? 0x55524e : 0xd4b47c);
          });

          renderer.render(scene, camera);
        };
        animate();

        const onResize = () => {
          if (!container) return;
          camera.aspect = container.clientWidth / Math.max(container.clientHeight, 1);
          camera.updateProjectionMatrix();
          renderer.setSize(container.clientWidth, container.clientHeight);
        };
        window.addEventListener('resize', onResize);

        cleanup = () => {
          cancelAnimationFrame(rafId);
          window.removeEventListener('resize', onResize);
          renderer.dispose();
        };
      } catch {
        // Ignore WebGL init error
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  const SEAT_STATUS = [
    'ALIVE',
    'ALIVE',
    'ALIVE',
    'UNDER ACCUSATION',
    'ALIVE',
    'SILENCED',
    'ALIVE',
    'ELIMINATED',
    'ALIVE',
    'ALIVE',
  ];

  return (
    <div className="w-full h-full p-6 lg:p-8 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
          3D VELVET TABLE · BLENDER .GLB READY
        </span>
        <div className="flex items-center border border-[#F0ECE4]/18">
          <button
            type="button"
            onClick={() => {
              playParlorSfx('gavel');
              setPhaseLight('night');
            }}
            className={`px-3 py-1.5 tabular-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
              phaseLight === 'night'
                ? 'bg-[#A61C26] text-[#F0ECE4]'
                : 'bg-[#070708] text-[#8E8A84] hover:text-[#F0ECE4]'
            }`}
          >
            Nightfall
          </button>
          <button
            type="button"
            onClick={() => {
              playParlorSfx('gavel');
              setPhaseLight('trial');
            }}
            className={`px-3 py-1.5 tabular-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
              phaseLight === 'trial'
                ? 'bg-[#D4B47C] text-[#070708]'
                : 'bg-[#070708] text-[#8E8A84] hover:text-[#F0ECE4]'
            }`}
          >
            Day Trial
          </button>
        </div>
      </div>

      <div ref={mountRef} className="w-full h-[290px] sm:h-[330px]" />

      {/* Interactive Seat Selector */}
      <div className="pt-3 border-t border-[#F0ECE4]/12 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {SEAT_STATUS.map((status, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                playParlorSfx('click');
                setSelectedSeat(idx);
              }}
              className={`w-8 h-8 border tabular-mono text-[10px] transition-colors ${
                selectedSeat === idx
                  ? 'border-[#A61C26] bg-[#A61C26]/25 text-[#F0ECE4]'
                  : 'border-[#F0ECE4]/14 text-[#8E8A84] hover:border-[#D4B47C]'
              }`}
            >
              {String(idx + 1).padStart(2, '0')}
            </button>
          ))}
        </div>
        <span className="tabular-mono text-[11px] uppercase tracking-[0.16em] text-[#D4B47C]">
          SEAT {String(selectedSeat + 1).padStart(2, '0')} · {SEAT_STATUS[selectedSeat]}
        </span>
      </div>
    </div>
  );
}

// ── CHAPTER 4 STAGE: INTERACTIVE FOLDED MIDNIGHT GAZETTE BROADSHEET ──
function MidnightGazetteStage() {
  const [editionIdx, setEditionIdx] = useState(0);
  const [unfolded, setUnfolded] = useState(false);
  const edition = GAZETTE_EDITIONS[editionIdx] ?? GAZETTE_EDITIONS[0]!;

  return (
    <div className="w-full h-full p-6 lg:p-10 flex flex-col justify-between gap-5">
      <div className="flex items-center justify-between tabular-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8A84]">
        <span>CLICK PAPER TO {unfolded ? 'FOLD' : 'UNFOLD'} CORONER’S LEDGER</span>
        <button
          type="button"
          onClick={() => {
            playParlorSfx('paper');
            setEditionIdx((i) => (i + 1) % GAZETTE_EDITIONS.length);
          }}
          className="text-[#D4B47C] hover:text-[#F0ECE4] transition-colors"
        >
          Print Next Morning’s Edition ↻
        </button>
      </div>

      {/* Aged Bone-Newsprint Crime Broadsheet */}
      <article
        onClick={() => {
          playParlorSfx('paper');
          setUnfolded((v) => !v);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            playParlorSfx('paper');
            setUnfolded((v) => !v);
          }
        }}
        className="gazette-newsprint relative p-6 sm:p-8 shadow-[0_24px_65px_rgba(0,0,0,0.85)] cursor-pointer transition-transform duration-300"
        style={{
          transform: unfolded ? 'rotate(0deg) scale(1)' : 'rotate(-1.2deg) scale(0.985)',
        }}
      >
        {/* Red Ink Rubber Stamp */}
        <span className="absolute top-5 right-5 px-2.5 py-1 border-2 border-[#A61C26] text-[#A61C26] tabular-mono text-[10px] font-bold uppercase tracking-[0.2em] -rotate-6">
          {edition.stamp}
        </span>

        {/* Double-Rule Masthead */}
        <div className="border-y-2 border-[#141210] py-2 mb-4 text-center">
          <div className="flex items-center justify-between tabular-mono text-[9px] uppercase tracking-[0.16em] text-[#4A443C] mb-1">
            <span>{edition.issue}</span>
            <span>DAWN EDITION</span>
            <span>{edition.weather}</span>
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[#141210]">
            THE MIDNIGHT GAZETTE
          </h3>
        </div>

        <h4 className="font-display text-xl sm:text-2xl font-bold leading-tight text-[#141210] mb-3">
          {edition.headline}
        </h4>

        <p className="text-xs sm:text-sm leading-relaxed text-[#2C2824]">{edition.lead}</p>

        {/* Unfolded Coroner's Ledger */}
        {unfolded && (
          <div className="mt-5 pt-4 border-t border-[#141210]/30 space-y-2">
            <p className="tabular-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A61C26]">
              CORONER’S LEDGER &amp; SUSPECT NOTES
            </p>
            <ul className="space-y-1.5 tabular-mono text-[11px] text-[#2C2824]">
              {edition.coroner.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 pt-2 border-t border-[#141210]/25 flex items-center justify-between tabular-mono text-[9px] uppercase tracking-[0.18em] text-[#4A443C]">
          <span>{unfolded ? 'CLICK TO FOLD' : 'CLICK CORNER TO UNFOLD LEDGER ↘'}</span>
          <span>AUTO-GENERATED EACH DAWN</span>
        </div>
      </article>
    </div>
  );
}

export function ArtifactsShowcaseSection() {
  const [activeChapter, setActiveChapter] = useState(0);
  const chapterRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const els = chapterRefs.current.filter(Boolean) as HTMLDivElement[];
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.chapter);
            if (!Number.isNaN(idx)) setActiveChapter(idx);
          }
        });
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.1 }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const renderStage = (idx: number) => {
    if (idx === 0) return <LiveScriptComposerStage />;
    if (idx === 1) return <SealedEnvelopeStage />;
    if (idx === 2) return <VelvetTableDioramaStage />;
    return <MidnightGazetteStage />;
  };

  return (
    <section id="artifacts" className="w-full bg-[#070708] border-b border-[#F0ECE4]/12">
      <div className="max-w-[1440px] mx-auto lg:border-x border-[#F0ECE4]/12">
        {/* Section Intro Header */}
        <div className="px-6 lg:px-14 py-12 lg:py-16 border-b border-[#F0ECE4]/12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="tabular-mono text-[11px] uppercase tracking-[0.24em] text-[#D4B47C]">
              INSIDE THE PARLOR · 22:00 — 06:00
            </p>
            <h2 className="font-display headline-balance text-4xl sm:text-5xl text-[#F0ECE4]">
              Physical Artifacts of a Midnight Game
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  playParlorSfx('click');
                  setActiveChapter(ch.id);
                  chapterRefs.current[ch.id]?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  });
                }}
                className={`px-3 py-1.5 border tabular-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
                  activeChapter === ch.id
                    ? 'border-[#D4B47C] text-[#F0ECE4] bg-[#141417]'
                    : 'border-[#F0ECE4]/14 text-[#8E8A84] hover:text-[#F0ECE4]'
                }`}
              >
                {ch.time}
              </button>
            ))}
          </div>
        </div>

        {/* Sticky Cinema Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-start">
          {/* Left Column (lg:col-span-5) — Timed Midnight Narrative Rail */}
          <div className="lg:col-span-5 divide-y divide-[#F0ECE4]/12">
            {CHAPTERS.map((ch) => {
              const isActive = activeChapter === ch.id;
              return (
                <div
                  key={ch.id}
                  ref={(el) => {
                    chapterRefs.current[ch.id] = el;
                  }}
                  data-chapter={ch.id}
                  onClick={() => setActiveChapter(ch.id)}
                  className={`p-6 lg:px-14 lg:py-20 lg:min-h-[64vh] flex flex-col justify-center gap-6 cursor-pointer transition-colors ${
                    isActive ? 'bg-[#0B0B0D]' : 'bg-[#070708] opacity-75 hover:opacity-100'
                  }`}
                >
                  <div data-parallax-chapter className="space-y-3 will-change-transform">
                    <p className="tabular-mono text-[11px] uppercase tracking-[0.22em] text-[#D4B47C]">
                      {ch.time} · {ch.kicker}
                    </p>
                    <h3 className="font-display text-3xl sm:text-4xl text-[#F0ECE4] leading-tight">
                      {ch.title}
                    </h3>
                    <p className="text-[15px] leading-[1.68] text-[#A8A39B]">{ch.copy}</p>
                  </div>

                  {/* Mobile inline stage (<1024px) */}
                  <div className="lg:hidden border border-[#F0ECE4]/14 bg-[#0A0A0C]">
                    {renderStage(ch.id)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column (lg:col-span-7) — Desktop Sticky Cinema Stage */}
          <div className="hidden lg:flex lg:col-span-7 sticky top-[68px] h-[calc(100vh-68px)] bg-[#0A0A0C] border-l border-[#F0ECE4]/12 items-center justify-center overflow-hidden">
            {renderStage(activeChapter)}
          </div>
        </div>
      </div>
    </section>
  );
}
