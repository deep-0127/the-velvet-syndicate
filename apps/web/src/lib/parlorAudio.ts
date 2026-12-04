'use client';

export type FoleySound = 'paper' | 'wax' | 'brass' | 'gavel' | 'flip';

/**
 * 16-bar 1930s Dark Noir Parlor & Mystery Progression in D Minor (66 BPM).
 * Features:
 *  - Plucked acoustic upright walking bass (4 beats per bar)
 *  - Felt parlor piano / vibraphone minor-9th & altered dominant voicings
 *  - Haunting late-night solo melody motif with gentle vibrato & tape delay
 *  - Subtle distant rain & vinyl room hush
 */
interface NoirBar {
  bass: [number, number, number, number]; // MIDI notes for beats 1, 2, 3, 4
  chord: number[]; // MIDI notes for felt parlor piano voicing
  melody: Array<{ beat: number; midi: number; durBeats: number; vel?: number }>;
}

const NOIR_SCORE_BARS: NoirBar[] = [
  // Bar 1: Dm9
  {
    bass: [38, 41, 43, 45], // D2, F2, G2, A2
    chord: [53, 57, 60, 64], // F3, A3, C4, E4
    melody: [
      { beat: 0.5, midi: 69, durBeats: 1.8, vel: 0.85 }, // A4
      { beat: 2.5, midi: 65, durBeats: 1.4, vel: 0.75 }, // F4
    ],
  },
  // Bar 2: Dm9 / C
  {
    bass: [36, 38, 41, 40], // C2, D2, F2, E2
    chord: [52, 57, 60, 62], // E3, A3, C4, D4
    melody: [{ beat: 0, midi: 64, durBeats: 2.8, vel: 0.8 }], // E4
  },
  // Bar 3: Gm9
  {
    bass: [43, 46, 50, 48], // G2, Bb2, D3, C3
    chord: [53, 58, 62, 65], // F3, Bb3, D4, F4
    melody: [
      { beat: 1.0, midi: 70, durBeats: 1.5, vel: 0.88 }, // Bb4
      { beat: 2.5, midi: 69, durBeats: 1.0, vel: 0.78 }, // A4
      { beat: 3.5, midi: 67, durBeats: 0.5, vel: 0.7 }, // G4
    ],
  },
  // Bar 4: A7b9 (Noir suspense turnaround)
  {
    bass: [33, 37, 40, 39], // A1, C#2, E2, Eb2
    chord: [55, 58, 61, 64], // G3, Bb3, C#4, E4
    melody: [
      { beat: 0, midi: 65, durBeats: 1.5, vel: 0.82 }, // F4
      { beat: 1.5, midi: 64, durBeats: 2.2, vel: 0.76 }, // E4
    ],
  },
  // Bar 5: Dm(maj7) -> Dm7
  {
    bass: [38, 45, 41, 38], // D2, A2, F2, D2
    chord: [53, 57, 61, 64], // F3, A3, C#4, E4
    melody: [
      { beat: 0.5, midi: 62, durBeats: 2.0, vel: 0.8 }, // D4
      { beat: 3.0, midi: 65, durBeats: 1.0, vel: 0.72 }, // F4
    ],
  },
  // Bar 6: Bbmaj7#11 (Shadowy intrigue)
  {
    bass: [34, 38, 41, 40], // Bb1, D2, F2, E2
    chord: [53, 57, 60, 64], // F3, A3, C4, E4
    melody: [
      { beat: 0, midi: 69, durBeats: 1.5, vel: 0.86 }, // A4
      { beat: 1.5, midi: 72, durBeats: 1.5, vel: 0.9 }, // C5
      { beat: 3.0, midi: 69, durBeats: 1.0, vel: 0.75 }, // A4
    ],
  },
  // Bar 7: Em7b5
  {
    bass: [40, 43, 46, 45], // E2, G2, Bb2, A2
    chord: [55, 58, 62, 64], // G3, Bb3, D4, E4
    melody: [
      { beat: 0, midi: 67, durBeats: 2.0, vel: 0.82 }, // G4
      { beat: 2.0, midi: 65, durBeats: 1.8, vel: 0.75 }, // F4
    ],
  },
  // Bar 8: A7alt -> Dm
  {
    bass: [33, 40, 37, 36], // A1, E2, C#2, C2
    chord: [55, 58, 61, 65], // G3, Bb3, C#4, F4
    melody: [
      { beat: 0, midi: 64, durBeats: 1.5, vel: 0.84 }, // E4
      { beat: 1.5, midi: 61, durBeats: 1.2, vel: 0.78 }, // C#4
      { beat: 2.75, midi: 62, durBeats: 1.25, vel: 0.85 }, // D4
    ],
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class ParlorAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private schedulerId: number | null = null;
  private currentStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 1.8;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): boolean {
    this.enabled = next;
    if (!next) {
      this.stopAmbient();
      return false;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      this.enabled = false;
      return false;
    }

    this.startAmbient(ctx);
    this.playFoley('brass');
    return true;
  }

  /**
   * Plucked acoustic double-bass note with warm wood body resonance
   */
  private triggerUprightBass(
    ctx: AudioContext,
    dest: AudioNode,
    midi: number,
    when: number,
    duration: number
  ): void {
    const freq = midiToFreq(midi);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 2, when);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, when);
    filter.frequency.exponentialRampToValueAtTime(145, when + 0.24);
    filter.Q.setValueAtTime(1.4, when);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(0.26, when + 0.022);
    env.gain.exponentialRampToValueAtTime(0.09, when + 0.22);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    const subMix = ctx.createGain();
    subMix.gain.setValueAtTime(0.32, when);

    osc1.connect(filter);
    osc2.connect(subMix);
    subMix.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + duration + 0.05);
    osc2.stop(when + duration + 0.05);
  }

  /**
   * Warm felt-piano / smoky Rhodes noir chord voicing
   */
  private triggerNoirChord(
    ctx: AudioContext,
    dest: AudioNode,
    delaySend: AudioNode,
    midis: number[],
    when: number,
    duration: number,
    gainScale = 1
  ): void {
    midis.forEach((midi, idx) => {
      const noteStart = when + idx * 0.032; // Gentle human piano roll
      const freq = midiToFreq(midi);

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, noteStart);
      osc2.frequency.setValueAtTime(freq * 1.0018, noteStart); // Subtle chorus warmth

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, noteStart);
      filter.frequency.exponentialRampToValueAtTime(480, noteStart + duration * 0.85);

      const env = ctx.createGain();
      const peak = 0.052 * gainScale;
      env.gain.setValueAtTime(0.0001, noteStart);
      env.gain.linearRampToValueAtTime(peak, noteStart + 0.035);
      env.gain.exponentialRampToValueAtTime(peak * 0.45, noteStart + 0.45);
      env.gain.exponentialRampToValueAtTime(0.0001, noteStart + duration);

      const triMix = ctx.createGain();
      triMix.gain.setValueAtTime(0.28, noteStart);

      osc1.connect(filter);
      osc2.connect(triMix);
      triMix.connect(filter);
      filter.connect(env);
      env.connect(dest);
      env.connect(delaySend);

      osc1.start(noteStart);
      osc2.start(noteStart);
      osc1.stop(noteStart + duration + 0.06);
      osc2.stop(noteStart + duration + 0.06);
    });
  }

  /**
   * Expressive late-night noir solo lead (muted horn / vibraphone hybrid with subtle vibrato)
   */
  private triggerNoirLead(
    ctx: AudioContext,
    dest: AudioNode,
    delaySend: AudioNode,
    midi: number,
    when: number,
    duration: number,
    vel = 0.8
  ): void {
    const freq = midiToFreq(midi);
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    osc.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    sub.frequency.setValueAtTime(freq, when);

    // Expressive vibrato LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(4.8, when);
    lfoGain.gain.setValueAtTime(0.001, when);
    lfoGain.gain.linearRampToValueAtTime(2.4, when + Math.min(0.45, duration * 0.5));
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, when);
    filter.frequency.linearRampToValueAtTime(1420, when + Math.min(0.28, duration * 0.35));
    filter.frequency.exponentialRampToValueAtTime(560, when + duration);
    filter.Q.setValueAtTime(1.8, when);

    const env = ctx.createGain();
    const peak = 0.075 * vel;
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peak, when + 0.065);
    env.gain.exponentialRampToValueAtTime(peak * 0.65, when + duration * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(env);
    env.connect(dest);
    env.connect(delaySend);

    lfo.start(when);
    osc.start(when);
    sub.start(when);
    lfo.stop(when + duration + 0.06);
    osc.stop(when + duration + 0.06);
    sub.stop(when + duration + 0.06);
  }

  private startAmbient(ctx: AudioContext): void {
    this.stopAmbient();
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.42, now + 0.85);
    master.connect(ctx.destination);

    // Warm tape-echo feedback delay for speakeasy parlor depth
    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.38, now);
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.34, now);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(920, now);
    const delayWet = ctx.createGain();
    delayWet.gain.setValueAtTime(0.28, now);

    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(delayWet);
    delayWet.connect(master);

    // Whisper-soft distant rain & vinyl room hush (subtle bed under the noir jazz)
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.setValueAtTime(520, now);
    rainFilter.Q.setValueAtTime(0.8, now);
    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.022, now);
    src.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(master);
    src.start(now);

    this.masterGain = master;
    this.delayNode = delay;
    this.ambientSource = src;
    this.currentStep = 0;

    // Schedule 1 bar at a time (66 BPM -> 1 beat = 0.909s, 1 bar = 3.636s)
    const beatSec = 60 / 66;
    const barSec = beatSec * 4;

    const scheduleNextBar = () => {
      if (!this.enabled || !this.ctx || !this.masterGain || !this.delayNode) return;
      const barStart = this.ctx.currentTime + 0.05;
      const bar = NOIR_SCORE_BARS[this.currentStep % NOIR_SCORE_BARS.length]!;
      this.currentStep += 1;

      // 1. Walking upright bass on all 4 beats
      bar.bass.forEach((bassMidi, beatIdx) => {
        const swingOffset = beatIdx % 2 === 1 ? 0.03 : 0;
        this.triggerUprightBass(
          this.ctx!,
          this.masterGain!,
          bassMidi,
          barStart + beatIdx * beatSec + swingOffset,
          beatSec * 0.92
        );
      });

      // 2. Felt parlor piano chord on Beat 1 and soft syncopated comp on Beat 3.5
      this.triggerNoirChord(
        this.ctx,
        this.masterGain,
        this.delayNode,
        bar.chord,
        barStart,
        beatSec * 2.7,
        1.0
      );
      this.triggerNoirChord(
        this.ctx,
        this.masterGain,
        this.delayNode,
        bar.chord,
        barStart + beatSec * 2.66,
        beatSec * 1.25,
        0.62
      );

      // 3. Noir melody phrase
      bar.melody.forEach((m) => {
        this.triggerNoirLead(
          this.ctx!,
          this.masterGain!,
          this.delayNode!,
          m.midi,
          barStart + m.beat * beatSec,
          m.durBeats * beatSec,
          m.vel ?? 0.8
        );
      });
    };

    scheduleNextBar();
    this.schedulerId = window.setInterval(scheduleNextBar, barSec * 1000);
  }

  private stopAmbient(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    const ctx = this.ctx;
    if (this.masterGain && ctx) {
      const now = ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(
          Math.max(0.0001, this.masterGain.gain.value),
          now
        );
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      } catch {
        // Ignore ramp errors on closing context
      }
    }
    const oldSrc = this.ambientSource;
    this.ambientSource = null;
    this.masterGain = null;
    this.delayNode = null;
    setTimeout(() => {
      try {
        oldSrc?.stop();
      } catch {
        // Already stopped
      }
    }, 300);
  }

  public playFoley(kind: FoleySound): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'paper' || kind === 'flip') {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(kind === 'flip' ? 1400 : 900, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(kind === 'flip' ? 0.14 : 0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + (kind === 'flip' ? 0.12 : 0.22)
      );
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now, Math.random() * 1.2, 0.28);
      return;
    }

    if (kind === 'brass') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.085);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }

    if (kind === 'wax') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.24);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
      return;
    }

    if (kind === 'gavel') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  }
}

export const parlorAudio = new ParlorAudioEngine();
