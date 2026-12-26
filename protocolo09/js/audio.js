// Trilha e efeitos, tudo sintetizado no navegador.
import { MELODY } from './content.js';
const SC = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88];
export const Snd = {
  ctx: null, vol: { m: .7, s: .9 }, mode: '', next: 0, beat: 0,
  start() { if (this.ctx) { this.ctx.resume?.(); return; } const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; try { this.ctx = new AC(); } catch { return; }
    const c = this.ctx, out = this.out = c.createDynamicsCompressor(); out.connect(c.destination); this.mus = c.createGain(); this.sfx = c.createGain(); this.rev = c.createConvolver(); const n = c.sampleRate * 3.2 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); } this.rev.buffer = b; const wet = c.createGain(); wet.gain.value = .5; this.rev.connect(wet).connect(out); this.mus.connect(out); this.mus.connect(this.rev); this.sfx.connect(out); const ss = c.createGain(); ss.gain.value = .55; this.sfx.connect(ss).connect(this.rev);
    const nb = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // vento contínuo
    const w = c.createBufferSource(); w.buffer = nb; w.loop = true; const f = this.windF = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 1.4; const g = this.wind = c.createGain(); g.gain.value = .018; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .09; lg.gain.value = 160; l.connect(lg).connect(f.frequency); l.start(); w.connect(f).connect(g).connect(this.mus); w.start(); this.setVol(); this.next = c.currentTime + .2; },
  setVol(m, s) { if (m !== undefined) this.vol.m = m; if (s !== undefined) this.vol.s = s; if (this.ctx) { this.mus.gain.value = this.vol.m * .8; this.sfx.gain.value = this.vol.s; } },
  tone(f, t, d, { type = 'sine', g = .1, a = .005, to = 'sfx', slide = 0, det = 0 } = {}) { const c = this.ctx; if (!c) return; t = t || c.currentTime; const o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d); o.detune.value = det; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v).connect(this[to]); o.start(t); o.stop(t + d + .05); },
  hiss(t, d, { f = 1200, q = 1, g = .1, type = 'bandpass', a = .004, to = 'sfx', slide = 1 } = {}) { const c = this.ctx; if (!c) return; t = t || c.currentTime; const s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); if (slide !== 1) b.frequency.exponentialRampToValueAtTime(f * slide, t + d); b.Q.value = q; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(v).connect(this[to]); s.start(t, Math.random()); s.stop(t + d + .05); },
  box(f, t, g = .07) { this.tone(f * 2, t, 1.7, { g, to: 'mus' }); this.tone(f * 6.02, t, .5, { g: g * .25, to: 'mus' }); this.tone(f * 2.003, t, 1.1, { g: g * .5, type: 'triangle', to: 'mus' }); },
  piano(n, to = 'sfx') { const f = SC[n], t = this.ctx?.currentTime; this.tone(f, t, 1.9, { g: .2, type: 'triangle', to }); this.tone(f * 2, t, 1.2, { g: .06, to }); this.tone(f * 3.01, t, .5, { g: .03, to }); this.hiss(t, .04, { f: 2400, g: .03, to }); },
  play(k, x = 0) { const c = this.ctx; if (!c) return; const t = c.currentTime, T = this.tone.bind(this), H = this.hiss.bind(this);
    switch (k) {
      case 'step': H(t, .1, { f: 160 + Math.random() * 90, g: .11, type: 'lowpass' }); H(t + .02, .05, { f: 900 + Math.random() * 400, g: .018 }); break;
      case 'click': H(t, .04, { f: 2600, g: .1, q: 4 }); T(180, t, .06, { g: .1, type: 'square' }); break;
      case 'dial': for (let i = 0; i < 3; i++) H(t + i * .035, .03, { f: 3000 - i * 500, g: .08, q: 6 }); break;
      case 'lock': H(t, .06, { f: 1400, g: .2, q: 3 }); T(110, t + .05, .3, { g: .25, slide: .6 }); H(t + .12, .1, { f: 700, g: .2 }); break;
      case 'door': H(t, 1.5, { f: 240, g: .16, q: 9, slide: 1.8, a: .3 }); T(62, t, 1.4, { g: .12, type: 'sawtooth', a: .2, slide: 1.25 }); T(48, t + 1.35, .5, { g: .3, slide: .7 }); break;
      case 'stone': H(t, 2.2, { f: 130, g: .5, type: 'lowpass', a: .3 }); T(38, t, 2.2, { g: .3, a: .3, type: 'triangle' }); T(42, t + 2.1, .6, { g: .5, slide: .6 }); break;
      case 'lever': H(t, .2, { f: 500, g: .2, q: 2 }); T(90, t, .25, { g: .2, type: 'square', slide: .7 }); break;
      case 'crank': H(t, .05, { f: 1800, g: .09, q: 8 }); T(240, t, .05, { g: .05, type: 'square' }); break;
      case 'page': H(t, .28, { f: 3600, g: .07, slide: .5, a: .06 }); break;
      case 'take': T(660, t, .3, { g: .07 }); T(990, t + .07, .5, { g: .06 }); break;
      case 'put': T(220, t, .16, { g: .14, type: 'triangle' }); H(t, .05, { f: 1200, g: .1 }); break;
      case 'good': [0, 4, 2].forEach((n, i) => this.box(SC[n + (i === 2 ? 3 : 0)] || 440, t + i * .13, .1)); break;
      case 'big': [[220, 0], [329.6, .12], [440, .24], [659.3, .4], [880, .6]].forEach(([f, d]) => { T(f, t + d, 2.6, { g: .11, type: 'triangle' }); T(f * 2.01, t + d, 1.6, { g: .04 }); }); T(55, t, 2.6, { g: .3 }); break;
      case 'bad': T(98, t, .7, { g: .22, type: 'sawtooth', slide: .7 }); T(103, t, .7, { g: .16, type: 'sawtooth', slide: .68 }); break;
      case 'bell': T(1568, t, 2.2, { g: .1 }); T(2349, t, 1.4, { g: .05 }); T(3951, t, .6, { g: .03 }); break;
      case 'clock': for (const [f, g] of [[110, .3], [220, .16], [277, .1], [439, .08]]) T(f, t, 4, { g }); break;
      case 'petal': [6, 4, 5, 2].forEach((n, i) => T(SC[n] * 2, t + i * .09, 1.3, { g: .06 })); break;
      case 'ping': T(1175, t, .18, { g: .08 }); T(1760, t + .1, .35, { g: .07 }); break;
      case 'chat': T(880, t, .1, { g: .05 }); break;
      case 'lamp': H(t, .25, { f: 700, g: .07, a: .05, slide: 2 }); T(x ? 330 : 247, t, .5, { g: .05 }); break;
      case 'fall': T(400, t, 1.1, { g: .18, slide: .1, type: 'triangle' }); H(t, 1.1, { f: 900, g: .16, slide: .15 }); break;
      case 'whisper': for (let i = 0; i < 6; i++) H(t + i * .16 + Math.random() * .08, .16, { f: 1800 + Math.random() * 2600, g: .035, q: 3, a: .05 }); break;
      case 'shade': T(41, t, 3, { g: .4, type: 'sawtooth', a: .8, slide: .8 }); T(43.5, t, 3, { g: .35, type: 'sawtooth', a: .8 }); H(t, 2.6, { f: 300, g: .14, slide: 5, a: 1.6 }); break;
      case 'burn': H(t, 1.4, { f: 900, g: .24, type: 'highpass', a: .02 }); T(660, t, 1.2, { g: .12, slide: 2 }); break;
      case 'rune': T(SC[x % 7], t, 1.6, { g: .14, type: 'triangle' }); T(SC[x % 7] * 1.5, t, 1, { g: .05 }); break;
      case 'heart': T(52, t, .18, { g: .4, slide: .6 }); T(48, t + .22, .2, { g: .3, slide: .6 }); break;
      case 'fire': H(t, .7, { f: 500, g: .2, type: 'lowpass', a: .05 }); break;
    } },
  // música generativa: chamada a cada quadro
  update(mode) { const c = this.ctx; if (!c || c.state !== 'running') return; if (mode !== this.mode) { this.mode = mode; this.beat = 0; this.next = Math.max(this.next, c.currentTime + .3); this.wind.gain.setTargetAtTime(mode === 'cripta' ? .045 : mode === 'nono' ? .006 : .02, c.currentTime, 2); this.windF.frequency.setTargetAtTime(mode === 'cripta' ? 170 : 320, c.currentTime, 2); }
    while (this.next < c.currentTime + .4) { this.compose(mode, this.beat++, this.next); this.next += mode === 'sombra' ? .42 : mode === 'fim' ? .56 : .66; } },
  pad(fs, t, d, g = .022) { for (const f of fs) for (const q of [-6, 7]) this.tone(f, t, d, { g, type: 'triangle', a: d * .35, to: 'mus', det: q }); },
  compose(m, b, t) { const ch = [[110, 164.8, 220, 261.6], [82.4, 123.5, 207.7, 246.9], [87.3, 130.8, 220, 261.6], [82.4, 123.5, 164.8, 246.9]], R = Math.random;
    const mel = (bar, g) => { const i = b % (bar * 8); if (i % bar === 0) { const n = i / bar, k = MELODY[n]; this.box(SC[k] * ([1, 7].includes(n) ? (n === 1 ? 2 : 1) : 1), t + R() * .03, g); } };
    if (m === 'menu') { if (b % 8 === 0) this.pad(ch[(b / 8) % 4 | 0], t, 6.5); mel(2, .075); }
    else if (m === 'casa') { if (b % 16 === 0) this.pad(ch[(b / 16) % 4 | 0].slice(0, 3), t, 11, .018); if (b % 48 > 30) mel(2, .028); if (R() < .035) this.tone(SC[R() * 7 | 0] / 2, t, 3, { g: .025, to: 'mus' }); if (b % 2 === 0) this.hiss(t, .03, { f: 2100, q: 9, g: .012, to: 'mus' }); }
    else if (m === 'bib') { if (b % 16 === 0) this.pad([[98, 146.8, 233], [87.3, 130.8, 207.7], [92.5, 138.6, 220], [73.4, 146.8, 220]][(b / 16) % 4 | 0], t, 11, .02); if (R() < .09) this.box(SC[[0, 2, 5, 6, 3][R() * 5 | 0]] * (R() < .5 ? 1 : .5), t, .022); }
    else if (m === 'cripta') { if (b % 14 === 0) this.pad([[55, 82.4, 116.5], [51.9, 77.8, 110], [58.3, 87.3, 123.5]][(b / 14) % 3 | 0], t, 10, .034); if (R() < .06) this.hiss(t, 1.4, { f: 500 + R() * 700, q: 14, g: .02, a: .5, to: 'mus' }); if (R() < .03) this.tone(1900 + R() * 900, t, .6, { g: .012, to: 'mus' }); }
    else if (m === 'sombra') { if (b % 4 === 0) { this.tone(46, t, .4, { g: .28, slide: .6, to: 'mus' }); this.tone(44, t + .19, .4, { g: .18, slide: .6, to: 'mus' }); } if (b % 8 === 0) this.pad([58.3, 61.7, 87.3], t, 4, .035); if (R() < .16) this.hiss(t, .5, { f: 2500 + R() * 2000, q: 5, g: .03, a: .3, to: 'mus' }); }
    else if (m === 'nono' || m === 'fim') { const k = m === 'fim' ? 1.5 : 1; if (b % 8 === 0) { const c2 = [[110, 164.8, 220, 261.6, 329.6], [87.3, 174.6, 220, 261.6, 349.2], [130.8, 196, 261.6, 329.6, 392], [98, 196, 246.9, 293.7, 392]][(b / 8) % 4 | 0]; this.pad(c2, t, 6.4, .02 * k); } mel(2, .06 * k); if (b % 2) this.box(SC[[0, 2, 4, 5][(b >> 1) % 4]] / 2, t, .02 * k); } },
};
