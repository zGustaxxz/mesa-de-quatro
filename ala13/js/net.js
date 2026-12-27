/* Rede. Um único protocolo: cada lado publica um objeto com seu estado ABSOLUTO, e o que chegar por último vale.
   Nada depende de entrega garantida: ações ficam na fila até o anfitrião confirmar.
   O transporte é o ../rede.js do Mesa Cheia: canal direto entre os aparelhos e, se ele não abrir, os servidores MQTT, tudo cifrado. */
import { newState, newDyn, apply, tick, other } from './logic.js';
const rid = () => Math.random().toString(36).slice(2, 10);
export const TAM = 6;
export const newCode = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return Array.from({ length: TAM }, () => a[Math.random() * a.length | 0]).join(''); };
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, TAM);

class RedeT {
  async open(code, host, cb) {
    if (typeof Rede === 'undefined') throw { code: 'network' };
    const r = this.r = await Rede.entra(code), seen = new Map(); if (this.dead) return r.sai();
    const ps = () => r.peers().filter(p => !p.sameTab && p.presence.p9).map(p => p.peer); let here = [], on = false, last = Date.now(), t0 = last;
    r.on('p9', ({ peer, data }) => { if (this.dead || !data || !data.o || data.o.v !== 1 || !(data.z > (seen.get(peer) || 0))) return; seen.set(peer, data.z); cb.msg(peer, data.o); }); // atrasado não desfaz o que já chegou
    this.z = 0; this.ps = () => here; r.presence({ p9: host ? 'h' : 'g' });
    this.iv = setInterval(() => { const now = Date.now(), slept = now - last > 3000; last = now; const l = ps(); for (const p of here) if (!l.includes(p) && !slept) cb.left(p); here = l; const c = r.connected(); if (c !== on) cb.link(on = c); if (!host) for (const p of r.peers()) if (p.presence.p9 === 'h') r.direto(p.peer); }, 400); // quem entra é quem chama o dono
    while (!r.connected()) { if (this.dead) return; if (Date.now() - t0 > 15000) { this.close(); throw { code: 'network' }; } await new Promise(k => setTimeout(k, 150)); }
  }
  send(o) { if (this.ps && !this.dead) { const l = this.ps(); if (l.length) this.r.jato('p9', { z: ++this.z, o }, l, true); } }
  close() { this.dead = true; clearInterval(this.iv); this.r?.sai(); }
}
// BroadcastChannel: só para testes com duas abas
class BcT { async open(code, _h, cb) { this.id = rid(); this.c = new BroadcastChannel('a13-' + code); this.c.onmessage = e => { const m = e.data; if (globalThis.P09_LOSS && Math.random() < globalThis.P09_LOSS) return; const go = () => m.bye ? cb.left(m.id) : cb.msg(m.id, m.o); globalThis.P09_LAG ? setTimeout(go, globalThis.P09_LAG * (.5 + Math.random())) : go(); }; cb.link(true); addEventListener('pagehide', () => this.close()); } send(o) { this.full = { ...this.full, ...o }; this.c?.postMessage({ id: this.id, o: this.full }); } close() { this.c?.postMessage({ id: this.id, bye: 1 }); this.c?.close(); this.c = null; } }
const pickTransport = force => force === 'bc' ? new BcT() : new RedeT();

