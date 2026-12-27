/* Regras da partida. Só o aparelho de quem criou a sala decide; o outro recebe o estado inteiro.
   S é absoluto e pequeno: dá para salvar, mandar pela rede e retomar de onde parou. */
import { outro, rng, lim } from './util.js'; import { CAPS } from './caps/index.js'; import { Ouvinte } from './ouvinte.js'; import { FL } from './net.js'; import { RECS } from './textos.js';
export const VERSAO = 1;
export function entraCap(S, i) { S.cap = i; const c = CAPS[i]; S.C = { f: 0, pt: {}, inv: [], cp: 0, dk: 0, ...c.ini(rng(S.seed * 31 + i * 977 + 5), S) }; S.ch = null; S.tp = [(S.tp?.[0] || 0) + 1, 'cap']; S.pr = {}; S.ct = 0; }
export function novo(seed) { const S = { v: VERSAO, g: 'cqr', seed: seed || 1, rev: 1, docs: [], rec: [], t: 0, st: { pego: 0, dica: 0, resp: 0 }, ev: [], evn: 0, fim: null, tp: [0, ''], pr: {}, ops: {} }; entraCap(S, 0); return S; }
// Juiz: o que os capítulos usam para mudar o mundo
export class Juiz {
  constructor(ses) { this.ses = ses; this.o = null; this.sil = 0; this.silp = 0; this.pend = []; this.espera = {}; }
  get S() { return this.ses.S; } get C() { return this.ses.S.C; } get W() { return this.ses.W; } get cap() { return CAPS[this.S.cap]; }
  P(r) { const s = this.ses, p = r === s.role ? s.me : s.online ? s.mate : null; return p && p.cap === this.S.cap ? p : null; }
  suja() { this.mudou = true; }
  ev(k, ...a) { const S = this.S; S.ev.push([++S.evn, k, ...a]); if (S.ev.length > 14) S.ev.shift(); this.mudou = true; }
  voz(id, x, y, z, o) { this.ev('voz', id, x ?? null, y ?? null, z ?? null, o ?? null); }
  som(id, x, y, z, o) { this.ev('som', id, x ?? null, y ?? null, z ?? null, o ?? null); }
  depois(t, f) { this.pend.push([t, f, this.S.cap]); } // some se a sala cair; nada essencial depende disso
  fase(n) { this.C.f = n; this.C.dk = 0; this.C.ft = 0; this.mudou = true; }
  porta(id, v) { if ((this.C.pt[id] || 0) !== v) { this.C.pt[id] = v; this.mudou = true; } }
  da(it) { if (!this.C.inv.includes(it)) this.C.inv.push(it); this.mudou = true; } tem(it) { return this.C.inv.includes(it); } tira(it) { this.C.inv = this.C.inv.filter(q => q !== it); this.mudou = true; }
  perto(r, x, z, d, y) { const p = this.P(r); return !!p && Math.hypot(p.x - x, p.z - z) < d && (y == null || Math.abs(p.y - y) < 1.4); }
  dentro(r, x0, z0, x1, z1) { const p = this.P(r); return !!p && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1; }
  ambos(f) { return f('A') && f('B'); }
  // barulho num ponto: i de 0 a 1 (1 = estrondo ouvido a 18 m)
  barulho(x, z, i) { this.o?.ouve(x, z, i); }
  // uma voz chama pelo nome; responder é erro (até o fim do jogo)
  chama(r, x, y, z, voz, falso = 1) { this.S.ch = { n: this.S.evn + 1, r, x, y, z, voz, t: 0, vez: 0, falso }; this.mudou = true; }
  silencio(dur = 5) { if (this.sil <= 0) { this.sil = dur + 1.6; this.silD = dur; this.quem = {}; } }
  proximo(i = this.S.cap + 1) { entraCap(this.S, i); this.o = null; this.sil = 0; this.pend = []; this.mudou = true; }
  volta(r) { const S = this.S; S.st.pego++; this.C.pg = (this.C.pg || 0) + 1; S.tp = [S.tp[0] + 1, 'pego', r]; S.ch = null; this.sil = 0; this.o?.recolhe(14); this.cap.pego?.(S, this.C, r, this); this.mudou = true; }
  final(n) { this.S.fim = n; this.mudou = true; }
}
const J = ses => ses.J ||= new Juiz(ses);
export const Regras = {
  aplica(S, role, a, ses) { const j = J(ses), C = S.C, cap = CAPS[S.cap]; j.mudou = false; const [k, id, v] = a;
    if (k === 'pr') { if (id === S.cap && !S.pr[role]) { S.pr[role] = 1; return true; } return false; }
    if (k === 'cap') { if (S.cap !== id - 1 || !S.pr[role]) return false; return false; }
    if (S.fim) return false;
    if (k === 'u') { const r = cap.usa(S, C, role, String(id), v, j); return !!(r || j.mudou); }
    if (k === 'p') { if (v != null && (C.pt[id] ? 1 : 0) === (v ? 1 : 0)) return false; const t = cap.tranca?.(S, C, id, role, j); if (t) { if (t !== true) j.ev('aviso', role, t); j.som('tranca', ...pos(j, id)); return true; } C.pt[id] = C.pt[id] ? 0 : 1; j.som(C.pt[id] ? 'porta' : 'porta_f', ...pos(j, id)); const p = pos(j, id); if (p.length) j.barulho(p[0], p[2], role === 'A' ? .42 : .2); return true; }
    if (k === 'doc') { let m = false; if (!S.docs.includes(id)) { S.docs.push(id); m = true; } if (RECS.includes(id) && !S.rec.includes(id)) { S.rec.push(id); m = true; j.ev('rec', role, id); } if (cap.leu?.(S, C, role, id, j)) m = true; return m || j.mudou; }
    if (k === 'resp') { const c = S.ch; if (!c || c.r !== role && c.r !== '*') return false; S.st.resp++; S.ch = null; if (cap.respondeu?.(S, C, role, c, j)) return true; j.ev('respondeu', role, c.x, c.y, c.z); const p = j.P(role); if (p) j.barulho(p.x, p.z, 1); return true; }
    if (k === 'dica') { const n = cap.dicas(S, C, role).length; if (C.dk >= n) return false; if (C.dk && S.t - (C.dkT || 0) < 45) { j.ev('aviso', role, 'Procurem mais um pouco.'); return true; } C.dk++; C.dkT = S.t; S.st.dica++; return true; }
    if (k === 'ops') { S.ops[role] = v; return true; }
    return false; },
  passo(S, dt, ses) { const j = J(ses), cap = CAPS[S.cap], C = S.C; j.mudou = false; if (S.fim) return; const pronto = S.pr.A && S.pr.B && ses.W?.cap === S.cap; if (!pronto) return; S.t += dt; S.ct += dt; C.ft = (C.ft || 0) + dt;
    for (let i = j.pend.length - 1; i >= 0; i--) { const p = j.pend[i]; p[0] -= dt; if (p[0] <= 0) { j.pend.splice(i, 1); if (p[2] === S.cap) p[1](S, C); } }
    // chamado: a voz repete até duas vezes e desiste
    if (S.ch) { const c = S.ch; c.t += dt; const vez = c.t > 4.2 ? 2 : c.t > .2 ? 1 : 0; if (vez > c.vez) { c.vez = vez; j.ev('voz', c.voz, c.x, c.y, c.z, { so: c.r === '*' ? null : c.r, falso: c.falso }); } if (c.t > 9.5) { S.ch = null; j.mudou = true; cap.ignorou?.(S, C, c, j); } }
    // silêncio: quem se mexe é ouvido
    if (j.sil > 0) { j.sil -= dt; const at = j.sil < j.silD; for (const r of 'AB') { const p = j.P(r); if (!p) continue; const q = j.quem[r]; if (at && q) { const v = Math.hypot(p.x - q[0], p.z - q[1]); q[2] = (q[2] || 0) + (v > .012 ? dt : 0); if (q[2] > .55 && !(p.fl & FL.esc)) { j.sil = 0; (cap.mexeu || ((S, C, r, j) => { j.volta(r); }))(S, C, r, j); break; } j.quem[r] = [p.x, p.z, q[2]]; } else j.quem[r] = [p.x, p.z, 0]; } if (j.sil <= 0) { j.sil = 0; cap.calou?.(S, C, j); } }
    cap.passo?.(S, C, dt, j);
    const cfg = !S.fim && S.cap === CAPS.indexOf(cap) ? cap.ouvinte?.(S, C, j) : null; if (cfg && ses.W.nav) { j.o ||= new Ouvinte(j); j.o.passo(dt, cfg); } else if (j.o) { j.o = null; }
    const D = ses.dyn; D.o = j.o ? j.o.rede() : null; D.s = j.sil > 0 ? (j.sil < j.silD ? 2 : 1) : 0; D.c = +S.ct.toFixed(1); cap.dyn?.(S, C, D, j);
    if (j.mudou) ses.suja(); },
};
const pos = (j, id) => { const p = j.W?.portas[id]; return p ? [p.x.x, p.x.y + 1, p.x.z] : []; };
