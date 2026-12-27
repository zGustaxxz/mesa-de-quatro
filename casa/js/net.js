/* Rede. Um único protocolo: cada lado publica um objeto com seu estado ABSOLUTO, e o que chegar por último vale.
   Nada depende de entrega garantida: ações ficam na fila até o anfitrião confirmar.
   O transporte é o ../rede.js do Mesa Cheia: canal direto entre os aparelhos e, se ele não abrir, os servidores MQTT, tudo cifrado. */
import { outro as other } from './util.js'; import { Rastro } from './rastro.js';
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
export class BcT { async open(code, _h, cb) { this.id = rid(); this.c = new BroadcastChannel('cqr-' + code); this.c.onmessage = e => { const m = e.data; if (globalThis.P09_LOSS && Math.random() < globalThis.P09_LOSS) return; const go = () => m.bye ? cb.left(m.id) : cb.msg(m.id, m.o); globalThis.P09_LAG ? setTimeout(go, globalThis.P09_LAG * (.5 + Math.random())) : go(); }; cb.link(true); addEventListener('pagehide', () => this.close()); } send(o) { this.full = { ...this.full, ...o }; this.c?.postMessage({ id: this.id, o: this.full }); } close() { this.c?.postMessage({ id: this.id, bye: 1 }); this.c?.close(); this.c = null; } }
const pickTransport = force => force === 'bc' ? new BcT() : new RedeT();