const num = (v, d = 0) => Number.isFinite(v) ? v : d;
export class Session {
  constructor({ role, host, code, state, seed, solo = false }) { this.role = role; this.host = host; this.code = code; this.solo = solo; this.S = state || (host ? newState(seed ?? (Math.random() * 1e9 | 0)) : null); this.dyn = newDyn(); this.id = rid(); this.mateId = null; this.mate = null; this.mateAt = 0; this.q = []; this.seq = 0; this.seen = 0; this.chat = []; this.cn = 0; this.mcn = 0; this.png = null; this.me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, lamp: 0, hold: '', beam: -1 }; this.on = {}; this.acc = 0; this.linked = false; this.epoch = rid(); }
  emit(k, ...a) { this.on[k]?.(...a); }
  async open(force) { this.t = pickTransport(force); await this.t.open(this.code, this.host, { msg: (p, o) => { try { this.recv(p, o); } catch (e) { console.warn('mensagem ignorada', e); } }, left: p => { if (p === this.matePeer) { this.mate = null; this.emit('mate', false); } }, link: ok => { this.linked = ok; this.emit('link', ok); }, fail: e => this.emit('fail', e) }); this.push(); }
  close() { this.t?.close(); this.t = null; }
  get online() { return this.solo || (this.mate && performance.now() - this.mateAt < 6000); }
  act(a) { if (this.host) this.commit(this.role, a); else { this.q.push([++this.seq, a]); if (this.q.length > 24) this.q.shift(); this.acc = 1; } }
  mateAct(a) { this.commit(other(this.role), a); }
  commit(role, a) { if (!this.S || !apply(this.S, role, a)) return false; this.acc = 1; this.emit('state', this.S, role, a); return true; }
  say(text, kind = '') { text = String(text).slice(0, 140); this.chat.push([++this.cn, text, kind]); if (this.chat.length > 4) this.chat.shift(); this.acc = 1; this.emit('chat', this.role, text, kind); }
  ping(x, y, z) { this.png = [(this.png?.[0] || 0) + 1, +x.toFixed(2), +y.toFixed(2), +z.toFixed(2)]; this.acc = 1; this.emit('ping', this.role, x, y, z); }
  recv(peer, o) {
    if (this.host) { if (o.h) return; if (this.mateId && o.id !== this.mateId && this.online) return; if (o.id !== this.mateId) { this.mateId = o.id; this.seen = 0; this.mcn = 0; this.mpn = 0; } }
    else { if (!o.h || (o.mate && o.mate !== this.id)) { if (o.h && o.mate) this.emit('full'); return; } if (o.id !== this.mateId) { this.mateId = o.id; this.mcn = 0; this.mpn = 0; } if (o.r && o.r === this.role && o.mate === this.id) { this.role = other(o.r); this.emit('role', this.role); } }
    const was = this.online; this.matePeer = peer; this.mateAt = performance.now(); const p = Array.isArray(o.p) ? o.p : []; this.mate = { x: num(p[0]), y: num(p[1]), z: num(p[2]), yaw: num(p[3]), pitch: num(p[4]), lamp: p[5] ? 1 : 0, hold: typeof p[6] === 'string' ? p[6].slice(0, 10) : '', beam: num(p[7], -1), ready: !!o.go, name: String(o.n || '').slice(0, 18) }; if (!was) this.emit('mate', true);
    if (this.host) { if (Array.isArray(o.q)) for (const e of o.q) if (Array.isArray(e) && e[0] > this.seen && e[1] && typeof e[1] === 'object') { this.seen = e[0]; this.commit(other(this.role), e[1]); } this.mateRev = o.rv === this.epoch + this.S.rev; }
    else { if (o.ack >= 0) this.q = this.q.filter(e => e[0] > o.ack); if (o.d) this.dyn = o.d; if (o.s && typeof o.s === 'object' && o.ep && o.ep + o.s.rev !== this.rv) { this.rv = o.ep + o.s.rev; const first = !this.S; this.S = o.s; this.emit('state', this.S, null, null, first); } }
    if (Array.isArray(o.c)) for (const c of o.c) if (c[0] > this.mcn) { this.mcn = c[0]; this.emit('chat', other(this.role), String(c[1]).slice(0, 140), String(c[2] || '')); }
    if (Array.isArray(o.g) && o.g[0] > (this.mpn || 0)) { this.mpn = o.g[0]; this.emit('ping', other(this.role), num(o.g[1]), num(o.g[2]), num(o.g[3])); }
  }
  push() { if (!this.t) return; const m = this.me, r = v => Math.round(v * 100) / 100, o = { v: 1, h: this.host ? 1 : 0, id: this.id, r: this.role, n: this.name || '', go: this.ready ? 1 : 0, p: [r(m.x), r(m.y), r(m.z), r(m.yaw), r(m.pitch), m.lamp ? 1 : 0, m.hold || '', m.beam], c: this.chat, g: this.png }; if (this.host) { o.mate = this.online ? this.mateId : null; o.ack = this.seen; o.ep = this.epoch; o.d = this.dyn; o.s = this.mateRev ? null : this.S; } else { o.q = this.q; o.rv = this.rv || ''; } this.t.send(o); }
  update(dt, geo) { if (this.host && this.S && this.playing) { const b = this.S.step; const mp = this.online ? this.mate : null, P = { [this.role]: this.me, [other(this.role)]: mp }; if (tick(this.S, this.dyn, Math.min(dt, .1), P, geo)) { this.acc = 1; this.mateRev = false; this.emit('state', this.S, null, null); } if (this.S.step !== b) this.mateRev = false; }
    this.acc += dt; if (this.acc > 1 / 15) { this.acc = 0; if (this.host && this.S && this.lastRev !== this.S.rev) { this.lastRev = this.S.rev; this.mateRev = false; } this.push(); } }
}
