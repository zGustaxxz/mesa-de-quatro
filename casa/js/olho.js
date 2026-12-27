/* A câmera é um corpo: pesa, respira, cansa, treme e chega perto quando a pessoa quer ver melhor.
   Nunca tira o olhar da mão de quem joga; as únicas exceções são ser alcançado e abrir os olhos.
   Tudo passa pelas opções: peso (atraso e inclinação), bob (passo e respiração), trem (tremor), fx (campo de visão do medo). */
import { damp, lim, ang, ss } from './util.js'; import { Snd } from './audio.js';
const n1 = (t, s) => (Math.sin(t * 1.0 + s) + Math.sin(t * 1.73 + s * 2.1) * .6 + Math.sin(t * 2.91 + s * .7) * .35) / 1.95; // ruído macio, sem sorteio por quadro
const mola = (s, k, a, dt) => { for (let q = Math.min(dt, .1); q > 0; q -= .012) { const h = Math.min(q, .012); s[1] += (-k * s[0] - a * s[1]) * h; s[0] += s[1] * h; } };
export class Olho {
  constructor(g) { this.g = g; this.y = null; this.p = 0; this.gp = [0, 0]; this.gy = [0, 0]; this.gr = [0, 0]; this.gh = [0, 0]; this.vy = 0; this.lt = 0; this.can = 0; this.rf = 0; this.f = 0; this.fk = 0; this.ap = 0; this.cn = null; this.olho = 0; this.ins = 0; }
  // salto de lugar: o olhar chega junto, sem varrer a sala
  zera() { this.y = null; this.vy = 0; for (const s of [this.gp, this.gy, this.gr, this.gh]) s[0] = s[1] = 0; }
  // pancada: velocidade em rad/s (queixo, lado, inclinação) e m/s (altura); a mola devolve
  golpe(p, y = 0, r = 0, h = 0) { const k = this.g.opt.trem * (this.g.opt.calmo ? .5 : 1); this.gp[1] += p * k; this.gy[1] += y * k; this.gr[1] += r * k; this.gh[1] += h * k; }
  // passo no chão: um toque de calcanhar
  passo(forca) { const k = this.g.opt.bob; this.gp[1] -= .11 * forca * k; this.gh[1] -= .05 * forca * k; this.gr[1] += (this.pe = -(this.pe || 1)) * .035 * forca * k; }
  aperta(v = 1) { this.ap = Math.max(this.ap, v); } // o quadro fecha devagar, como quem prende o ar
  cena(k) { this.cn = { k, t: 0, d: k === 'acorda' ? 3.6 : k === 'pega' ? .95 : 2.1, l: Math.random() < .5 ? -1 : 1 }; if (k !== 'pega') this.olho = 1; }
  quadro(c, dt, t, e) { const g = this.g, o = g.opt, p = g.ses.me, P = o.peso ?? .5, R = P > .02 ? 60 * Math.pow(.2, P) : 1e3, medo = e.medo, per = g.perigo || 0;
    if (this.y == null) { this.y = p.yaw; this.p = p.pitch; } const y0 = this.y, K = 1 - Math.exp(-dt * R); this.y = ang(this.y + ang(p.yaw - this.y) * K); this.p += (p.pitch - this.p) * K;
    const cy = Math.cos(this.y), sy = Math.sin(this.y); this.vy = damp(this.vy, lim(ang(this.y - y0) / Math.max(dt, 1e-3), -5, 5), 8, dt); this.lt = damp(this.lt, g.vel[0] * cy - g.vel[1] * sy, 6, dt);
    // passo
    this.fase = (this.fase || 0) + e.an * 4.1; const w = this.fase, bk = o.bob * lim(e.v / 1.9) * (e.corre ? 1.55 : e.ag ? .75 : 1), m = Math.min(1, bk);
    let dy = (Math.sin(w) * .024 + Math.sin(w * 2 + .6) * .005) * bk, dx = Math.cos(w * .5) * .017 * bk, rx = Math.sin(w + 1.2) * .0034 * bk, ry = Math.cos(w * .5) * .0042 * bk, rz = Math.sin(w * .5 + .4) * .0068 * bk;
    rz += (lim(this.vy * .010, -.03, .03) - lim(this.lt * .0075, -.02, .02)) * P * 1.6;
    // fôlego: correr cansa, medo acelera; o som e a imagem são o mesmo movimento
    this.can = lim(this.can + dt * (e.corre && e.v > 2.6 ? .17 : -.10)); const an = Math.max(this.can, medo * .8, per * .9), hz = .21 + .34 * an + .22 * this.can, amp = (.0022 + .0065 * medo + .011 * this.can + .004 * per) * o.bob; const r0 = this.rf; this.rf = (this.rf + dt * hz * (e.prende ? .12 : 1)) % 1; const res = this.rf < .42 ? ss(0, .42, this.rf) : 1 - ss(.42, .95, this.rf); rx += (res - .5) * amp; dy += (res - .5) * (.004 + amp * .8);
    if (an > .3 && !e.prende && !e.mudo) { const v = lim((an - .3) * 1.25) * .11; if (r0 > this.rf) Snd.folego(0, v * .7, .42 / hz); else if (r0 < .42 && this.rf >= .42) Snd.folego(1, v, .5 / hz); }
    // mão que segura o quadro: deriva lenta, maior com medo e menor quando se olha de perto
    const dv = (.0018 + .0062 * medo) * o.bob * (this.fk > .5 ? .45 : 1) * (1 - m * .5); rx += n1(t * .62, 1.3) * dv; ry += n1(t * .53, 4.1) * dv * 1.25; rz += n1(t * .41, 7.7) * dv * .8;
    // tremor: ruído rápido e contínuo, nada de sorteio a cada quadro
    const sh = (g.sh * g.sh * .024 + Math.max(0, per - .45) * .0032 + Math.max(0, medo - .75) * .002) * o.trem; if (sh > 1e-5) { rx += n1(t * 41, 2) * sh; ry += n1(t * 37, 5) * sh; rz += n1(t * 33, 9) * sh * 1.2; dy += n1(t * 45, 3) * sh * .6; dx += n1(t * 39, 6) * sh * .6; }
    mola(this.gp, 120, 13, dt); mola(this.gy, 110, 12, dt); mola(this.gr, 90, 9, dt); mola(this.gh, 130, 14, dt); rx += this.gp[0]; ry += this.gy[0]; rz += this.gr[0]; dy += this.gh[0];
    // abrir os olhos no chão; ser alcançado
    let baixo = 0, alvoO = 0; const q = this.cn; if (q) { q.t += dt; const u = lim(q.t / q.d), corpo = o.bob > .05 ? 1 : 0;
      if (q.k === 'pega') { const j = ss(0, .14, u), cai = ss(.5, 1, u) * corpo * (o.calmo ? 0 : 1); rx += (j * .06 + cai * .74); rz += q.l * (j * .05 + cai * .34); baixo = cai * .82; }
      else { const lev = q.k === 'acorda' ? 1 - ss(.30, .92, u) : 0; alvoO = u < .10 ? 1 : u < .24 ? .55 : u < .32 ? 1 : u < .46 ? .32 : u < .5 ? .7 : 0; if (q.k === 'abre') alvoO = u < .22 ? 1 : u < .42 ? .5 : u < .5 ? .85 : 0; baixo = lev * 1.22 * corpo; rz += q.l * lev * .5 * corpo; rx += lev * .16 * corpo; }
      if (u >= 1 && q.k !== 'pega') this.cn = null; } this.olho = q || this.olho > .004 ? damp(this.olho, alvoO, 13, dt) : 0; this.deitado = baixo;
    // campo de visão: olhar de perto, fechar com o medo, abrir correndo
    this.fk = damp(this.fk, e.foco ? 1 : 0, e.foco ? 5 : 9, dt); this.ap = Math.max(0, this.ap - dt * .28); const F = g.gfx.fovv, tenso = (medo * 4.5 + per * 5 + ss(0, 1, this.ap) * 7) * o.fx; let alvo = (F - tenso + (e.corre && e.v > 2.6 ? 4.5 * P : 0) - (g.esc ? 5 : 0)) * (1 - .5 * this.fk); if (g.zoom > t) alvo = Math.min(alvo, 30); this.f = this.f ? damp(this.f, alvo, this.fk > .02 && this.fk < .98 ? 16 : g.zoom > t ? 6 : 2.2, dt) : alvo; if (Math.abs(c.fov - this.f) > .015) { c.fov = this.f; c.updateProjectionMatrix(); }
    c.position.set(p.x + dx * cy, Math.max(e.chao + .24, e.chao + e.alt - baixo) + dy, p.z - dx * sy); c.rotation.set(this.p + rx, this.y + ry, rz); }
}
