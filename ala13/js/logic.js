// Regras, sem gráficos. O anfitrião aplica ações, move as criaturas e publica o estado inteiro.
import { STEPS, ALAS, NOMES } from './content.js';
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const other = r => r === 'A' ? 'B' : 'A', stepOf = s => STEPS[s.step], I = Object.fromEntries(STEPS.map((s, i) => [s, i]));
const cache = new Map();
export function puzzle(seed) {
  if (cache.has(seed)) return cache.get(seed); const r = rng(seed), P = {};
  P.quadro = shuffle([0, 1, 2, 3, 4, 5], r); P.ordem = shuffle([0, 1, 2, 3, 4, 5], r).slice(0, 3);              // etiqueta de cada chave; alas a ligar
  P.leitos = shuffle([0, 1, 2, 3, 4, 5], r).slice(0, 2).concat(6 + Math.floor(r() * 6)); P.leitos = shuffle(P.leitos, r);
  P.nomes = shuffle(NOMES.slice(0, 12).map((_, i) => i), r).slice(0, 9); P.mortos = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], r).slice(0, 3); // gavetas certas
  P.hora = shuffle(Array.from({ length: 9 }, (_, i) => 12 + i * 21 + Math.floor(r() * 12)), r); P.gavs = P.mortos.slice().sort((a, b) => P.hora[a] - P.hora[b]);
  P.fig = (n, e) => { const q = rng(seed + 77 + n * 131 + e * 977), t = Math.floor(q() * 3), o = shuffle([1, 2, 3], q); return { t, o }; };
  P.cacos = shuffle([...Array(16).keys()], r); cache.set(seed, P); return P;
}
export const hora = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export const figPose = (s, P, n, e, ps, j) => { const f = P.fig(n, e); return j === f.t ? ps : (ps + f.o[j]) % 4; };
export const observador = s => s.cp % 2 ? 'B' : 'A';
export const newState = seed => ({ v: 1, g: 'a13', seed, step: 0, rev: 1, t: 0, ev: 0, fz: [], pr: [0, 0, 0], gv: [], vl: { W: 0, E: 0 }, cp: 0, er: 0, ps: 0, fit: 0, docs: { A: [], B: [] }, hint: {}, st: { m: 0, h: 0, e: 0 }, end: -1, fica: '' });
export const newDyn = () => ({ bo: 0, bt: 9, n: null, p: null, v: [0, 0], l: null, w: [], vg: 0, h: 0, k: { A: [0, ''], B: [0, ''] }, im: { A: 0, B: 0 }, sp: 0, fk: null, dz: 0 });
const adv = (s, n) => { s.step = I[n]; s.hint = {}; };

export function apply(s, role, a) { // devolve se mudou
  if (!a || s.end >= 0) return false; const st = stepOf(s), P = puzzle(s.seed); let ok = false;
  switch (a.k) {
    case 'doc': if (typeof a.id === 'string' && a.id.length < 14 && !s.docs[role].includes(a.id)) { s.docs[role].push(a.id); ok = true; } break;
    case 'hint': { const n = s.hint[st] || 0; if (n < 3) { s.hint[st] = n + 1; s.st.h++; ok = true; } break; }
    case 'fita': if (Number.isInteger(a.i) && a.i >= 0 && a.i < 6 && !(s.fit >> a.i & 1)) { s.fit |= 1 << a.i; ok = true; } break;
    case 'chave': if (st !== 'luz' || !(a.i >= 0 && a.i < 6) || s.fz.includes(a.i)) break; if (P.quadro[a.i] === P.ordem[s.fz.length]) { s.fz.push(a.i); if (s.fz.length === 3) adv(s, 'pront'); } else { s.fz = []; s.ev++; s.st.e++; } ok = true; break;
    case 'ficha': { if (st !== 'pront' || !(a.i >= 0 && a.i < 12)) break; const q = P.leitos.indexOf(a.i); if (q >= 0) { if (s.pr[q]) break; s.pr[q] = 1; if (s.pr.every(x => x)) adv(s, 'gavetas'); } else { s.ev++; s.st.e++; s.bar = [a.i, s.ev]; } ok = true; break; }
    case 'falar': if (st === 'pront' && (a.i === 0 || a.i === 1)) { s.fala = [a.i, (s.fala?.[1] || 0) + 1]; ok = true; } break;
    case 'gav': if (st !== 'gavetas' || !(a.i >= 0 && a.i < 9) || s.gv.includes(a.i)) break; if (P.gavs[s.gv.length] === a.i) { s.gv.push(a.i); if (s.gv.length === 3) adv(s, 'valv'); } else { s.gv = []; s.ev++; s.st.e++; s.bar = [a.i, s.ev]; } ok = true; break;
    case 'pose': if (st === 'capela' && role !== observador(s) && a.i >= 0 && a.i < 4 && a.i !== s.ps) { s.ps = a.i; ok = true; } break;
    case 'aponta': if (st !== 'capela' || role !== observador(s) || !(a.i >= 0 && a.i < 3)) break; if (P.fig(s.cp, s.er).t === a.i) { s.cp++; s.ps = 0; if (s.cp >= 4) adv(s, 'cald'); } else { s.er++; s.ev++; s.st.e++; s.bar = [a.i, s.ev]; } ok = true; break;
    case 'som': if (st === 'cald' && Number.isFinite(a.x) && Number.isFinite(a.z)) { s.som = [a.x, a.z, (s.som?.[2] || 0) + 1, a.c ? 1 : 0]; ok = true; } break;
  }
  if (ok) s.rev++; return ok;
}

