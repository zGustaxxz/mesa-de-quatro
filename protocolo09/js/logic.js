// Regras do jogo, sem gráficos. O anfitrião aplica ações e publica o estado inteiro.
import { STEPS, MELODY, SEAT_OK, STONES, OBJ } from './content.js';

export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const other = r => r === 'A' ? 'B' : 'A';
export const FLOOR = { cols: 7, rows: 5 };

function path(r) {                       // caminho de oeste a leste numa grade 7x5, sem ambiguidade
  let y = Math.floor(r() * FLOOR.rows); const p = [[0, y]];
  for (let x = 0; x < FLOOR.cols - 1; x++) {
    if (x > 0 && x % 2 === 1) { let t = Math.floor(r() * FLOOR.rows); if (t === y) t = (y + 2) % FLOOR.rows; const d = Math.sign(t - y); while (y !== t) { y += d; p.push([x, y]); } }
    p.push([x + 1, y]);
  }
  return p;
}
const cache = new Map();
export function puzzle(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const r = rng(seed), all = [...Array(12).keys()];
  const setA = shuffle(all, r).slice(0, 6), setB = shuffle(all, r).slice(0, 6);
  const pick3 = () => shuffle([0,1,2,3,4,5], r).slice(0, 3);
  const books = shuffle([0,1,2,3,4,5], r).slice(0, 3);
  const P = {
    dial: { A: setA, B: setB }, code: { A: pick3(), B: pick3() },
    startDial: { A: [0,0,0], B: [0,0,0] },
    bookAsk: books, bookOrder: books.slice().sort((a, b) => a - b), bookSlots: shuffle([0,1,2,3,4,5,6,7,8], r),
    floorB: path(r), floorA: path(r),
    shadow: { x: Math.floor(r() * 18) + 3, y: Math.floor(r() * 18) + 3 },
    arcs: shuffle([0,1,2,3,4,5,6,7,8,9,10,11], r).slice(0, 5),
    runes: shuffle(all, r).slice(0, 6),
  };
  for (const k of ['A','B']) { P.startDial[k] = P.code[k].map(c => (c + 1 + Math.floor(r() * 5)) % 6); }
  P.runePos = { A: shuffle([0,1,2,3,4,5], r), B: shuffle([0,1,2,3,4,5], r) };
  P.rune = (n, k) => Math.floor(rng(seed + n * 131 + k * 7919)() * 6);
  P.arcFor = k => Math.floor(rng(seed + 555 + k * 97)() * 5);
  cache.set(seed, P); return P;
}

export const SHN = 24;                   // posições por eixo da escultura
export function newState(seed) {
  const P = puzzle(seed);
  return { v: 1, seed, rev: 1, step: 0, t: 0,
    dial: { A: P.startDial.A.slice(), B: P.startDial.B.slice() }, open: { A: 0, B: 0 },
    ck: [3, 36], it: { fita: 'w', relogio: 'w', esteto: 'w', sineta: 'w' }, votes: {}, ch: [],
    bk: 0, pi: 0, sh: [(P.shadow.x + 11) % SHN, (P.shadow.y + 8) % SHN], cross: { A: 0, B: 0 },
    shade: 0, pan: { A: [0,0,0,0], B: [0,0,0,0] }, rit: 0, rk: 0, mir: { A: 0, B: 0 },
    pet: 0, hint: {}, docs: { A: ['cartaA'], B: ['cartaB'] }, st: { falls: 0, hints: 0, err: 0 }, end: -1, ev: 0 };
}
export const newDyn = () => ({ hold: 0, sh: null, wait: 0, rt: 0 });
export const stepOf = s => STEPS[s.step];
export const petals = s => { let n = 0; for (let i = 0; i < 9; i++) if (s.pet >> i & 1) n++; return n; };
export const allPetals = s => petals(s) === 9;
export const shDist = (a, b) => { const d = Math.abs(a - b) % SHN; return Math.min(d, SHN - d); };
export const panSum = (s, r) => s.pan[r].reduce((q, on, i) => q + (on ? STONES[r][i][1] : 0), 0);
export const inv = (s, r) => Object.keys(OBJ).filter(k => s.it[k] === r);
export const seatOf = (s, i) => Object.keys(OBJ).find(k => s.it[k] === 's' + i);
export const ritTurn = s => (s.rit % 2 === 0) ? 'A' : 'B';
export const ritRune = s => puzzle(s.seed).rune(s.rit, s.rk);
const adv = (s, name) => { s.step = STEPS.indexOf(name); s.votes = {}; };

