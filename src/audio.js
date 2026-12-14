/**
 * Procedural WebAudio Wind, Doppler Cliff Close-Call Whoosh, Ring Chime,
 * Countdown, Heroic Streak/Bullseye Synths, and Ram-Air Parachute Canopy Synthesizer.
 * Zero external audio assets needed!
 */

// Ascending IMPOSSIBLE® harmonic scale (C major pentatonic/9th across streak tiers x1..x10)
const STREAK_SCALE_HZ = [
  523.25,  // x1: C5
  587.33,  // x2: D5
  659.25,  // x3: E5
  783.99,  // x4: G5
  880.0,   // x5: A5
  987.77,  // x6: B5
  1046.5,  // x7: C6
  1174.66, // x8: D6
  1318.51, // x9: E6
  1567.98, // x10: G6
];

// Crisp heroic C Major-9th (Cmaj9) touchdown chord voicing: C4, G4, B4, D5, E5, G5, C6
const BULLSEYE_CMAJ9_NOTES = [
  { freq: 261.63, type: 'triangle', gain: 0.115, delay: 0.0,   dur: 1.05 }, // C4 root
  { freq: 392.0,  type: 'triangle', gain: 0.105, delay: 0.036, dur: 1.00 }, // G4 5th
  { freq: 493.88, type: 'sine',     gain: 0.095, delay: 0.072, dur: 0.96 }, // B4 maj7
  { freq: 587.33, type: 'sine',     gain: 0.105, delay: 0.108, dur: 0.96 }, // D5 maj9
  { freq: 659.25, type: 'triangle', gain: 0.09,  delay: 0.144, dur: 0.92 }, // E5 maj3
  { freq: 783.99, type: 'sine',     gain: 0.078, delay: 0.184, dur: 0.90 }, // G5 shimmer
  { freq: 1046.5, type: 'sine',     gain: 0.068, delay: 0.224, dur: 0.95 }, // C6 crown
];