const D2 = (a, x, z) => Math.hypot(a.x - x, a.z - z);
export function ve(p, x, z, cone = .70) { if (!p) return false; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1e-6; if (d > (p.lamp ? 40 : 6)) return false; return (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d > cone; }
const rumo = (o, x, z, v, dt) => { const d = D2(o, x, z); if (d < .02) return 0; const k = Math.min(1, v * dt / d); o.x += (x - o.x) * k; o.z += (z - o.z) * k; o.y = Math.atan2(-(x - o.x), -(z - o.z)) || o.y; if (k < 1) o.y = Math.atan2(o.x - x, o.z - z); return d; };
export const PEGA = { n: 1.15, p: 1.05, l: 1.0 };
function pega(s, d, r, w) { d.k[r] = [d.k[r][0] + 1, w]; d.im[r] = 6; s.st.m++; s.ev++; }

export function tick(s, d, dt, P, geo) { // devolve se o estado salvo mudou
  if (s.end >= 0) return false; s.t += dt; let ch = false; const st = stepOf(s), pz = puzzle(s.seed), both = P.A && P.B; for (const r of 'AB') d.im[r] = Math.max(0, d.im[r] - dt); if (d.st !== st) { d.st = st; d.bo = 0; d.bt = 11; d.h = 0; d.fk = null; }
  const R = () => Math.random();
  // apagões
  if (st === 'valv' || st === 'vigilia') { if (d.bo > 0) d.bo = Math.max(0, d.bo - dt); else if ((d.bt -= dt) <= 0) { d.bo = st === 'valv' ? 1.5 : 1.0; d.bt = 11 + R() * 6; } }
  if (st === 'pront') { // Odete: ouve passos, vê a luz da lanterna, não tem certeza de quem fica parado no escuro
    const W = geo.ronda, n = d.n ||= { x: 17.5, z: -10.2, y: 0, m: 0, t: 0, i: 3 }; const dentro = 'AB'.split('').filter(r => P[r] && geo.em(P[r], 'enf') && !d.im[r]);
    if (s.fala && s.fala[1] !== d.fl) { d.fl = s.fala[1]; if (d.sp <= 0) { d.sp = 9; n.m = 3; n.t = 7; n.a = geo.falantes[s.fala[0]]; } } d.sp = Math.max(0, d.sp - dt);
    if (s.bar && s.bar[1] !== d.br) { d.br = s.bar[1]; const b = geo.leito(s.bar[0]); n.m = 1; n.t = 9; n.a = [b.x, b.z]; }
    if (dentro.length) {
      let alvo = null, ad = 99; for (const r of dentro) { const p = P[r], q = D2(n, p.x, p.z); const nota = (p.lamp && r === 'A' && q < 5.2) || (p.beam === 2 && q < 3.6) || (p.beam === 3 && q < 9) || (p.beam === 1 && q < 1.5); if (nota && q < ad) { alvo = p; ad = q; } if (q < PEGA.n && (p.beam > 0 || (p.lamp && r === 'A'))) { n.c = (n.c || 0) + dt; if (n.c > .35) { pega(s, d, r, 'n'); n.c = 0; n.m = 0; n.x = 17.5; n.z = -10.2; ch = true; alvo = null; } } }
      if (alvo && n.m !== 3) { n.m = 1; n.t = 4.5; n.a = [alvo.x, alvo.z]; }
      n.t -= dt; if (n.m === 1 || n.m === 3) { const dd = geo.anda(n, n.a[0], n.a[1], n.m === 3 ? 2.1 : 1.75, dt); if (n.m === 1 && dd < 1.0) { n.m = 2; n.t = 3.2; } if (n.t <= 0) { n.m = 0; n.i = Math.floor(R() * W.length); } }
      else if (n.m === 2) { if (n.t <= 0) { n.m = 0; let far = 0, fi = 0; W.forEach((w, i) => { const q = Math.min(...dentro.map(r => D2(P[r], w[0], w[1]))); if (q > far) { far = q; fi = i; } }); n.i = fi; } }
      else if (geo.anda(n, W[n.i][0], W[n.i][1], 1.15, dt) < .4) n.i = (n.i + (R() < .75 ? 1 : W.length - 1)) % W.length;
    }
  } else d.n = null;
  if (st === 'valv') { // a paciente do corredor
    const p = d.p ||= { x: 0, z: -32.6, s: 0, q: 5, o: 0 }, no = 'AB'.split('').filter(r => P[r] && geo.em(P[r], 'longo') && !d.im[r]), vis = d.bo > 0 ? [] : no.filter(r => ve(P[r], p.x, p.z)); p.s = vis.length; p.q = Math.max(0, p.q - dt); // q: dormindo
    if (no.length === 2 && p.q <= 0) { if (vis.length === 2) { p.o += dt; if (p.o > 1.5 && Math.abs(p.x) > 1.2) { p.x = 0; p.z = -32.6; p.q = 4; p.o = 0; p.f = (p.f || 0) + 1; } } else { p.o = Math.max(0, p.o - dt); if (!vis.length) { const tg = no.map(r => [r, (/^v[WE]/.test(P[r].hold) ? 0 : 6) + D2(p, P[r].x, P[r].z)]).sort((a, b) => a[1] - b[1])[0][0]; const q = P[tg]; if (rumo(p, q.x, q.z, d.bo > 0 ? 4.6 : 2.5, dt) < PEGA.p) { pega(s, d, tg, 'p'); const i = /E/.test(P[tg].hold) || q.x > 0 ? 1 : 0; if (!s.vl[i ? 'E' : 'W']) d.v[i] = Math.max(0, d.v[i] - .3); p.x = 0; p.z = -32.6; p.q = 5; ch = true; } } } }
    for (const [k, i] of [['W', 0], ['E', 1]]) if (!s.vl[k]) { if (no.some(r => P[r].hold === 'v' + k)) { d.v[i] += dt / 12; if (d.v[i] >= 1) { s.vl[k] = 1; ch = true; } } } else d.v[i] = 1;
    if (s.vl.W && s.vl.E) { adv(s, 'capela'); ch = true; }
  } else d.p = null;
  if (st === 'capela' && both) { d.ft = (d.ft ?? 7) - dt; if (d.ft <= 0) { d.ft = 8 + R() * 7; d.fk = [(d.fk?.[0] || 0) + 1, observador(s), (s.ps + 1 + Math.floor(R() * 3)) % 4]; } }
  if (st === 'cald') { // o que escuta
    const calma = 1 - Math.min(.3, .06 * (s.st.m - (d.m0 ??= s.st.m))), l = d.l ||= { x: 101, z: 9, y: 0, m: 0, t: 0, a: [101, 9] }, no = 'AB'.split('').filter(r => P[r] && geo.em(P[r], 'cald') && !d.im[r]); let ouve = null, forte = 0; const bar = (x, z, a) => { const q = a - D2(l, x, z); if (q > forte) { forte = q; ouve = [x, z]; } };
    if (s.som && s.som[2] !== d.sm) { if (d.sm !== undefined || s.som[2] === 1) bar(s.som[0], s.som[1], 99); d.sm = s.som[2]; }
    for (const r of no) { const p = P[r]; if (p.beam === 3) bar(p.x, p.z, 15); else if (p.beam === 2) bar(p.x, p.z, 7); if (p.hold === 'alcapao') bar(p.x, p.z, 8); }
    if (ouve) { const novo = l.m !== 1; l.m = 1; l.t = 5; l.a = ouve; if (novo) l.r = (l.r || 0) + 1; } l.t -= dt; const dd = geo.anda(l, l.a[0], l.a[1], (l.m === 1 ? 3.4 : 1.0) * calma, dt);
    if (l.m === 1 && dd < .7) { l.m = 2; l.t = 3.5; } else if (l.t <= 0 && (l.m || dd < .7 || l.t < -14)) { l.m = 0; l.t = 0; const p = no.length && R() < .45 ? P[no[Math.floor(R() * no.length)]] : { x: 101, z: 12 }, fim = no.some(r => P[r].z > 22.3); l.a = geo.livre(p.x + (R() - .5) * 13, fim ? 4 + R() * 11 : Math.max(4.4, Math.min(23, p.z + (R() - .5) * 15))); }
    for (const r of no) if (D2(l, P[r].x, P[r].z) < PEGA.l && P[r].z < 25.5) { pega(s, d, r, 'l'); l.m = 0; l.t = 0; l.a = [101, 9]; ch = true; break; }
    if (both && P.A.hold === 'alcapao' && P.B.hold === 'alcapao') { d.h += dt; if (d.h > 2.5) { adv(s, 'vigilia'); d.h = 0; ch = true; } } else d.h = Math.max(0, d.h - dt);
  } else d.l = null;
  if (st === 'vigilia') { // sonâmbulos em volta do círculo
    if (!d.w.length) d.w = [0, 1, 2, 3, 4].map(i => ({ a: i * 1.2566 + .5, r: 7.6 + (i % 2), s: 0 })); const c = geo.centro, no = both && D2(P.A, c.x, c.z) < 3 && D2(P.B, c.x, c.z) < 3; d.dz = no ? 1 : 0;
    if (no) { d.vg += dt / 78; const n = 3 + (d.vg > .25 ? 1 : 0) + (d.vg > .5 ? 1 : 0), v = .62 + d.vg * .42; let toque = null; d.w.forEach((w, i) => { if (i >= n) { w.r = 9; return; } const x = c.x + Math.sin(w.a) * w.r, z = c.z + Math.cos(w.a) * w.r; w.s = d.bo > 0 ? 0 : (ve(P.A, x, z, .66) ? 1 : 0) + (ve(P.B, x, z, .66) ? 1 : 0); if (w.s) { w.r = Math.min(8.6, w.r + dt * .45); w.n = 0; } else { w.r -= dt * v * (d.bo > 0 ? 1.7 : 1); w.a += dt * .05 * (i % 2 ? 1 : -1); } if (w.r < 1.3) toque = [x, z]; });
      if (toque) { const r = D2(P.A, ...toque) < D2(P.B, ...toque) ? 'A' : 'B'; pega(s, d, r, 's'); d.vg = Math.max(0, d.vg - 2.5 / 13); d.w.forEach((w, i) => { w.r = 8 + (i % 2); w.a += 1.1; }); ch = true; }
      if (d.vg >= 1) { adv(s, 'final'); ch = true; } }
  } else if (d.w.length) d.w = [];
  if (st === 'final' && both) { const a = P.A.hold, b = P.B.hold, cama = /^cama/; let e = -1; if (cama.test(a) && cama.test(b)) e = 0; else if (a === 'cadeira' && b === 'saida' || b === 'cadeira' && a === 'saida') e = 1; else if (a === 'saida' && b === 'saida') e = 2; else if (a === 'micro' && b === 'micro' && s.fit === 63) e = 3; if (e >= 0) { d.h += dt; if (d.h > 3) { s.end = e; s.fica = e === 1 ? (a === 'cadeira' ? 'A' : 'B') : ''; adv(s, 'fim'); ch = true; } } else d.h = Math.max(0, d.h - dt * 2); }
  if (ch) s.rev++; return ch;
}