// Devolve true se mudou algo. Valida papel e etapa: nada aqui confia no cliente.
export function apply(s, role, a) {
  const P = puzzle(s.seed), st = stepOf(s), ok = applyInner(s, role, a, P, st);
  if (ok) s.rev++; return ok;
}
function applyInner(s, role, a, P, st) {
  const O = other(role);
  switch (a.k) {
    case 'dial': { if (st !== 'ante' || s.open[role] || !(a.i >= 0 && a.i < 3)) return false;
      s.dial[role][a.i] = (s.dial[role][a.i] + (a.d < 0 ? 5 : 1)) % 6;
      if (s.dial[role].every((v, i) => v === P.code[role][i])) s.open[role] = 1;
      return true; }
    case 'crank': { if (st !== 'clock') return false;
      if (role === 'B') s.ck[0] = (s.ck[0] + (a.d < 0 ? 11 : 1)) % 12; else s.ck[1] = (s.ck[1] + (a.d < 0 ? 57 : 3)) % 60;
      if (s.ck[0] === 9 && s.ck[1] === 9) adv(s, 'dinner');
      return true; }
    case 'take': { if (s.it[a.o] === undefined || s.step > STEPS.indexOf('dinner')) return false;
      const w = s.it[a.o]; if (w === 'A' || w === 'B') return false;
      if (w === 'w' && ((a.o === 'fita' && role !== 'B') || (a.o === 'relogio' && role !== 'A'))) return false;
      s.it[a.o] = role; return true; }
    case 'give': { if (s.it[a.o] !== role) return false; s.it[a.o] = O; return true; }
    case 'seat': { if (st !== 'dinner' || s.it[a.o] !== role || !(a.i >= 0 && a.i < 4) || seatOf(s, a.i)) return false;
      s.it[a.o] = 's' + a.i;
      if (Object.keys(OBJ).every(k => s.it[k][0] === 's')) { if (SEAT_OK.every((k, i) => s.it[k] === 's' + i)) adv(s, 'choice1'); else { s.st.err++; s.ev++; } }
      return true; }
    case 'vote': { const n = { choice1: 0, choice2: 1, choice3: 2 }[st]; if (n === undefined || (a.v !== 0 && a.v !== 1)) return false;
      s.votes[role] = a.v;
      if (s.votes.A !== undefined && s.votes.A === s.votes.B) { s.ch[n] = a.v; adv(s, STEPS[s.step + 1]); }
      return true; }
    case 'book': { if (st !== 'books' || role !== 'A') return false;
      if (a.i === P.bookOrder[s.bk]) { s.bk++; if (s.bk === 3) adv(s, 'floorB'); } else { s.bk = 0; s.st.err++; s.ev++; }
      return true; }
    case 'fall': s.st.falls++; return true;
    case 'key': { if (st !== 'piano' || !(a.n >= 0 && a.n < 7)) return false;
      if (role !== (s.pi % 2 === 0 ? 'A' : 'B')) { if (s.pi === 0) return false; s.pi = 0; s.ev++; return true; }
      if (a.n === MELODY[s.pi]) { s.pi++; if (s.pi === 8) adv(s, 'shadow'); } else { s.pi = (role === 'A' && a.n === MELODY[0]) ? 1 : 0; s.st.err++; s.ev++; }
      return true; }
    case 'rot': { if (st !== 'shadow') return false; const i = role === 'A' ? 0 : 1; s.sh[i] = (s.sh[i] + (a.d < 0 ? SHN - 1 : 1)) % SHN;
      if (shDist(s.sh[0], P.shadow.x) === 0 && shDist(s.sh[1], P.shadow.y) === 0) adv(s, 'choice2');
      return true; }
    case 'stone': { if (st !== 'scale' || !(a.i >= 0 && a.i < 4)) return false; s.pan[role][a.i] ^= 1;
      if (panSum(s, 'A') === 9 && panSum(s, 'B') === 9) adv(s, 'ritual');
      return true; }
    case 'rune': { if (st !== 'ritual' || role !== ritTurn(s)) return false;
      if (a.g === ritRune(s)) { s.rit++; s.rk = 0; if (s.rit === 9) adv(s, 'choice3'); } else { s.rit = Math.max(0, s.rit - 1); s.rk++; s.st.err++; s.ev++; }
      return true; }
    case 'mirror': { if (st !== 'truth' || s.mir[role]) return false; s.mir[role] = 1; if (!s.docs[role].includes('espelho' + role)) s.docs[role].push('espelho' + role);
      if (s.mir.A && s.mir.B) adv(s, 'final'); return true; }
    case 'petal': { if (!(a.i >= 0 && a.i < 9) || s.pet >> a.i & 1) return false; s.pet |= 1 << a.i; return true; }
    case 'doc': { if (s.docs[role].includes(a.id) || typeof a.id !== 'string' || a.id.length > 12) return false; s.docs[role].push(a.id); return true; }
    case 'hint': { const h = s.hint[st] || 0; if (h >= 3) return false; s.hint[st] = h + 1; s.st.hints++; return true; }
  }
  return false;
}

