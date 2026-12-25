// 元件合成 3.0 · 纯 WebAudio 电子合成器音效引擎（零外部音频文件）

const SFX_CAP = 40;
const CPU_VOICES = 14;
const PENTATONIC = [0, 2, 4, 7, 9];

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function scaleNote(step, base = 329.63) {
  const octave = Math.floor(step / PENTATONIC.length);
  const degree = ((step % PENTATONIC.length) + PENTATONIC.length) % PENTATONIC.length;
  return base * (2 ** ((octave * 12 + PENTATONIC[degree]) / 12));
}

export class SynthAudioEngine {
  constructor(initial = {}) {
    this.muted = initial.muted === true;
    this.musicOn = initial.musicOn === true;
    this.sfxVolume = clamp(Math.round(Number(initial.sfxVolume ?? 80)), 0, 100);
    this.musicVolume = clamp(Math.round(Number(initial.musicVolume ?? 80)), 0, 100);
    this.audio = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.musicFilter = null;
    this.noiseBuffer = null;
    this.sfxVoices = new Set();
    this.musicVoices = new Set();
    this.musicTimer = 0;
    this.musicStep = 0;
    this.musicNext = 0;
    this.musicIntensity = 0;
  }

  ensureAudio() {
    if (!this.audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.audio = new AC();
      const master = this.audio.createGain();
      const compressor = this.audio.createDynamicsCompressor();
      const sfxFilter = this.audio.createBiquadFilter();
      this.musicFilter = this.audio.createBiquadFilter();
      this.sfxBus = this.audio.createGain();
      this.musicBus = this.audio.createGain();

      master.gain.value = 0.88;
      compressor.threshold.value = -16;
      compressor.knee.value = 14;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      sfxFilter.type = 'lowpass';
      sfxFilter.frequency.value = 6000;
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 1400;

      this.sfxBus.connect(sfxFilter);
      sfxFilter.connect(compressor);
      this.musicBus.connect(this.musicFilter);
      this.musicFilter.connect(compressor);
      compressor.connect(master);
      master.connect(this.audio.destination);

      const len = Math.floor(this.audio.sampleRate * 0.22);
      this.noiseBuffer = this.audio.createBuffer(1, len, this.audio.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.36));
      }

