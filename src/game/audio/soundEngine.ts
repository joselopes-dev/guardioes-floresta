import type {GameSettings} from '../engine/types';

/**
 * Procedural Web Audio API sound engine for Etapa 1.
 * Generates soft rainforest wind, gentle river ambience, subtle bird calls,
 * natural footsteps, and clean interaction/UI feedback without external audio files.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private started = false;
  private birdTimer: number | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private muted = false;
  private masterVol = 0.72;
  private ambienceVol = 0.65;
  private sfxVol = 0.8;

  unlock(): void {
    if (this.started) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.ambienceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyGains();
      this.buildAmbienceGraph();
      this.started = true;
    } catch {
      // Ignore if audio is blocked
    }
  }

  applySettings(settings: GameSettings): void {
    this.muted = settings.muted;
    this.masterVol = settings.masterVolume;
    this.ambienceVol = settings.ambienceVolume;
    this.sfxVol = settings.sfxVolume;
    this.applyGains();

    if (this.rainGain && this.ctx) {
      const targetRain = settings.weatherPreset === 'rain' ? 0.14 : 0.0;
      this.rainGain.gain.setTargetAtTime(targetRain, this.ctx.currentTime, 0.4);
    }
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.ambienceGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVol, now, 0.08);
    this.ambienceGain.gain.setTargetAtTime(this.ambienceVol, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, now, 0.08);
  }

  private buildAmbienceGraph(): void {
    if (!this.ctx || !this.ambienceGain) return;

    // 4-second looping pink-ish noise buffer
    const bufferSize = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.02) * 0.65;
    }

    // Gentle wind in canopy
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = buffer;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.7;
    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.14;
    windSrc.connect(windFilter).connect(windGain).connect(this.ambienceGain);
    windSrc.start();

    // Soft river/rain bed
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buffer;
    rainSrc.loop = true;
    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'lowpass';
    this.rainFilter.frequency.value = 1850;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;
    rainSrc.connect(this.rainFilter).connect(this.rainGain).connect(this.ambienceGain);
    rainSrc.start();

    // Periodic gentle tropical bird chirp
    this.birdTimer = window.setInterval(() => {
      if (!this.ctx || !this.ambienceGain || this.muted || this.ctx.state !== 'running') return;
      if (Math.random() < 0.48) {
        this.playBirdCall();
      }
    }, 6200);
  }

  private playBirdCall(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 1850 + Math.random() * 750;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.24, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.22);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain).connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playFootstep(surface: 'dirt' | 'wood' = 'dirt', running = false): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = surface === 'wood' ? 'triangle' : 'sine';
    const startFreq = surface === 'wood' ? 145 : 95;
    osc.frequency.setValueAtTime(startFreq + Math.random() * 18, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.055);

    const peak = running ? 0.075 : 0.042;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playInteract(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playHazardAlert(severity: 'info' | 'warning' | 'danger' | 'resolved' = 'warning'): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const freqs =
      severity === 'danger'
        ? [330, 440, 330]
        : severity === 'resolved'
          ? [440, 587.33]
          : [392, 349.23];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = severity === 'danger' ? 'triangle' : 'sine';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(severity === 'danger' ? 0.075 : 0.045, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playPrimaryPulse(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playUiClick(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  private finaleTimer: number | null = null;
  private finaleActive = false;

  playFinaleTheme(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (this.finaleActive) return;
    this.finaleActive = true;

    const melody = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0],  // G
    ];
    let chordIdx = 0;

    const playChord = () => {
      if (!this.ctx || !this.sfxGain || !this.finaleActive || this.muted) return;
      if (this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const notes = melody[chordIdx % melody.length];
      chordIdx += 1;

      // Soft warm pad
      notes.slice(0, 3).forEach((freq) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 680;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * 0.5, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.022, now + 0.9);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);
        osc.connect(filter).connect(gain).connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 3.9);
      });

      // Gentle harp/marimba arpeggio conveying hope
      notes.forEach((freq, i) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.55;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.042, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
        osc.connect(gain).connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 1.5);
      });
    };

    playChord();
    this.finaleTimer = window.setInterval(playChord, 3800);
  }

  stopFinaleTheme(): void {
    this.finaleActive = false;
    if (this.finaleTimer !== null) {
      clearInterval(this.finaleTimer);
      this.finaleTimer = null;
    }
  }

  destroy(): void {
    this.stopFinaleTheme();
    if (this.birdTimer !== null) {
      clearInterval(this.birdTimer);
      this.birdTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.started = false;
  }
}

export const soundEngine = new SoundEngine();