const num = (v, d = 0) => Number.isFinite(v) ? v : d;
export const FL = { luz: 1, agacha: 2, voz: 4, esc: 8, mao: 16, corre: 32, atras: 64 };
export class Sessao {
  constructor({ role, host, code, state = null, regras }) { Object.assign(this, { role, host, code, S: state, R: regras }); this.dyn = {}; this.id = rid(); this.mateId = null; this.mate = null; this.mateAt = 0; this.q = []; this.seq = 0; this.seen = 0; this.chat = []; this.cn = 0; this.mcn = 0; this.png = null; this.sinal = []; this.sn = 0; this.msn = 0; this.me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fl: 0, ru: 0, cap: -1 }; this.on = {}; this.acc = 0; this.linked = false; this.epoch = rid(); this.rm = new Rastro([3]); this.ro = new Rastro([2]); this.fora = 0; this.solo = false; this.sac = this.cac = 0; }
  emit(k, ...a) { this.on[k]?.(...a); }
  async open(force) { this.t = pickTransport(force); await this.t.open(this.code, this.host, { msg: (p, o) => { try { this.recv(p, o); } catch (e) { console.warn('mensagem ignorada', e); } }, left: p => { if (p === this.matePeer) { this.mate = null; this.emit('mate', false); } }, link: ok => { this.linked = ok; this.emit('link', ok); }, fail: e => this.emit('fail', e) }); this.push(); }
  close() { this.t?.close(); this.t = null; }
  get online() { return !!(this.mate && performance.now() - this.mateAt < 6000); }
  // silêncio do outro lado, em segundos; e se dá para o tempo correr: a casa não anda contra quem caiu, saiu da tela ou ainda está carregando
  get mudo() { return this.mate ? (performance.now() - this.mateAt) / 1000 : 99; }
  get juntos() { return this.solo || !!(this.online && !this.fora && !this.mate.fora && (!this.S || this.mate.cap === this.S.cap)); }
  ausente(on) { this.fora = on ? 1 : 0; this.push(); }
  // ação: o anfitrião decide; o convidado enfileira até ter confirmação
  act(...a) { if (this.host) this.commit(this.role, a); else { this.q.push([++this.seq, a]); if (this.q.length > 60) this.q.shift(); this.acc = 1; } }
  commit(role, a) { if (!this.S || !this.R.aplica(this.S, role, a, this)) return false; this.suja(role, a); return true; }
  suja(role = null, a = null) { this.S.rev++; this.acc = 1; this.mateRev = false; this.emit('state', this.S, role, a); }
  say(text, kind = '') { text = String(text).slice(0, 140); this.chat.push([++this.cn, text, kind]); if (this.chat.length > 8) this.chat.shift(); this.acc = 1; this.emit('chat', this.role, text, kind); }
  ping(x, y, z) { this.png = [(this.png?.[0] || 0) + 1, +x.toFixed(2), +y.toFixed(2), +z.toFixed(2)]; this.acc = 1; this.emit('ping', this.role, x, y, z); }
  signal(d) { this.sinal.push([++this.sn, d]); if (this.sinal.length > 8) this.sinal.shift(); this.acc = 1; } // conversa de voz: negociação do canal
  recv(peer, o) {
    if (this.host) { if (o.h) return; if (this.mateId && o.id !== this.mateId && this.online) return; if (o.id !== this.mateId) { this.mateId = o.id; this.seen = 0; this.mcn = 0; this.mpn = 0; this.msn = 0; this.rm.zera(); } }
    else { if (!o.h || (o.mate && o.mate !== this.id)) { if (o.h && o.mate) this.emit('full'); return; } if (o.id !== this.mateId) { this.mateId = o.id; this.mcn = 0; this.mpn = 0; this.msn = 0; this.rm.zera(); this.ro.zera(); } if (o.r && o.r === this.role && o.mate === this.id) { this.role = other(o.r); this.emit('role', this.role); } }
    const was = this.online; this.matePeer = peer; this.mateAt = performance.now(); const p = Array.isArray(o.p) ? o.p : []; this.mate = { x: num(p[0]), y: num(p[1]), z: num(p[2]), yaw: num(p[3]), pitch: num(p[4]), fl: num(p[5]) | 0, ru: Math.max(0, Math.min(1, num(p[6]))), cap: num(p[7], -1), fora: !!o.f, ready: !!o.go, name: String(o.n || '').slice(0, 18) }; if (!was) this.emit('mate', true);
    { const ag = this.mateAt / 1000, ts = o.ts > 0 ? o.ts / 1000 : ag, m = this.mate; this.rm.poe(ts, [m.x, m.y, m.z, m.yaw, m.pitch], ag); if (!this.host) { const d = o.d?.o; if (Array.isArray(d)) this.ro.poe(ts, [num(d[0]), num(d[1]), num(d[2]), num(d[6])], ag); else this.ro.zera(); } }
    if (o.ka) { if (o.ka[2] === this.id) { this.cac = num(o.ka[0]); this.sac = num(o.ka[1]); if (this.chat.length) this.chat = this.chat.filter(c => c[0] > this.cac); if (this.sinal.length) this.sinal = this.sinal.filter(c => c[0] > this.sac); } }
    if (this.host) { if (Array.isArray(o.q)) for (const e of o.q) if (Array.isArray(e) && e[0] > this.seen && Array.isArray(e[1])) { this.seen = e[0]; this.commit(other(this.role), e[1]); } this.mateRev = !!this.S && o.rv === this.epoch + this.S.rev; }
    else { if (o.ack >= 0) this.q = this.q.filter(e => e[0] > o.ack); if (o.d) this.dyn = o.d; if (o.s && typeof o.s === 'object' && o.ep && o.ep + o.s.rev !== this.rv) { this.rv = o.ep + o.s.rev; const first = !this.S; this.S = o.s; this.emit('state', this.S, null, null, first); } }
    if (Array.isArray(o.c)) for (const c of o.c) if (c[0] > this.mcn) { this.mcn = c[0]; this.emit('chat', other(this.role), String(c[1]).slice(0, 140), String(c[2] || '')); }
    if (Array.isArray(o.g) && o.g[0] > (this.mpn || 0)) { this.mpn = o.g[0]; this.emit('ping', other(this.role), num(o.g[1]), num(o.g[2]), num(o.g[3])); }
    if (Array.isArray(o.sg)) for (const c of o.sg) if (c[0] > this.msn) { this.msn = c[0]; this.emit('sinal', c[1]); }
  }
  push() { if (!this.t) return; const m = this.me, r = v => Math.round(v * 100) / 100, o = { v: 1, h: this.host ? 1 : 0, id: this.id, r: this.role, n: this.name || '', go: this.ready ? 1 : 0, ts: Math.round(performance.now()), ka: [this.mcn, this.msn, this.mateId], p: [r(m.x), r(m.y), r(m.z), r(m.yaw), r(m.pitch), m.fl | 0, r(m.ru), m.cap], c: this.chat, g: this.png }; o.f = this.fora; if (this.sinal.length) o.sg = this.sinal; if (this.host) { o.mate = this.online ? this.mateId : null; o.ack = this.seen; o.ep = this.epoch; o.d = this.dyn; o.s = this.mateRev ? null : this.S; } else { o.q = this.q; o.rv = this.rv || ''; } this.t.send(o); }
  update(dt) { if (this.host && this.S && this.playing && this.juntos) this.R.passo(this.S, Math.min(dt, .1), this); this.acc += dt; if (this.acc > 1 / 18) { this.acc = 0; this.push(); } }
}