// Ascending crystalline Tony-Hawk-style trick combo pop scale (C5..C7 pentatonic/Lydian)
const TRICK_COMBO_HZ = [
  523.25,  // combo 0: C5
  587.33,  // combo 1: D5
  659.25,  // combo 2: E5
  783.99,  // combo 3: G5
  880.00,  // combo 4: A5
  1046.50, // combo 5: C6
  1174.66, // combo 6: D6
  1318.51, // combo 7: E6
  1567.98, // combo 8: G6
  1760.00, // combo 9: A6
  2093.00, // combo 10: C7
];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function safeNum(v, fallback = 0) {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this._lastWhoosh = 0;
    this._lastStreakTime = 0;
    this._lastBullseyeTime = 0;
    this._lastRingTime = 0;
    this._lastRopeReleaseTime = -1e9;
    this._lastTrickLandTime = -1e9;
    this._lastLowPullAlarmTime = -1e9;
    this._lastPilotChuteTime = -1e9;
  }

  unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        try {
          const p = this.ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {
          // Ignore resume block
        }
      }
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      // Master gain + gentle DynamicsCompressor limiter to prevent clipping under rapid SFX overlaps
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.72;

      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -10;
        this.compressor.knee.value = 14;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.14;
        this.master.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
      } else {
        this.master.connect(this.ctx.destination);
      }

      // Dedicated musical SFX bus feeding master compressor cleanly
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.86;
      this.sfxBus.connect(this.master);

      // Generate 2-second seamless stereo pink/brown noise buffer for roaring airflow & canopy layers
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + w * 0.5362) * 0.055;
        }
      }
      this.noiseBuf = buf;

      // 1. Primary roaring wingsuit wind bed (bandpass)
      this.windSrc = this.ctx.createBufferSource();
      this.windSrc.buffer = buf;
      this.windSrc.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 380;
      this.windFilter.Q.value = 0.8;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;

      this.windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.master);
      this.windSrc.start();

      // 2. Secondary high-speed air-shear rush (activates during tuck-dive & proximity!)
      this.rushSrc = this.ctx.createBufferSource();
      this.rushSrc.buffer = buf;
      this.rushSrc.loop = true;

      this.rushFilter = this.ctx.createBiquadFilter();
      this.rushFilter.type = 'highpass';
      this.rushFilter.frequency.value = 900;

      this.rushGain = this.ctx.createGain();
      this.rushGain.gain.value = 0.0;

      this.rushSrc.connect(this.rushFilter);
      this.rushFilter.connect(this.rushGain);
      this.rushGain.connect(this.master);
      this.rushSrc.start(0, 0.23);

      // 3. Canopy Layer A: Gentle High-Altitude Sky Breeze (silky bandpass + warm lowpass, never harsh)
      this.chuteBreezeSrc = this.ctx.createBufferSource();
      this.chuteBreezeSrc.buffer = buf;
      this.chuteBreezeSrc.loop = true;

      this.chuteBreezeBand = this.ctx.createBiquadFilter();
      this.chuteBreezeBand.type = 'bandpass';
      this.chuteBreezeBand.frequency.value = 580;
      this.chuteBreezeBand.Q.value = 0.62;

      this.chuteBreezeLP = this.ctx.createBiquadFilter();
      this.chuteBreezeLP.type = 'lowpass';
      this.chuteBreezeLP.frequency.value = 1750;

      this.chuteBreezeGain = this.ctx.createGain();
      this.chuteBreezeGain.gain.value = 0.0;

      this.chuteBreezeSrc.connect(this.chuteBreezeBand);
      this.chuteBreezeBand.connect(this.chuteBreezeLP);
      this.chuteBreezeLP.connect(this.chuteBreezeGain);
      this.chuteBreezeGain.connect(this.master);
      this.chuteBreezeSrc.start(0, 0.59);

      // 4. Canopy Layer B: Realistic Soft Nylon Ram-Air Canopy Flutter
      //    Warm inflated ripstop-nylon fabric resonance (~210-340 Hz) amplitude-modulated by dual organic LFOs
      this.chuteFlutterSrc = this.ctx.createBufferSource();
      this.chuteFlutterSrc.buffer = buf;
      this.chuteFlutterSrc.loop = true;

      this.chuteFlutterBand = this.ctx.createBiquadFilter();
      this.chuteFlutterBand.type = 'bandpass';
      this.chuteFlutterBand.frequency.value = 235;
      this.chuteFlutterBand.Q.value = 1.55;

      // Positive-only AM gain node (0.60 +/- 0.38 -> strictly stays in [0.22, 0.98], zero phase clicks)
      this.chuteFlutterMod = this.ctx.createGain();
      this.chuteFlutterMod.gain.value = 0.60;

      this.chuteLfoPrimary = this.ctx.createOscillator();
      this.chuteLfoPrimary.type = 'sine';
      this.chuteLfoPrimary.frequency.value = 4.5;
      this.chuteLfoPrimaryDepth = this.ctx.createGain();
      this.chuteLfoPrimaryDepth.gain.value = 0.24;
      this.chuteLfoPrimary.connect(this.chuteLfoPrimaryDepth);
      this.chuteLfoPrimaryDepth.connect(this.chuteFlutterMod.gain);

      this.chuteLfoBreath = this.ctx.createOscillator();
      this.chuteLfoBreath.type = 'sine';
      this.chuteLfoBreath.frequency.value = 1.65;
      this.chuteLfoBreathDepth = this.ctx.createGain();
      this.chuteLfoBreathDepth.gain.value = 0.14;
      this.chuteLfoBreath.connect(this.chuteLfoBreathDepth);
      this.chuteLfoBreathDepth.connect(this.chuteFlutterMod.gain);

      this.chuteFlutterGain = this.ctx.createGain();
      this.chuteFlutterGain.gain.value = 0.0;

      this.chuteFlutterSrc.connect(this.chuteFlutterBand);
      this.chuteFlutterBand.connect(this.chuteFlutterMod);
      this.chuteFlutterMod.connect(this.chuteFlutterGain);
      this.chuteFlutterGain.connect(this.master);

      this.chuteFlutterSrc.start(0, 1.17);
      this.chuteLfoPrimary.start();
      this.chuteLfoBreath.start();

      this.started = true;
    } catch {
      // Ignore WebAudio block in headless browsers
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      try {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
      } catch {
        // Ignore AudioParam error
      }
    }
  }

  updateFlight(speedMph, tuck, proxHeat, flying, chuteOpen, flareActive = 0, bankInput = 0) {
    if (!this.started || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (!Number.isFinite(now)) return;

      const safeSpeed = Math.max(0, safeNum(speedMph, 0));
      const safeTuck = clamp(safeNum(tuck, 0), 0, 1);
      const safeProx = clamp(safeNum(proxHeat, 0), 0, 1);
      const safeFlare = clamp(safeNum(flareActive, 0), 0, 1);
      const safeBank = clamp(Math.abs(safeNum(bankInput, 0)), 0, 1);

      if (!flying) {
        this.windGain.gain.setTargetAtTime(chuteOpen ? 0.03 : 0.05, now, 0.15);
        this.rushGain.gain.setTargetAtTime(0.0, now, 0.12);
        this.windFilter.frequency.setTargetAtTime(215, now, 0.15);
        // Gentle open-sky air whisper during canopy FINISH/PHOTO orbit; silent on menu
        if (this.chuteBreezeGain && this.chuteFlutterGain) {
          this.chuteBreezeGain.gain.setTargetAtTime(chuteOpen ? 0.045 : 0.0, now, 0.18);
          this.chuteFlutterGain.gain.setTargetAtTime(chuteOpen ? 0.025 : 0.0, now, 0.18);
        }
        return;
      }

      if (chuteOpen) {
        // Realistic soft nylon ram-air canopy flutter + gentle high-altitude breeze!
        const chuteSpeedNorm = clamp((safeSpeed - 16) / 60, 0, 1);

        // Relax harsh wingsuit roar into soft warm low-end airflow
        this.windGain.gain.setTargetAtTime(0.08 + chuteSpeedNorm * 0.05, now, 0.10);
        this.windFilter.frequency.setTargetAtTime(205 + chuteSpeedNorm * 95, now, 0.10);
        this.rushGain.gain.setTargetAtTime(0.0, now, 0.08);

        if (this.chuteBreezeGain && this.chuteFlutterGain) {
          const targetBreezeGain = 0.17 + chuteSpeedNorm * 0.11;
          const targetBreezeFreq = 510 + chuteSpeedNorm * 310;
          const targetFlutterGain = 0.18 + chuteSpeedNorm * 0.12 + safeBank * 0.05 + safeFlare * 0.05;
          const targetFlutterFreq = 205 + chuteSpeedNorm * 130 + safeFlare * 38;
          const targetLfoHz = 3.6 + chuteSpeedNorm * 3.3 + safeFlare * 1.1;

          this.chuteBreezeGain.gain.setTargetAtTime(targetBreezeGain, now, 0.10);
          this.chuteBreezeBand.frequency.setTargetAtTime(targetBreezeFreq, now, 0.10);
          this.chuteFlutterGain.gain.setTargetAtTime(targetFlutterGain, now, 0.09);
          this.chuteFlutterBand.frequency.setTargetAtTime(targetFlutterFreq, now, 0.09);
          this.chuteLfoPrimary.frequency.setTargetAtTime(targetLfoHz, now, 0.12);
        }
        return;
      }

      // High-speed wingsuit airflow + tuck air-shear rush (fade canopy layers out cleanly)
      const normSpeed = clamp((safeSpeed - 70) / 100, 0, 1);
      const targetWind = 0.28 + normSpeed * 0.44 + safeTuck * 0.18;
      const targetFreq = 280 + normSpeed * 780 + safeTuck * 320;
      const targetRush = normSpeed * 0.16 + safeTuck * 0.22 + safeProx * 0.34;

      this.windGain.gain.setTargetAtTime(targetWind, now, 0.06);
      this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.06);
      this.rushGain.gain.setTargetAtTime(targetRush, now, 0.05);
      this.rushFilter.frequency.setTargetAtTime(750 + safeProx * 1100 + safeTuck * 450, now, 0.05);

      if (this.chuteBreezeGain && this.chuteFlutterGain) {
        this.chuteBreezeGain.gain.setTargetAtTime(0.0, now, 0.08);
        this.chuteFlutterGain.gain.setTargetAtTime(0.0, now, 0.08);
      }

      // Trigger Doppler close-call air-shear whoosh when diving within 6.2m of cliff/arch!
      if (safeProx > 0.72 && performance.now() - this._lastWhoosh > 680) {
        this._lastWhoosh = performance.now();
        this.playDopplerWhoosh(safeProx);
      }
    } catch {
      // Never throw from per-frame WebAudio updates
    }
  }

  playDopplerWhoosh(intensity = 1.0) {
    if (!this.started || !this.ctx || this.muted || !this.noiseBuf) return;
    try {
      const now = this.ctx.currentTime;
      const amp = clamp(safeNum(intensity, 1.0), 0.1, 1.2) * 0.48;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;

      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 3.2;
      filt.frequency.setValueAtTime(1600, now);
      filt.frequency.exponentialRampToValueAtTime(240, now + 0.42);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.onended = () => {
        try {
          src.disconnect();
          filt.disconnect();
          g.disconnect();
        } catch {}
      };
      src.start(now);
      src.stop(now + 0.48);
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  playCountdown(step) {
    if (!this.started || !this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const isGo = step === 0;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isGo ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
      if (isGo) osc.frequency.exponentialRampToValueAtTime(1320, now + 0.14);

      const dur = isGo ? 0.35 : 0.18;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(this.sfxBus || this.master);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {}
      };
      osc.start(now);
      osc.stop(now + dur + 0.03);
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  playRingHit(ringIdx) {
    if (!this.started || !this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastRingTime < 45) return;
    this._lastRingTime = nowMs;

    try {
      const now = this.ctx.currentTime;
      const idx = clamp(Math.round(safeNum(ringIdx, 0)), 0, 16);
      const baseFreq = 523.25 * Math.pow(1.06, idx); // ascending combo chime!
      const dest = this.sfxBus || this.master;

      for (let i = 0; i < 2; i++) {
        const mult = i === 0 ? 1 : 1.5;
        const t0 = now + i * 0.045;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(baseFreq * mult, t0);

        const peak = i === 0 ? 0.18 : 0.10;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);

        osc.connect(g);
        g.connect(dest);
        osc.onended = () => {
          try {
            osc.disconnect();
            g.disconnect();
          } catch {}
        };
        osc.start(t0);
        osc.stop(t0 + 0.37);
      }
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  playChuteOpen() {
    if (!this.started || !this.ctx || this.muted || !this.noiseBuf) return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;

      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(980, now);
      filt.frequency.exponentialRampToValueAtTime(190, now + 0.45);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.74, now + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);

      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.onended = () => {
        try {
          src.disconnect();
          filt.disconnect();
          g.disconnect();
        } catch {}
      };
      src.start(now);
      src.stop(now + 0.59);
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  playFinish(isGold) {
    if (!this.started || !this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const notes = isGold ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      const dest = this.sfxBus || this.master;

      for (let i = 0; i < notes.length; i++) {
        const t0 = now + i * 0.075;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], t0);

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.16, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.65);

        osc.connect(g);
        g.connect(dest);
        osc.onended = () => {
          try {
            osc.disconnect();
            g.disconnect();
          } catch {}
        };
        osc.start(t0);
        osc.stop(t0 + 0.69);
      }
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  /**
   * Ascending IMPOSSIBLE® harmonic chime for Proximity Combo Streaks (`x1..x10`).
   * Safe against rapid consecutive calls: debounced, anti-click enveloped, and compressor-protected.
   */
  playStreakUp(streak) {
    if (!this.started || !this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastStreakTime < 65) return;
    this._lastStreakTime = nowMs;

    try {
      const now = this.ctx.currentTime;
      if (!Number.isFinite(now)) return;

      const tierIdx = clamp(Math.round(safeNum(streak, 1)) - 1, 0, STREAK_SCALE_HZ.length - 1);
      const rootHz = STREAK_SCALE_HZ[tierIdx];
      const dest = this.sfxBus || this.master;

      // Soft high-shelf sheen filter prevents upper-tier harshness at x8..x10
      const toneLP = this.ctx.createBiquadFilter();
      toneLP.type = 'lowpass';
      toneLP.frequency.setValueAtTime(4600, now);
      toneLP.connect(dest);

      // 3-step ascending IMPOSSIBLE® harmonic triad: root (1x), crisp 5th (1.5x), radiant octave (2x)
      const partials = [
        { mult: 1.0, type: 'triangle', peak: 0.115, delay: 0.0,   dur: 0.30 },
        { mult: 1.5, type: 'sine',     peak: 0.088, delay: 0.038, dur: 0.28 },
        { mult: 2.0, type: 'sine',     peak: 0.062, delay: 0.076, dur: 0.32 },
      ];

      let remaining = partials.length;
      for (let i = 0; i < partials.length; i++) {
        const p = partials[i];
        const t0 = now + p.delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(Math.min(4800, rootHz * p.mult), t0);

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(p.peak, t0 + 0.009);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.dur);

        osc.connect(g);
        g.connect(toneLP);
        osc.onended = () => {
          try {
            osc.disconnect();
            g.disconnect();
            remaining--;
            if (remaining <= 0) toneLP.disconnect();
          } catch {}
        };
        osc.start(t0);
        osc.stop(t0 + p.dur + 0.03);
      }
    } catch {
      // Never throw on rapid WebAudio calls
    }
  }

  /**
   * Crisp heroic C Major-9th (Cmaj9) touchdown chord for Bullseye landings.
   * Safe against rapid consecutive calls: debounced, smoothly filtered, anti-click enveloped, zero clipping.
   */
  playBullseye() {
    if (!this.started || !this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastBullseyeTime < 140) return;
    this._lastBullseyeTime = nowMs;

    try {
      const now = this.ctx.currentTime;
      if (!Number.isFinite(now)) return;

      const dest = this.sfxBus || this.master;

      // Gentle blooming sheen filter gives the Cmaj9 chord a crisp, cinematic shimmer without clipping
      const sheen = this.ctx.createBiquadFilter();
      sheen.type = 'lowpass';
      sheen.Q.value = 0.7;
      sheen.frequency.setValueAtTime(1900, now);
      sheen.frequency.exponentialRampToValueAtTime(4400, now + 0.24);
      sheen.connect(dest);

      let remaining = BULLSEYE_CMAJ9_NOTES.length;
      for (let i = 0; i < BULLSEYE_CMAJ9_NOTES.length; i++) {
        const n = BULLSEYE_CMAJ9_NOTES[i];
        const t0 = now + n.delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();

        osc.type = n.type;
        osc.frequency.setValueAtTime(n.freq, t0);

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(n.gain, t0 + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);

        osc.connect(g);
        g.connect(sheen);
        osc.onended = () => {
          try {
            osc.disconnect();
            g.disconnect();
            remaining--;
            if (remaining <= 0) sheen.disconnect();
          } catch {}
        };
        osc.start(t0);
        osc.stop(t0 + n.dur + 0.04);
      }
    } catch {
      // Never throw on rapid WebAudio calls
    }
  }

  playCrash() {
    if (!this.started || !this.ctx || this.muted || !this.noiseBuf) return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;

      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(420, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.68, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.onended = () => {
        try {
          src.disconnect();
          filt.disconnect();
          g.disconnect();
        } catch {}
      };
      src.start(now);
      src.stop(now + 0.39);
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  playWingSnap(perfect = false) {
    if (!this.started || !this.ctx || this.muted || !this.noiseBuf) return;
    try {
      const now = this.ctx.currentTime;
      // Punchy pressurized nylon ram-air wing inflation snap!
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 1.6;
      filt.frequency.setValueAtTime(320, now);
      filt.frequency.exponentialRampToValueAtTime(1450, now + 0.08);
      filt.frequency.exponentialRampToValueAtTime(520, now + 0.36);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(perfect ? 0.56 : 0.42, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.onended = () => {
        try { src.disconnect(); filt.disconnect(); g.disconnect(); } catch {}
      };
      src.start(now);
      src.stop(now + 0.4);

      if (perfect) {
        // Heroic Perfect-Exit chord chime
        const freqs = [523.25, 659.25, 1046.5];
        const dest = this.sfxBus || this.master;
        freqs.forEach((f, idx) => {
          const osc = this.ctx.createOscillator();
          const og = this.ctx.createGain();
          osc.type = idx === 2 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(f, now + idx * 0.03);
          og.gain.setValueAtTime(0.0001, now + idx * 0.03);
          og.gain.linearRampToValueAtTime(0.11, now + idx * 0.03 + 0.015);
          og.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.03 + 0.42);
          osc.connect(og);
          og.connect(dest);
          osc.onended = () => { try { osc.disconnect(); og.disconnect(); } catch {} };
          osc.start(now + idx * 0.03);
          osc.stop(now + idx * 0.03 + 0.45);
        });
      }
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  /**
   * Taut braided-rope snap-twang + carabiner ping + high-energy air burst for BASE Rope-Swing apex release!
   */
  playRopeRelease() {
    if (!this.started || !this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastRopeReleaseTime < 120) return;
    this._lastRopeReleaseTime = nowMs;

    try {
      const now = this.ctx.currentTime;
      if (!Number.isFinite(now)) return;
      const dest = this.sfxBus || this.master;

      // 1. Taut dynamic climbing rope snap-twang (rapid tension unload pitch bend)
      const twangOsc = this.ctx.createOscillator();
      const twangFilt = this.ctx.createBiquadFilter();
      const twangGain = this.ctx.createGain();
      twangOsc.type = 'triangle';
      twangOsc.frequency.setValueAtTime(340, now);
      twangOsc.frequency.exponentialRampToValueAtTime(142, now + 0.19);

      twangFilt.type = 'lowpass';
      twangFilt.Q.value = 2.6;
      twangFilt.frequency.setValueAtTime(1650, now);
      twangFilt.frequency.exponentialRampToValueAtTime(420, now + 0.22);

      twangGain.gain.setValueAtTime(0.0001, now);
      twangGain.gain.linearRampToValueAtTime(0.24, now + 0.006);
      twangGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      twangOsc.connect(twangFilt);
      twangFilt.connect(twangGain);
      twangGain.connect(dest);
      twangOsc.onended = () => {
        try {
          twangOsc.disconnect();
          twangFilt.disconnect();
          twangGain.disconnect();
        } catch {}
      };
      twangOsc.start(now);
      twangOsc.stop(now + 0.27);

      // 2. Crisp steel quick-release shackle/carabiner snap harmonic
      const pingOsc = this.ctx.createOscillator();
      const pingGain = this.ctx.createGain();
      pingOsc.type = 'sine';
      pingOsc.frequency.setValueAtTime(1280, now);
      pingOsc.frequency.exponentialRampToValueAtTime(890, now + 0.085);

      pingGain.gain.setValueAtTime(0.0001, now);
      pingGain.gain.linearRampToValueAtTime(0.09, now + 0.004);
      pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

      pingOsc.connect(pingGain);
      pingGain.connect(dest);
      pingOsc.onended = () => {
        try {
          pingOsc.disconnect();
          pingGain.disconnect();
        } catch {}
      };
      pingOsc.start(now);
      pingOsc.stop(now + 0.11);

      // 3. High-energy upward air burst on launch!
      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;

        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.Q.value = 1.45;
        filt.frequency.setValueAtTime(480, now);
        filt.frequency.exponentialRampToValueAtTime(2200, now + 0.085);
        filt.frequency.exponentialRampToValueAtTime(620, now + 0.36);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.46, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

        src.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        src.onended = () => {
          try {
            src.disconnect();
            filt.disconnect();
            g.disconnect();
          } catch {}
        };
        src.start(now);
        src.stop(now + 0.41);
      }
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  /**
   * Punchy ascending Tony-Hawk-style crystalline trick combo pop for BASE freefall tricks!
   */
  playTrickLand(comboIdx = 0) {
    if (!this.started || !this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastTrickLandTime < 55) return;
    this._lastTrickLandTime = nowMs;

    try {
      const now = this.ctx.currentTime;
      if (!Number.isFinite(now)) return;

      const idx = clamp(Math.round(safeNum(comboIdx, 0)), 0, TRICK_COMBO_HZ.length - 1);
      const rootHz = TRICK_COMBO_HZ[idx];
      const dest = this.sfxBus || this.master;

      // Gentle crystalline sheen lowpass keeps upper-combo pops sparkly without harshness
      const sheenLP = this.ctx.createBiquadFilter();
      sheenLP.type = 'lowpass';
      sheenLP.frequency.setValueAtTime(5400, now);
      sheenLP.connect(dest);

      const voices = [
        { type: 'triangle', startHz: rootHz * 0.74, endHz: rootHz,                         peak: 0.165, delay: 0.0,   dur: 0.19, sweep: 0.018 },
        { type: 'sine',     startHz: Math.min(5200, rootHz * 1.5), endHz: Math.min(5200, rootHz * 1.5), peak: 0.105, delay: 0.024, dur: 0.27, sweep: 0.0 },
        { type: 'sine',     startHz: Math.min(5200, rootHz * 2.0), endHz: Math.min(5200, rootHz * 2.0), peak: 0.075, delay: 0.052, dur: 0.33, sweep: 0.0 },
      ];

      let remaining = voices.length;
      for (let i = 0; i < voices.length; i++) {
        const v = voices[i];
        const t0 = now + v.delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = v.type;
        osc.frequency.setValueAtTime(v.startHz, t0);
        if (v.sweep > 0) {
          osc.frequency.exponentialRampToValueAtTime(v.endHz, t0 + v.sweep);
        }

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(v.peak, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + v.dur);

        osc.connect(g);
        g.connect(sheenLP);
        osc.onended = () => {
          try {
            osc.disconnect();
            g.disconnect();
            remaining--;
            if (remaining <= 0) sheenLP.disconnect();
          } catch {}
        };
        osc.start(t0);
        osc.stop(t0 + v.dur + 0.03);
      }
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  /**
   * Crisp urgent rapid audible BASE altimeter warning double-chirp (internally rate-limited >= 260ms).
   */
  playLowPullAlarm() {
    if (!this.started || !this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastLowPullAlarmTime < 260) return;
    this._lastLowPullAlarmTime = nowMs;

    try {
      const now = this.ctx.currentTime;
      if (!Number.isFinite(now)) return;
      const dest = this.sfxBus || this.master;

      // Focused piezo bandpass filter models a real helmet audible BASE altimeter cleanly without harsh aliasing
      const piezoBP = this.ctx.createBiquadFilter();
      piezoBP.type = 'bandpass';
      piezoBP.frequency.setValueAtTime(2800, now);
      piezoBP.Q.value = 1.9;
      piezoBP.connect(dest);

      const pulses = [
        { delay: 0.0,   f0: 2480, f1: 2680, dur: 0.058, peak: 0.14 },
        { delay: 0.088, f0: 2680, f1: 2880, dur: 0.068, peak: 0.16 },
      ];

      let remaining = pulses.length;
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        const t0 = now + p.delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(p.f0, t0);
        osc.frequency.exponentialRampToValueAtTime(p.f1, t0 + p.dur);

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(p.peak, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.dur);

        osc.connect(g);
        g.connect(piezoBP);
        osc.onended = () => {
          try {
            osc.disconnect();
            g.disconnect();
            remaining--;
            if (remaining <= 0) piezoBP.disconnect();
          } catch {}
        };
        osc.start(t0);
        osc.stop(t0 + p.dur + 0.02);
      }
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  /**
   * Authentic 2-stage BASE deployment sound:
   *  - Stage 1 (0.00s): crisp nylon pilot-chute pitch & 9-ft bridle extraction zip
   *  - Stage 2 (0.38s): deep pressurized 9-cell ram-air canopy crack & air-cell inflation boom!
   */
  playPilotChutePop() {
    if (!this.started || !this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastPilotChuteTime < 180) return;
    this._lastPilotChuteTime = nowMs;

    try {
      const now = this.ctx.currentTime;
      if (!Number.isFinite(now)) return;
      const dest = this.sfxBus || this.master;

      // Stage 1A (0.00s): Crisp container pin-pop / velcro break transient
      const pinOsc = this.ctx.createOscillator();
      const pinGain = this.ctx.createGain();
      pinOsc.type = 'triangle';
      pinOsc.frequency.setValueAtTime(540, now);
      pinOsc.frequency.exponentialRampToValueAtTime(185, now + 0.055);

      pinGain.gain.setValueAtTime(0.0001, now);
      pinGain.gain.linearRampToValueAtTime(0.14, now + 0.005);
      pinGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

      pinOsc.connect(pinGain);
      pinGain.connect(dest);
      pinOsc.onended = () => {
        try {
          pinOsc.disconnect();
          pinGain.disconnect();
        } catch {}
      };
      pinOsc.start(now);
      pinOsc.stop(now + 0.08);

      // Stage 1B (0.00s): Crisp nylon pilot-chute extraction zip
      if (this.noiseBuf) {
        const zipSrc = this.ctx.createBufferSource();
        zipSrc.buffer = this.noiseBuf;

        const zipFilt = this.ctx.createBiquadFilter();
        zipFilt.type = 'bandpass';
        zipFilt.Q.value = 2.0;
        zipFilt.frequency.setValueAtTime(1150, now);
        zipFilt.frequency.exponentialRampToValueAtTime(3400, now + 0.09);
        zipFilt.frequency.exponentialRampToValueAtTime(1480, now + 0.25);

        const zipGain = this.ctx.createGain();
        zipGain.gain.setValueAtTime(0.0001, now);
        zipGain.gain.linearRampToValueAtTime(0.42, now + 0.016);
        zipGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);

        zipSrc.connect(zipFilt);
        zipFilt.connect(zipGain);
        zipGain.connect(this.master);
        zipSrc.onended = () => {
          try {
            zipSrc.disconnect();
            zipFilt.disconnect();
            zipGain.disconnect();
          } catch {}
        };
        zipSrc.start(now);
        zipSrc.stop(now + 0.30);

        // Stage 2A (0.38s): Deep pressurized ram-air canopy crack!
        const tCrack = now + 0.38;
        const crackSrc = this.ctx.createBufferSource();
        crackSrc.buffer = this.noiseBuf;

        const crackFilt = this.ctx.createBiquadFilter();
        crackFilt.type = 'bandpass';
        crackFilt.Q.value = 1.1;
        crackFilt.frequency.setValueAtTime(1680, tCrack);
        crackFilt.frequency.exponentialRampToValueAtTime(280, tCrack + 0.44);

        const crackGain = this.ctx.createGain();
        crackGain.gain.setValueAtTime(0.0001, tCrack);
        crackGain.gain.linearRampToValueAtTime(0.66, tCrack + 0.016);
        crackGain.gain.exponentialRampToValueAtTime(0.0001, tCrack + 0.52);

        crackSrc.connect(crackFilt);
        crackFilt.connect(crackGain);
        crackGain.connect(this.master);
        crackSrc.onended = () => {
          try {
            crackSrc.disconnect();
            crackFilt.disconnect();
            crackGain.disconnect();
          } catch {}
        };
        crackSrc.start(tCrack, 0.35);
        crackSrc.stop(tCrack + 0.55);
      }

      // Stage 2B (0.38s): Pressurized 9-cell canopy air-catch sub-thump
      const tBoom = now + 0.38;
      const boomOsc = this.ctx.createOscillator();
      const boomGain = this.ctx.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(138, tBoom);
      boomOsc.frequency.exponentialRampToValueAtTime(46, tBoom + 0.26);

      boomGain.gain.setValueAtTime(0.0001, tBoom);
      boomGain.gain.linearRampToValueAtTime(0.26, tBoom + 0.014);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + 0.30);

      boomOsc.connect(boomGain);
      boomGain.connect(dest);
      boomOsc.onended = () => {
        try {
          boomOsc.disconnect();
          boomGain.disconnect();
        } catch {}
      };
      boomOsc.start(tBoom);
      boomOsc.stop(tBoom + 0.33);
    } catch {
      // Ignore transient WebAudio errors
    }
  }
}
