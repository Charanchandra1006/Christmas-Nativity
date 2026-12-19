import { SceneMeta } from './types';

interface CarolNote {
  freq: number; // Hz (0 = rest)
  beats: number;
}

// Public-domain melody: "Silent Night" (Franz Xaver Gruber, 1818) in C major
const SILENT_NIGHT: CarolNote[] = [
  { freq: 392.0, beats: 1.5 }, // G4
  { freq: 440.0, beats: 0.5 }, // A4
  { freq: 392.0, beats: 1.0 }, // G4
  { freq: 329.63, beats: 3.0 }, // E4
  { freq: 392.0, beats: 1.5 }, // G4
  { freq: 440.0, beats: 0.5 }, // A4
  { freq: 392.0, beats: 1.0 }, // G4
  { freq: 329.63, beats: 3.0 }, // E4
  { freq: 587.33, beats: 2.0 }, // D5
  { freq: 587.33, beats: 1.0 }, // D5
  { freq: 493.88, beats: 3.0 }, // B4
  { freq: 523.25, beats: 2.0 }, // C5
  { freq: 523.25, beats: 1.0 }, // C5
  { freq: 392.0, beats: 3.0 }, // G4
  { freq: 440.0, beats: 2.0 }, // A4
  { freq: 440.0, beats: 1.0 }, // A4
  { freq: 523.25, beats: 1.5 }, // C5
  { freq: 493.88, beats: 0.5 }, // B4
  { freq: 440.0, beats: 1.0 }, // A4
  { freq: 392.0, beats: 1.5 }, // G4
  { freq: 440.0, beats: 0.5 }, // A4
  { freq: 392.0, beats: 1.0 }, // G4
  { freq: 329.63, beats: 3.0 }, // E4
  { freq: 587.33, beats: 2.0 }, // D5
  { freq: 587.33, beats: 1.0 }, // D5
  { freq: 698.46, beats: 1.5 }, // F5
  { freq: 587.33, beats: 0.5 }, // D5
  { freq: 493.88, beats: 1.0 }, // B4
  { freq: 523.25, beats: 3.0 }, // C5
  { freq: 659.25, beats: 3.0 }, // E5
  { freq: 523.25, beats: 1.0 }, // C5
  { freq: 392.0, beats: 1.0 }, // G4
  { freq: 329.63, beats: 1.0 }, // E4
  { freq: 392.0, beats: 1.5 }, // G4
  { freq: 349.23, beats: 0.5 }, // F4
  { freq: 293.66, beats: 1.0 }, // D4
  { freq: 261.63, beats: 4.0 }, // C4
  { freq: 0, beats: 2.0 },
];

// Public-domain melody: "O Come, All Ye Faithful" (Adeste Fideles, 18th c.) in G major
const O_COME_FAITHFUL: CarolNote[] = [
  { freq: 392.0, beats: 1.0 }, // G4
  { freq: 392.0, beats: 2.0 }, // G4
  { freq: 293.66, beats: 1.0 }, // D4
  { freq: 392.0, beats: 1.0 }, // G4
  { freq: 440.0, beats: 2.0 }, // A4
  { freq: 293.66, beats: 2.0 }, // D4
  { freq: 493.88, beats: 1.0 }, // B4
  { freq: 440.0, beats: 1.0 }, // A4
  { freq: 493.88, beats: 1.0 }, // B4
  { freq: 523.25, beats: 1.0 }, // C5
  { freq: 493.88, beats: 2.0 }, // B4
  { freq: 440.0, beats: 1.0 }, // A4
  { freq: 392.0, beats: 1.0 }, // G4
  { freq: 392.0, beats: 2.0 }, // G4
  { freq: 369.99, beats: 1.0 }, // F#4
  { freq: 329.63, beats: 1.0 }, // E4
  { freq: 369.99, beats: 1.0 }, // F#4
  { freq: 392.0, beats: 1.0 }, // G4
  { freq: 440.0, beats: 1.0 }, // A4
  { freq: 493.88, beats: 1.0 }, // B4
  { freq: 369.99, beats: 2.0 }, // F#4
  { freq: 329.63, beats: 1.5 }, // E4
  { freq: 293.66, beats: 0.5 }, // D4
  { freq: 293.66, beats: 3.0 }, // D4
  { freq: 0, beats: 1.5 },
];

