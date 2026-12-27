/* Movimento de quem está do outro lado. Os recados chegam em ritmo irregular; aqui eles viram uma linha do tempo.
   Mostro a pessoa um instante atrás, só o bastante para sempre haver um próximo ponto, e esse atraso cresce ou encolhe com a rede.
   Se o próximo ponto não vem, sigo a mesma direção por um quinto de segundo e paro. Tempos em segundos. */
import { lim, ang } from './util.js';
export class Rastro {
  constructor(giros = [3]) { this.gi = giros; this.zera(); }
  zera() { this.b = []; this.off = null; this.j = .02; this.g = .07; this.pt = null; this.u = null; this.lg = 0; }
  poe(ts, v, agora) {
    const f = this.b[this.b.length - 1]; if (f && (ts < f.ts - 1.5 || ts > f.ts + 8)) this.zera(); else if (f && ts <= f.ts) return;
    const o = agora - ts; if (this.off == null || o < this.off) this.off = o; else { this.lg = o - this.off > .9 ? this.lg + 1 : 0; if (this.lg > 6) { this.lg = 0; this.off = o; this.j = .05; } else this.off += Math.min(.004, (o - this.off) * .01); } // o relógio do outro, pelo recado que veio mais rápido; se ele dormiu, acerto de novo
    const j = o - this.off; this.j = j > this.j ? j : this.j + (j - this.j) * .02; const u = this.b[this.b.length - 1];
    if (u) { const g = ts - u.ts; if (g < .6) this.g += (g - this.g) * (g > this.g ? .3 : .05); if (Math.hypot(v[0] - u.v[0], v[2] - u.v[2]) > 4) this.b = []; }
    this.b.push({ ts, v }); if (this.b.length > 40) this.b.shift();
  }
  get atraso() { return lim(this.g * 1.1 + this.j, .05, .45); }
  le(agora) {
    const b = this.b, n = b.length; if (!n) return null; const alvo = agora - this.off - this.atraso;
    if (this.pt == null || Math.abs(alvo - this.pt) > 1) this.pt = alvo; else { const dt = Math.max(0, agora - this.u); this.pt += dt * (1 + lim((alvo - this.pt) * 2, -.25, .3)); } this.u = agora; const t = this.pt;
    if (n === 1 || t <= b[0].ts) return b[0].v.slice(); let i = n - 1; while (i > 0 && b[i].ts > t) i--; if (i > 1) b.splice(0, i - 1), i = 1;
    const a = b[i], c = b[i + 1]; if (c) return this.mistura(a.v, c.v, (t - a.ts) / (c.ts - a.ts));
    const p = b[i - 1]; if (!p) return a.v.slice(); const dt = a.ts - p.ts, e = Math.min(t - a.ts, .2); return dt > .4 ? a.v.slice() : this.mistura(p.v, a.v, 1 + e * (1 - e * 2.5) / dt);
  }
  mistura(a, c, k) { return a.map((v, i) => this.gi.includes(i) ? ang(v + ang(c[i] - v) * k) : v + (c[i] - v) * k); }
}
