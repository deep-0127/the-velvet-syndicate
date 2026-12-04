'use client';

import { useEffect, useRef, useState } from 'react';

export type ParlorSfxType = 'paper' | 'crack' | 'click' | 'gavel';

class ParlorAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private listeners = new Set<(enabled: boolean) => void>();

  public isEnabled(): boolean {
    return this.enabled;
  }

  public subscribe(fn: (enabled: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.enabled;
  }

  public enable() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.enabled = true;
    this.startAmbient(ctx);
    this.playSfx('click');
    this.notify();
  }

  public disable() {
    this.enabled = false;
    this.stopAmbient();
    this.notify();
  }

  public setMutedForBlur(blurred: boolean) {
    if (!this.enabled || !this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.linearRampToValueAtTime(blurred ? 0.0001 : 0.045, now + 0.35);
  }

  private startAmbient(ctx: AudioContext) {
    this.stopAmbient();
    // Procedural warm rain + low room-tone bed (3-second seamless pink-filtered noise loop)
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.35;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.8);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.ambientSource = src;
    this.ambientGain = gain;
  }

  private stopAmbient() {
    if (this.ambientGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.linearRampToValueAtTime(0.0001, now + 0.15);
    }
    if (this.ambientSource) {
      try {
        this.ambientSource.stop(this.ctx ? this.ctx.currentTime + 0.18 : 0);
      } catch {
        // Ignore if already stopped
      }
      this.ambientSource = null;
    }
    this.ambientGain = null;
  }

  public playSfx(type: ParlorSfxType) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'paper') {
      // Soft bandpass noise burst simulating deckle paper / broadsheet rustle
      const dur = 0.16;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        const env = Math.sin((i / ch.length) * Math.PI);
        ch[i] = (Math.random() * 2 - 1) * env * 0.25;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      return;
    }

    if (type === 'crack') {
      // Sharp short brittle snap (wax seal fracture) + brief low tension pulse
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    if (type === 'gavel') {
      // Resonant wooden knock
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
      return;
    }

    // 'click': crisp mechanical brass detent
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const parlorAudio = new ParlorAudioEngine();

export function playParlorSfx(type: ParlorSfxType) {
  parlorAudio.playSfx(type);
}

export function ParlorAudioController() {
  const [enabled, setEnabled] = useState(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    const unsub = parlorAudio.subscribe((state) => {
      if (mountedRef.current) setEnabled(state);
    });
    const onBlur = () => parlorAudio.setMutedForBlur(true);
    const onFocus = () => parlorAudio.setMutedForBlur(false);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      mountedRef.current = false;
      unsub();
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      parlorAudio.disable();
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => parlorAudio.toggle()}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute parlor ambience and sound effects' : 'Enable parlor ambience and sound effects'}
      className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2.5 px-3.5 py-2 min-h-[38px] bg-[#070708]/92 backdrop-blur-md border border-[#F0ECE4]/18 hover:border-[#D4B47C]/55 rounded-[2px] tabular-mono text-[11px] uppercase tracking-[0.18em] text-[#F0ECE4] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
    >
      <span className="inline-flex items-end gap-[2px] h-3 w-3" aria-hidden="true">
        <span
          className={`w-[2px] h-full bg-[#D4B47C] origin-bottom ${
            enabled ? 'audio-bar-1' : 'scale-y-[0.25] opacity-40'
          }`}
        />
        <span
          className={`w-[2px] h-full bg-[#D4B47C] origin-bottom ${
            enabled ? 'audio-bar-2' : 'scale-y-[0.4] opacity-40'
          }`}
        />
        <span
          className={`w-[2px] h-full bg-[#D4B47C] origin-bottom ${
            enabled ? 'audio-bar-3' : 'scale-y-[0.2] opacity-40'
          }`}
        />
      </span>
      <span className="text-[#8E8A84]">SOUND</span>
      <span className={enabled ? 'text-[#D4B47C]' : 'text-[#F0ECE4]/60'}>
        {enabled ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}