      this.applyVolumes(0);
    }
    if (this.audio.state === 'suspended') {
      this.audio.resume().catch(() => {});
    }
    return this.audio.state === 'running';
  }

  unlock() {
    if ((!this.muted && this.sfxVolume > 0) || (this.musicOn && this.musicVolume > 0)) {
      this.ensureAudio();
      if (this.musicOn && this.audio) {
        this.audio.resume().then(() => this.startMusic()).catch(() => {});
      }
    }
  }

  applyVolumes(timeConstant = 0.025) {
    if (!this.audio || !this.sfxBus || !this.musicBus) return;
    const now = this.audio.currentTime;
    const sfxTarget = this.muted ? 0 : (this.sfxVolume / 100) * 0.9;
    const musicTarget = this.musicOn ? (this.musicVolume / 100) * 0.72 : 0;
    if (timeConstant === 0) {
      this.sfxBus.gain.setValueAtTime(sfxTarget, now);
      this.musicBus.gain.setValueAtTime(musicTarget, now);
    } else {
      this.sfxBus.gain.setTargetAtTime(sfxTarget, now, timeConstant);
      this.musicBus.gain.setTargetAtTime(musicTarget, now, timeConstant);
    }
  }

  setMuted(value) { this.muted = Boolean(value); this.applyVolumes(); }
  setSfxVolume(value) { this.sfxVolume = clamp(Math.round(Number(value) || 0), 0, 100); this.applyVolumes(); }
  setMusicVolume(value) { this.musicVolume = clamp(Math.round(Number(value) || 0), 0, 100); this.applyVolumes(); }
  setMusic(on) {
    this.musicOn = Boolean(on);
    if (this.musicOn) { this.ensureAudio(); this.applyVolumes(); this.startMusic(); }
    else { this.applyVolumes(); this.stopMusic(); }
  }
  intensifyMusic(value) {
    this.musicIntensity = clamp(Number(value) || 0, 0, 1);
    if (this.musicFilter && this.audio) {
      this.musicFilter.frequency.setTargetAtTime(1400 + this.musicIntensity * 1400, this.audio.currentTime, 0.25);
    }
  }

  tone(bus, frequency, start, duration, volume, type = 'sine', attack = 0.015, tracked = false, slideTo = null) {
    if (!this.audio) return;
    const osc = this.audio.createOscillator();
    const gain = this.audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.gain.linearRampToValueAtTime(0, start + duration + 0.025);
    osc.connect(gain); gain.connect(bus);
    osc.start(start); osc.stop(start + duration + 0.04);
    const voices = tracked ? this.musicVoices : this.sfxVoices;
    voices.add(osc);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); voices.delete(osc); };
  }

  arcSpark(start, duration, volume, centerFreq = 2600) {
    if (!this.audio || !this.noiseBuffer || !this.sfxBus) return;
    const src = this.audio.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.audio.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(centerFreq, start);
    bp.Q.value = 3.0;
    const gain = this.audio.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(bp); bp.connect(gain); gain.connect(this.sfxBus);
    src.start(start); src.stop(start + duration + 0.02);
    this.sfxVoices.add(src);
    src.onended = () => { src.disconnect(); bp.disconnect(); gain.disconnect(); this.sfxVoices.delete(src); };
  }

  play(kind, level = 1, detail = 1) {
    if (this.muted || this.sfxVolume === 0 || !this.ensureAudio()) return;
    try {
      level = clamp(Number(level) || 1, 1, 10);
      const t = this.audio.currentTime + 0.006;
      const limit = kind === 'cpu' || kind === 'challengeWin' ? SFX_CAP : SFX_CAP - CPU_VOICES;

      if (kind === 'drop') {
        if (this.sfxVoices.size + 2 > limit) return;
        const base = 520 - level * 22;
        this.tone(this.sfxBus, base, t, 0.09, 0.06, 'triangle', 0.003, false, base * 0.65);
        this.tone(this.sfxBus, base * 2, t, 0.045, 0.022, 'sine', 0.002);
        return;
      }
      if (kind === 'impact') {
        if (this.sfxVoices.size + 2 > limit) return;
        const freq = 860 / (1 + (level - 1) * 0.42);
        const strength = clamp(detail / 9, 0.2, 1);
        const dur = 0.06 + level * 0.008;
        this.tone(this.sfxBus, freq, t, dur, 0.042 * strength, level < 5 ? 'triangle' : 'sine', 0.002);
        return;
      }
      if (kind === 'swap') {
        this.tone(this.sfxBus, 640, t, 0.06, 0.07, 'triangle', 0.002);
        this.tone(this.sfxBus, 960, t + 0.05, 0.08, 0.07, 'sine', 0.002);
        return;
      }
      if (kind === 'desolder') {
        this.arcSpark(t, 0.16, 0.085, 1600);
        this.tone(this.sfxBus, 540, t, 0.16, 0.08, 'sine', 0.005, false, 180);
        return;
      }
      if (kind === 'degauss') {
        this.tone(this.sfxBus, 145, t, 0.34, 0.12, 'sawtooth', 0.01, false, 68);
        this.tone(this.sfxBus, 290, t, 0.28, 0.06, 'triangle', 0.01, false, 120);
        return;
      }
      if (kind === 'boost') {
        this.arcSpark(t, 0.14, 0.07, 3400);
        [440, 659.25, 880, 1318.5].forEach((f, i) => {
          this.tone(this.sfxBus, f, t + i * 0.045, 0.26, 0.075, 'triangle', 0.006);
        });
        return;
      }
      if (kind === 'reflow') {
        this.arcSpark(t, 0.18, 0.065, 2900);
        this.tone(this.sfxBus, 587.33, t + 0.03, 0.25, 0.085, 'sine', 0.008);
        this.tone(this.sfxBus, 880, t + 0.09, 0.3, 0.085, 'sine', 0.008);
        return;
      }
      if (kind === 'merge' || kind === 'goldMerge') {
        if (this.sfxVoices.size + 6 > limit) return;
        const comboStep = Math.max(0, (Number(detail) || 1) - 1);
        const root = scaleNote(level - 1 + Math.min(comboStep, 6), kind === 'goldMerge' ? 392.0 : 293.66);
        const dur = 0.32 + level * 0.025;
        this.tone(this.sfxBus, root, t, dur, 0.11, 'sine', 0.01);
        this.tone(this.sfxBus, root * 1.5, t + 0.015, dur * 0.78, 0.045, 'triangle', 0.012);
        this.tone(this.sfxBus, root * 2, t + 0.025, dur * 0.82, 0.04, 'sine', 0.014);
        if (kind === 'goldMerge') {
          this.tone(this.sfxBus, root * 2.5, t + 0.06, dur * 0.7, 0.05, 'sine', 0.01);
          this.tone(this.sfxBus, root * 3, t + 0.1, dur * 0.65, 0.045, 'triangle', 0.01);
        }
        this.arcSpark(t, 0.08 + level * 0.008, 0.035 + level * 0.004, 2100 + level * 220);
        return;
      }
      if (kind === 'overclock') {
        [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
          this.tone(this.sfxBus, f, t + i * 0.055, 0.35, 0.075, 'triangle', 0.008);
        });
        this.arcSpark(t, 0.16, 0.06, 3200);
        return;
      }
      if (kind === 'clear') {
        if (this.sfxVoices.size + 2 > limit) return;
        const freq = scaleNote(detail, 261.63);
        this.tone(this.sfxBus, freq, t, 0.15, 0.085, 'sine', 0.003);
        this.tone(this.sfxBus, freq * 2, t, 0.075, 0.026, 'triangle', 0.002);
        return;
      }

      const chordMap = {
        unlock: [523.25, 659.25, 783.99, 1046.5],
        achievement: [659.25, 783.99, 987.77, 1318.51],
        challengeWin: [523.25, 659.25, 783.99, 1046.5, 1318.51],
        cpu: [523.25, 659.25, 783.99, 1046.5, 1567.98],
        over: [659.25, 523.25, 392.0]
      };
      const notes = chordMap[kind] || [587.33];
      const dur = kind === 'cpu' || kind === 'challengeWin' ? 0.78 : 0.42;
      notes.forEach((freq, i) => {
        if (this.sfxVoices.size + 3 > limit) return;
        const start = t + i * 0.08;
        this.tone(this.sfxBus, freq, start, dur, 0.10, 'sine', 0.015);
        this.tone(this.sfxBus, freq * 1.5, start, dur * 0.72, 0.03, 'sine', 0.02);
      });
    } catch { /* never block gameplay */ }
  }

  scheduleMusic() {
    if (!this.musicOn || !this.audio || document.hidden) return;
    const chords = [
      [130.81, 164.81, 196], [110, 130.81, 164.81],
      [87.31, 130.81, 174.61], [98, 146.83, 196]
    ];
    while (this.musicNext < this.audio.currentTime + 0.4) {
      const chord = chords[Math.floor(this.musicStep / 8) % chords.length];
      if (this.musicStep % 8 === 0) {
        chord.forEach(f => {
          this.tone(this.musicBus, f * 4, this.musicNext, 6.4, 0.04, 'sine', 1.3, true);
        });
      }
      if (this.musicStep % 4 === 2) {
        this.tone(this.musicBus, chord[this.musicStep % chord.length] * 4, this.musicNext, 2.2, 0.016, 'triangle', 0.14, true);
      }
      this.musicNext += 0.76;
      this.musicStep += 1;
    }
  }

  startMusic() {
    if (!this.musicOn || !this.ensureAudio() || this.musicTimer || document.hidden) return;
    this.musicNext = Math.max(this.musicNext, this.audio.currentTime + 0.06);
    this.scheduleMusic();
    this.musicTimer = setInterval(() => this.scheduleMusic(), 220);
  }

  stopMusic() {
    clearInterval(this.musicTimer);
    this.musicTimer = 0;
    this.musicVoices.forEach(osc => { try { osc.stop(); } catch {} });
    this.musicVoices.clear();
  }
}
