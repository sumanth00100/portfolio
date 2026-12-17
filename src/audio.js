import { clamp } from './util.js';

/** A fully synthesised soundscape: sea, wind, rain, thunder, pad & war-drums. No audio files needed. */
export class Soundscape {
  constructor() { this.ctx = null; this.on = false; this.started = false; this.beat = 0; this.chord = -1; }

  _noise(type) {
    const ctx = this.ctx, len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let last = 0, b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else if (type === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
        else d[i] = w;
      }
    }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.start();
    return src;
  }

  _reverb(sec = 4) {
    const ctx = this.ctx, len = ctx.sampleRate * sec, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const cv = ctx.createConvolver(); cv.buffer = buf; return cv;
  }

  async start() {
    if (this.started) { this.setOn(true); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.started = true;
    const master = (this.master = ctx.createGain()); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    const verb = this._reverb(); const verbG = ctx.createGain(); verbG.gain.value = 0.6; verb.connect(verbG); verbG.connect(master);

    // sea
    const sea = this._noise('brown'), seaF = ctx.createBiquadFilter(); seaF.type = 'lowpass'; seaF.frequency.value = 520;
    this.seaG = ctx.createGain(); this.seaG.gain.value = 0.5; sea.connect(seaF); seaF.connect(this.seaG); this.seaG.connect(master);
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.09; lfoG.gain.value = 0.22; lfo.connect(lfoG); lfoG.connect(this.seaG.gain); lfo.start();
    // wind
    const wind = this._noise('pink'), windF = (this.windF = ctx.createBiquadFilter()); windF.type = 'bandpass'; windF.frequency.value = 420; windF.Q.value = 0.8;
    this.windG = ctx.createGain(); this.windG.gain.value = 0.1; wind.connect(windF); windF.connect(this.windG); this.windG.connect(master);
    const wl = ctx.createOscillator(), wlg = ctx.createGain(); wl.frequency.value = 0.13; wlg.gain.value = 180; wl.connect(wlg); wlg.connect(windF.frequency); wl.start();
    // rain
    const rain = this._noise('white'), rainF = ctx.createBiquadFilter(); rainF.type = 'highpass'; rainF.frequency.value = 2600;
    this.rainG = ctx.createGain(); this.rainG.gain.value = 0; rain.connect(rainF); rainF.connect(this.rainG); this.rainG.connect(master);
    // pad
    this.padBus = ctx.createGain(); this.padBus.gain.value = 0.0; const padF = ctx.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 1400; this.padF = padF;
    this.padBus.connect(padF); padF.connect(master); padF.connect(verb);
    this.voices = [];
    for (let i = 0; i < 5; i++) {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'triangle'; o1.detune.value = (i - 2) * 5; o2.detune.value = -(i - 2) * 4;
      g.gain.value = 0.05; o1.connect(g); o2.connect(g); g.connect(this.padBus); o1.start(); o2.start();
      this.voices.push([o1, o2]);
    }
    this.verb = verb;
    this.setOn(true);
  }

  setOn(on) {
    this.on = on;
    if (!this.ctx) return;
    if (on && this.ctx.state === 'suspended') this.ctx.resume();
    this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.6);
  }

  setChord(i) {
    if (!this.ctx || i === this.chord) return;
    this.chord = i;
    const chords = [
      [73.4, 110, 146.8, 174.6, 220],     // Dm
      [58.3, 116.5, 146.8, 174.6, 233.1], // Bb
      [98, 146.8, 196, 233.1, 293.7],     // Gm
      [55, 110, 138.6, 164.8, 220],       // A
      [87.3, 130.8, 174.6, 220, 261.6],   // F
      [73.4, 110, 146.8, 185, 220],       // D
    ];
    const ch = chords[i % chords.length], t = this.ctx.currentTime;
    this.voices.forEach(([a, b], k) => { a.frequency.setTargetAtTime(ch[k], t, 1.4); b.frequency.setTargetAtTime(ch[k] * 2, t, 1.4); });
  }

  drum(vol) {
    const ctx = this.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.28);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    o.connect(g); g.connect(this.master); g.connect(this.verb); o.start(t); o.stop(t + 0.6);
  }

  thunder(storm, dist) {
    if (!this.ctx || !this.on) return;
    const ctx = this.ctx, t = ctx.currentTime, len = 3.2, buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = last * 6 * Math.pow(1 - i / d.length, 1.6) * (1 + Math.sin(i / 3800) * 0.4); }
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(90, t + len);
    const g = ctx.createGain(); g.gain.value = clamp(1.4 - dist / 1400, 0.3, 1.2);
    s.connect(f); f.connect(g); g.connect(this.master); g.connect(this.verb); s.start(t);
  }

  update(env, p, vel, dt) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, st = env.storm;
    this.seaG.gain.setTargetAtTime(0.35 + st * 0.55, t, 0.5);
    this.windG.gain.setTargetAtTime(0.06 + st * 0.5 + clamp(vel * 0.4, 0, 0.1), t, 0.5);
    this.windF.Q.setTargetAtTime(0.7 + st * 1.2, t, 0.5);
    this.rainG.gain.setTargetAtTime(st * st * 0.2, t, 0.5);
    this.padBus.gain.setTargetAtTime(0.06 + 0.16 * (0.35 + st * 0.8) , t, 1.2);
    this.padF.frequency.setTargetAtTime(700 + (1 - st) * 900 + env.stars * 200, t, 1.0);
    const chapter = p < 0.15 ? 0 : p < 0.30 ? 4 : p < 0.485 ? 1 : p < 0.665 ? 2 : p < 0.895 ? 4 : 5;
    this.setChord(chapter);
    // war drums in the storm
    if (st > 0.45 && this.on) {
      this.beat += dt;
      const period = 60 / 74;
      if (this.beat > period) { this.beat = 0; this.drum(0.35 * st); setTimeout(() => this.ctx && this.drum(0.2 * st), period * 500); }
    }
  }
}
