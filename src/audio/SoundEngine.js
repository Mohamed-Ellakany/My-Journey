export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.initialized = false;
    this.isDay = false;
    this.isWinter = false;
    this.stepTimer = 0;
    this.ambienceGain = null;
    this.ambienceFilter = null;
    this.windOsc = null;
    this.cricketInterval = null;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    this.startAmbience();
    this.initialized = true;
  }

  setMuted(mute) {
    this.muted = mute;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(mute ? 0 : 0.45, now + 0.15);
  }

  toggleMute() {
    this.unlock();
    this.setMuted(!this.muted);
    return this.muted;
  }

  startAmbience() {
    if (!this.ctx) return;

    // Gentle filtered pink-ish breeze noise
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 1.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.isWinter ? 620 : 340;
    this.ambienceFilter = filter;

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = this.isWinter ? 0.14 : 0.08;

    noise.connect(filter);
    filter.connect(this.ambienceGain);
    this.ambienceGain.connect(this.masterGain);
    noise.start();

    // Subtle night cricket / daytime bird chirp timer (paused during snowy winter)
    this.cricketInterval = window.setInterval(() => {
      if (!this.ctx || this.muted || this.isWinter || this.ctx.state !== 'running') return;
      if (Math.random() > 0.45) return;
      if (this.isDay) {
        this.playBirdChirp();
      } else {
        this.playNightCricket();
      }
    }, 2600);
  }

  setDayMode(isDay) {
    this.isDay = isDay;
    if (this.initialized && !this.muted) {
      this.playDayNightChime(isDay);
    }
  }

  setWinterMode(isWinter) {
    this.isWinter = isWinter;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.ambienceFilter) {
      this.ambienceFilter.frequency.cancelScheduledValues(now);
      this.ambienceFilter.frequency.linearRampToValueAtTime(isWinter ? 620 : 340, now + 0.8);
    }
    if (this.ambienceGain) {
      this.ambienceGain.gain.cancelScheduledValues(now);
      this.ambienceGain.gain.linearRampToValueAtTime(isWinter ? 0.14 : 0.08, now + 0.8);
    }
    if (this.initialized && !this.muted) {
      this.playWinterChime(isWinter);
    }
  }

  playWinterChime(isWinter) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = isWinter ? [880, 1046.5, 1318.5] : [659.25, 587.33, 523.25];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.055, now + i * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.42);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.45);
    });
  }

  playFootstep(isSprint = false) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    const baseFreq = isSprint ? 135 + Math.random() * 25 : 105 + Math.random() * 20;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.075);

    filter.type = 'lowpass';
    filter.frequency.value = isSprint ? 620 : 420;

    gain.gain.setValueAtTime(isSprint ? 0.14 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.09);
  }

  playPopupChime() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
      gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.38);
    });
  }

  playDayNightChime(isDay) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = isDay ? [440, 554.37, 659.25, 880] : [659.25, 523.25, 392, 329.63];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.08, now + i * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.55);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.6);
    });
  }

  playNightCricket() {
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4100 + Math.random() * 160, now + i * 0.055);
      gain.gain.setValueAtTime(0.0001, now + i * 0.055);
      gain.gain.linearRampToValueAtTime(0.018, now + i * 0.055 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.042);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.045);
    }
  }

  playBirdChirp() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const startF = 1800 + Math.random() * 600;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * 1.45, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(startF * 0.9, now + 0.17);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.025, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playDogBark() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Two cute playful barks: "woof-woof!"
    const barks = [
      { t: 0, f0: 420, f1: 680, f2: 260, dur: 0.13, vol: 0.11 },
      { t: 0.17, f0: 470, f1: 760, f2: 310, dur: 0.14, vol: 0.1 }
    ];
    barks.forEach((b) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(b.f0, now + b.t);
      osc.frequency.exponentialRampToValueAtTime(b.f1, now + b.t + 0.035);
      osc.frequency.exponentialRampToValueAtTime(b.f2, now + b.t + b.dur);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(620, now + b.t);
      filter.Q.value = 1.4;

      gain.gain.setValueAtTime(0.001, now + b.t);
      gain.gain.linearRampToValueAtTime(b.vol, now + b.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + b.t + b.dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + b.t);
      osc.stop(now + b.t + b.dur + 0.02);
    });
  }
}
