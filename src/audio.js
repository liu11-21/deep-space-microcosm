// ============================================================================
// Weightless Ethereal Cosmic Ambient Synthesizer (Web Audio API)
// ============================================================================

export class CosmicAudioSynth {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.padFilter = null;
    this.voices = [];
    this.shimmerGain = null;
    this.shimmerOsc = null;
  }

  init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);

      this.padFilter = this.ctx.createBiquadFilter();
      this.padFilter.type = 'lowpass';
      this.padFilter.frequency.value = 340;
      this.padFilter.Q.value = 0.7;
      this.padFilter.connect(this.masterGain);

      const filterLfo = this.ctx.createOscillator();
      const filterLfoGain = this.ctx.createGain();
      filterLfo.type = 'sine';
      filterLfo.frequency.value = 0.065;
      filterLfoGain.gain.value = 110;
      filterLfo.connect(filterLfoGain);
      filterLfoGain.connect(this.padFilter.frequency);
      filterLfo.start();

      [
        { freq: 65.41, type: 'sine', gain: 0.24, lfoRate: 0.05, detune: -3 },
        { freq: 98.00, type: 'sine', gain: 0.16, lfoRate: 0.08, detune: 4 },
        { freq: 146.83, type: 'triangle', gain: 0.07, lfoRate: 0.11, detune: -5 },
        { freq: 246.94, type: 'sine', gain: 0.045, lfoRate: 0.09, detune: 6 }
      ].forEach((spec) => {
        const osc = this.ctx.createOscillator();
        osc.type = spec.type;
        osc.frequency.value = spec.freq;
        osc.detune.value = spec.detune;
        const vGain = this.ctx.createGain();
        vGain.gain.value = spec.gain;
        const ampLfo = this.ctx.createOscillator();
        const ampLfoDepth = this.ctx.createGain();
        ampLfo.type = 'sine';
        ampLfo.frequency.value = spec.lfoRate;
        ampLfoDepth.gain.value = spec.gain * 0.28;
        ampLfo.connect(ampLfoDepth);
        ampLfoDepth.connect(vGain.gain);
        ampLfo.start();
        osc.connect(vGain);
        vGain.connect(this.padFilter);
        osc.start();
        this.voices.push({ osc, baseFreq: spec.freq, vGain });
      });

      const shimmerOsc = this.ctx.createOscillator();
      shimmerOsc.type = 'sine';
      shimmerOsc.frequency.value = 392.0;
      this.shimmerGain = this.ctx.createGain();
      this.shimmerGain.gain.value = 0.012;
      shimmerOsc.connect(this.shimmerGain);
      this.shimmerGain.connect(this.padFilter);
      shimmerOsc.start();
      this.shimmerOsc = shimmerOsc;
    } catch {
      this.ctx = null;
    }
  }

  toggle() {
    this.init();
    if (!this.ctx) return false;
    try {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.enabled = !this.enabled;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(this.enabled ? 0.24 : 0.0, now + 1.1);
      if (this.enabled) this.playPing(523.25, 0.55);
    } catch {
      this.enabled = false;
    }
    return this.enabled;
  }

  update(exponent, zoomVelocity) {
    if (!this.enabled || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const t = Math.max(0, Math.min(1, (26.0 - exponent) / 20.4));
      const ratio = 1.0 + t * 0.14;
      for (const v of this.voices) v.osc.frequency.setTargetAtTime(v.baseFreq * ratio, now, 0.35);
      this.padFilter.frequency.setTargetAtTime(260 + t * 320, now, 0.3);
      if (this.shimmerGain) {
        this.shimmerGain.gain.setTargetAtTime(0.012 + Math.min(1.0, Math.abs(zoomVelocity) * 0.45) * 0.032, now, 0.25);
      }
      if (this.shimmerOsc) this.shimmerOsc.frequency.setTargetAtTime(392.0 * ratio, now, 0.35);
    } catch {}
  }

  playPing(freq = 587.33, dur = 0.55) {
    if (!this.enabled || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    } catch {}
  }
}