/**
 * 100% Procedural Web Audio API Sound Engine (zero external audio files).
 * Synthesizes harp/music-box carols, ethereal pads, angelic choir shimmer,
 * gentle night wind, crickets, crackling campfire, sheep bells, and footsteps.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private initialized = false;
  private muted = false;
  private volume = 0.65;

  // Continuous ambience gain nodes
  private padGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private choirGain: GainNode | null = null;

  private activeProfile: SceneMeta['audioProfile'] | null = null;
  private schedulerTimer: number | null = null;
  private carolIndex = 0;
  private nextCarolTime = 0;
  private eventAccum = 0;

  /**
   * Unlocks and builds the procedural audio graph on first user gesture.
   */
  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.setupContinuousLayers();
    this.initialized = true;
    this.nextCarolTime = this.ctx.currentTime + 0.4;

    if (this.activeProfile) {
      this.applyProfile(this.activeProfile);
    }

    this.schedulerTimer = window.setInterval(() => this.tick(), 140);
  }

  private setupContinuousLayers(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // 1. Soft Ambient Warm Pad (detuned C-G-D-E chord through lowpass)
    this.padGain = this.ctx.createGain();
    this.padGain.gain.setValueAtTime(0.0001, now);
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 480;
    this.padGain.connect(padFilter);
    padFilter.connect(this.masterGain);

    for (const freq of [130.81, 196.0, 261.63, 329.63]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 10;
      const g = this.ctx.createGain();
      g.gain.value = 0.08;
      osc.connect(g);
      g.connect(this.padGain);
      osc.start(now);
    }

    // 2. Gentle Wind (filtered noise buffer with slow LFO sway)
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
    }

    const windSource = this.ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.6;

    const windLfo = this.ctx.createOscillator();
    windLfo.frequency.value = 0.14;
    const windLfoGain = this.ctx.createGain();
    windLfoGain.gain.value = 120;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start(now);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.0001, now);
    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSource.start(now);

    // 3. Angelic Choir Shimmer (warm high-fifth & octave sine/sawtooth formants)
    this.choirGain = this.ctx.createGain();
    this.choirGain.gain.setValueAtTime(0.0001, now);
    const choirFilter = this.ctx.createBiquadFilter();
    choirFilter.type = 'bandpass';
    choirFilter.frequency.value = 920;
    choirFilter.Q.value = 1.2;
    this.choirGain.connect(choirFilter);
    choirFilter.connect(this.masterGain);

    for (const freq of [392.0, 523.25, 659.25, 783.99]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const vib = this.ctx.createOscillator();
      vib.frequency.value = 4.2 + Math.random() * 0.8;
      const vibGain = this.ctx.createGain();
      vibGain.gain.value = 2.6;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);
      vib.start(now);

      const g = this.ctx.createGain();
      g.gain.value = 0.055;
      osc.connect(g);
      g.connect(this.choirGain);
      osc.start(now);
    }
  }

  public applyProfile(profile: SceneMeta['audioProfile']): void {
    const carolChanged = this.activeProfile?.carol !== profile.carol;
    this.activeProfile = profile;
    if (carolChanged) {
      this.carolIndex = 0;
    }

    if (!this.ctx || !this.initialized) return;
    const now = this.ctx.currentTime;
    const ramp = 1.4;

    if (this.padGain) {
      this.padGain.gain.cancelScheduledValues(now);
      this.padGain.gain.linearRampToValueAtTime(Math.max(0.0001, profile.padVolume * 0.45), now + ramp);
    }
    if (this.windGain) {
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.linearRampToValueAtTime(Math.max(0.0001, profile.windVolume * 0.35), now + ramp);
    }
    if (this.choirGain) {
      this.choirGain.gain.cancelScheduledValues(now);
      this.choirGain.gain.linearRampToValueAtTime(Math.max(0.0001, profile.choirVolume * 0.38), now + ramp);
    }
  }

  private tick(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const p = this.activeProfile;
    if (!p) return;

    const now = this.ctx.currentTime;

    // Schedule music-box / harp carol notes
    if (p.carol !== 'none' && p.carolVolume > 0.01 && now >= this.nextCarolTime - 0.1) {
      const notes = p.carol === 'silent-night' ? SILENT_NIGHT : O_COME_FAITHFUL;
      const note = notes[this.carolIndex % notes.length];
      this.carolIndex = (this.carolIndex + 1) % notes.length;

      const beatSec = p.carol === 'silent-night' ? 0.68 : 0.56;
      const dur = note.beats * beatSec;
      if (note.freq > 0) {
        this.playHarpNote(note.freq, Math.max(now, this.nextCarolTime), dur, p.carolVolume * 0.24);
      }
      this.nextCarolTime = Math.max(now, this.nextCarolTime) + dur;
    }

    // Stochastic procedural foley effects
    this.eventAccum += 0.14;
    if (p.fireVolume > 0.01 && Math.random() < 0.38) {
      this.playFireCrackle(now, p.fireVolume * 0.22);
    }
    if (p.cricketsVolume > 0.01 && Math.random() < 0.18) {
      this.playCricketChirp(now, p.cricketsVolume * 0.08);
    }
    if (p.bellsVolume > 0.01 && Math.random() < 0.09) {
      this.playSheepBell(now, p.bellsVolume * 0.14);
    }
    if (p.footstepsVolume > 0.01 && this.eventAccum > 0.72) {
      this.eventAccum = 0;
      this.playFootstep(now, p.footstepsVolume * 0.18);
    }
  }

  private playHarpNote(freq: number, start: number, dur: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, start);

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.16;

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(dur * 1.4, 2.8));

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(start);
    overtone.start(start);
    const stopAt = start + Math.min(dur * 1.45, 2.9);
    osc.stop(stopAt);
    overtone.stop(stopAt);
  }

  private playFireCrackle(start: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(900 + Math.random() * 2200, start);
    g.gain.setValueAtTime(vol * (0.3 + Math.random() * 0.7), start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.03 + Math.random() * 0.025);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + 0.06);
  }

  private playCricketChirp(start: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(4100 + Math.random() * 320, start);
    g.gain.setValueAtTime(0.0001, start);
    for (let i = 0; i < 3; i++) {
      const t = start + i * 0.055;
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.linearRampToValueAtTime(0.0001, t + 0.04);
    }
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + 0.2);
  }

  private playSheepBell(start: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const freqs = [880, 1046.5, 1174.6, 1318.5];
    osc.frequency.setValueAtTime(freqs[Math.floor(Math.random() * freqs.length)], start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + 0.7);
  }

  private playFootstep(start: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, start);
    osc.frequency.exponentialRampToValueAtTime(48, start + 0.09);
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + 0.12);
  }

  public playChime(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.playHarpNote(783.99, now, 0.7, 0.12);
    this.playHarpNote(1046.5, now + 0.09, 0.9, 0.1);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public dispose(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