/* Tempo e posições: só o anfitrião executa.
   p = {A:{x,y,z,yaw,pitch,lamp,hold,zone}, B:{...}|null}; geo = âncoras do mundo */
export function tick(s, d, dt, p, geo) {
  s.t += dt; const st = stepOf(s), P = puzzle(s.seed); let ch = false;
  const both = p.A && p.B, hold = id => both && p.A.hold === id && p.B.hold === id;
  if (st === 'ante' && s.open.A && s.open.B && both && p.A.z < geo.anteZ && p.B.z < geo.anteZ) { adv(s, 'levers'); ch = true; }
  const timed = (cond, secs, fn) => { if (cond) { d.hold += dt / secs; if (d.hold >= 1) { d.hold = 0; fn(); ch = true; } } else d.hold = Math.max(0, d.hold - dt * 2); };
  if (st === 'levers') timed(both && p.A.hold && p.B.hold && p.A.hold !== p.B.hold && /^lev/.test(p.A.hold) && /^lev/.test(p.B.hold), 1.6, () => adv(s, 'clock'));
  if (st === 'floorB' && p.B && geo.eastBank(p.B)) { adv(s, 'floorA'); ch = true; }
  if (st === 'floorA' && p.A && geo.eastBank(p.A)) { adv(s, 'piano'); ch = true; }
  if (st === 'bridge') { for (const r of ['A','B']) if (p[r] && !s.cross[r] && geo.crossed(p[r])) { s.cross[r] = 1; ch = true; }
    if (s.cross.A && s.cross.B) { adv(s, 'shade'); d.sh = null; d.wait = 5; ch = true; } }
  if (st === 'shade' && both && geo.inChamber(p.A) && geo.inChamber(p.B)) {
    if (!d.sh) { d.wait -= dt; if (d.wait <= 0) { d.k = (d.k || 0) + 1; d.sh = { arc: P.arcFor(d.k + s.shade * 10), vis: (s.shade + (d.k > 40 ? 1 : 0)) % 2 ? 'B' : 'A', t: 0, f: 0, a: 0, b: 0 }; } }
    else { const h = d.sh, pos = geo.shadePos(h.arc, h.t); h.a = aims(p.A, pos) ? 1 : 0; h.b = aims(p.B, pos) ? 1 : 0;
      h.f = Math.max(0, Math.min(1, h.f + (h.a && h.b ? dt / 1.8 : -dt / 2.5))); if (!(h.a && h.b)) h.t += dt / 26 * (h.a || h.b ? .45 : 1);
      if (h.f >= 1) { s.shade++; d.sh = null; d.wait = 3.2; ch = true; if (s.shade >= 3) adv(s, 'scale'); }
      else if (h.t >= 1) { d.sh = null; d.wait = 4; s.st.falls++; s.ev++; ch = true; } }
  }
  if (st === 'ritual' && s.rit > 0) { d.rt += dt; if (d.rs !== s.rit + '/' + s.rk) { d.rs = s.rit + '/' + s.rk; d.rt = 0; } if (d.rt > 22) { d.rt = 0; s.rit--; s.rk++; s.ev++; ch = true; } } else d.rt = 0;
  if (st === 'door9') timed(hold('door9'), 2, () => adv(s, 'truth'));
  if (st === 'final') { let id = -1; for (let i = 0; i < 5; i++) if (hold('fin' + i) && (i < 4 || allPetals(s))) id = i; timed(id >= 0, 3, () => { s.end = id; adv(s, 'end'); }); }
  if (ch) s.rev++; return ch;
}
export function aims(p, pos) {
  if (!p.lamp) return false; const dx = pos.x - p.x, dz = pos.z - p.z, d = Math.hypot(dx, dz); if (d < .4) return true;
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); return (dx * fx + dz * fz) / d > .955;
}
