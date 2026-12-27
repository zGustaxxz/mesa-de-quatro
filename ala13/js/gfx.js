// Imagem: lanterna com sombra, visão noturna, câmera de segurança e acabamento.
import * as THREE from '../../protocolo09/vendor/three.module.min.js';
import { EffectComposer } from '../../protocolo09/vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../../protocolo09/vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../protocolo09/vendor/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../../protocolo09/vendor/jsm/postprocessing/ShaderPass.js';
import { AREAS } from './world.js';
import { T } from './kit.js';
export const QUAL = { alta: { dpr: 1.5, lights: 6, bloom: true, msaa: 4, shadow: 1024, mate: 512, an: 6 }, media: { dpr: 1.2, lights: 5, bloom: true, msaa: 0, shadow: 1024, mate: 0, an: 4 }, baixa: { dpr: 1.15, lights: 4, bloom: false, msaa: 0, shadow: 512, mate: 0, an: 2 }, minima: { dpr: .5, lights: 3, bloom: false, msaa: 0, shadow: 0, mate: 0, an: 1 } };
const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
export class Gfx {
  constructor(canvas, q) {
    const Q = this.Q = QUAL[q] || QUAL.alta, r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = Q.shadow > 0; r.shadowMap.type = THREE.PCFShadowMap;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x010102); s.fog = new THREE.FogExp2(0x030405, .045); this.hemi = new THREE.HemisphereLight(0x7f93a8, 0x3a3128, .3); s.add(this.hemi); this.cam = new THREE.PerspectiveCamera(70, 1, .05, 90); this.cam.rotation.order = 'YXZ'; s.add(this.cam);
    this.pool = Array.from({ length: Q.lights }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.7); s.add(l); return { l, e: null, k: 0 }; });
    const spot = (sh, ang, cor) => { const l = new THREE.SpotLight(cor, 0, 26, ang, .55, 1.25); l.map = T.foco; if (sh) { l.castShadow = true; l.shadow.mapSize.set(sh, sh); l.shadow.bias = -.002; l.shadow.normalBias = .045; l.shadow.radius = 3; l.shadow.camera.near = .12; } s.add(l, l.target); return l; };
    this.luz = spot(Q.shadow, .56, 0xffe9c6); this.luz2 = spot(Q.mate, .56, 0xffe9c6); this.halo = new THREE.PointLight(0xffe2b8, 0, 7, 1.5); s.add(this.halo); this.susto = new THREE.PointLight(0xffffff, 0, 5, 1.4); s.add(this.susto);
    const N = 260, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) p[i] = (Math.random() - .5) * 7; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.po = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffeccc, size: .011, map: T.soft, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); this.po.frustumCulled = false; s.add(this.po);
    this.scale = 1; this.ft = 16; this.fx = { nv: 0, cam: 0, red: 0, dark: 0, ab: 0, est: 0, olho: 0 }; this.bri = 1; this.ov = null;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.msaa }), c = this.comp = new EffectComposer(r, rt); c.addPass(new RenderPass(s, this.cam)); if (Q.bloom) { this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .24, .6, 1.0); c.addPass(this.bloom); }
    const U = { tDiffuse: { value: null }, t: { value: 0 }, bri: { value: 1 }, asp: { value: 1 } }; for (const k in this.fx) U[k] = { value: 0 };
    this.grade = new ShaderPass({ uniforms: U, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `precision highp float; varying vec2 u; uniform sampler2D tDiffuse; uniform float t,bri,asp,nv,cam,red,dark,ab,est,olho;
      float h(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 d=u-.5; float r2=dot(d,d); vec2 q=u; float dg=max(cam,est);
        q=mix(q,.5+d*(1.+r2*.22),cam); float li=floor(u.y*240.); q.x+=dg*(h(vec2(li,floor(t*24.)))-.5)*.006*(1.+est*14.); q.x+=est*.05*step(.93,h(vec2(floor(u.y*18.),floor(t*18.))))*(h(vec2(floor(t*20.),3.))-.5); q.y+=est*.02*sin(t*40.);
        float a=(.0016+ab*.02+cam*.002)*(.3+r2*3.); vec3 c; c.r=texture2D(tDiffuse,q+d*a).r; c.g=texture2D(tDiffuse,q).g; c.b=texture2D(tDiffuse,q-d*a).b;
        c*=bri; float l=dot(c,vec3(.3,.59,.11)); float g=h(u*vec2(917.,613.)+fract(t*7.3));
        vec3 n=aces(vec3(.10,1.0,.30)*pow(l*7.+.012,.72)*.62); n+=(g-.5)*.10*(1.-n.g*.5); n*=.86+.14*sin(u.y*900.); n*=1.-smoothstep(.10,.30,dot(d*vec2(asp>1.?asp*.62:1.,asp>1.?1.:.62/asp),d*vec2(asp>1.?asp*.62:1.,asp>1.?1.:.62/asp)));
        vec3 k=aces(vec3(.86,1.,.9)*pow(l*5.+.006,.8)*.75); k+=(g-.5)*.10; k*=.84+.16*sin(u.y*760.+t*3.); k+=.05*smoothstep(.06,.0,abs(fract(u.y-t*.12)-.5)); k*=1.-r2*1.5;
        vec3 z=aces(c*1.25); float lz=dot(z,vec3(.3,.59,.11)); z=mix(vec3(lz),z,.80-dark*.5); z=mix(z*vec3(.88,.98,1.08),z*vec3(1.05,1.,.92),smoothstep(.04,.5,lz)); z*=1.-r2*(1.35+dark*1.8); z+=(g-.5)*(.020+dark*.03)*(1.-lz*.7);
        vec3 o=mix(mix(z,n,nv),k,cam); o=mix(o,vec3(g*.8),est*.55); o=mix(o,vec3(lz*1.4+.03,lz*.05,lz*.04),red); float ol=smoothstep(olho*.62-.02,olho*.62+.06,.5-abs(d.y)+.02*cos(d.x*5.)); o*=mix(1.,ol,step(.001,olho));
        gl_FragColor=vec4(pow(max(o,0.),vec3(1./2.05)),1.); }` }); c.addPass(this.grade); this.resize(); let tg; addEventListener('resize', () => { this.resize(); clearTimeout(tg); tg = setTimeout(() => this.resize(), 350); });
  }
  resize() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, this.Q.dpr) * this.scale; this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.fov = w < h ? 80 : 68; this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); this.comp.setPixelRatio(d); this.comp.setSize(w, h); this.grade.uniforms.asp.value = w / h; }
  setWorld(W) { if (this.W) for (const a of Object.values(this.W.areas)) { this.scene.remove(a.group); a.group.traverse(o => o.geometry?.dispose()); } this.W = W; for (const p of this.pool) { p.e = null; p.k = 0; } }
  lights(dt, area, t, apagao = 0) { const W = this.W, C = this.cam.position, vis = (AREAS.find(a => a[0] === area) || AREAS[0])[5]; for (const k in W.areas) W.areas[k].group.visible = vis.includes(k);
    for (const l of W.lights) { let f = 1; const s = l.p.x * 7.1 + l.p.z * 3.3; if (l.fl === 1) f = .93 + .07 * Math.sin(t * 13 + s) * Math.sin(t * 5.3 + s); else if (l.fl === 2) f = .55 + .45 * Math.sin(t * 2.6 + s); else if (l.fl === 3) { const q = Math.sin(t * .83 + s) + Math.sin(t * 1.9 + s * 2); f = q > .55 ? (Math.sin(t * 47 + s) * Math.sin(t * 31) > .1 ? 1 : .08) : q > -1.1 ? 1 : .04; } if (l.pisca > 0) { l.pisca -= dt; f *= Math.sin(t * 60 + s) > .2 ? 1.2 : .05; } l.f = f * l.on * (l.raio ? 1 : 1 - apagao); if (l.tubo) l.tubo.color.copy(l.c0).multiplyScalar(.02 + l.f * 1.5); }
    const sc = l => { const d = l.p.distanceTo(C); return (l.area === area ? 1 : .6) * l.i * l.on / (4 + d * d * .4); }, best = W.lights.filter(l => l.on > 0 && l.i > 0 && vis.includes(l.area)).sort((a, b) => sc(b) - sc(a)).slice(0, this.pool.length), set = new Set(best);
    for (const p of this.pool) if (p.e && !set.has(p.e)) { p.k -= dt * 4; if (p.k <= 0) { p.k = 0; p.e = null; } } const held = new Set(this.pool.map(p => p.e)); for (const b of best) if (!held.has(b)) { const f = this.pool.find(p => !p.e); if (f) { f.e = b; held.add(b); } }
    for (const p of this.pool) { const e = p.e; if (!e) { p.l.intensity = 0; continue; } if (set.has(e)) p.k = Math.min(1, p.k + dt * 4); p.l.position.copy(e.p); p.l.color.copy(e.c); p.l.distance = e.d * 1.2; p.l.intensity = e.i * e.f * p.k * 1.15; } }
  poeira(t) { const c = this.cam.position, p = this.po.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); y -= .0008; x += Math.sin(t * .3 + i) * .0006; const w = (v, o) => { let d = v - o; if (d > 3.5) d -= 7; if (d < -3.5) d += 7; return o + d; }; p.setXYZ(i, w(x, c.x), w(y, c.y), w(z, c.z)); } p.needsUpdate = true; }
  render(dt, t) { this.ft += (dt * 1000 - this.ft) * .04; this.n = (this.n || 0) + 1; if (this.adapt !== false && this.n > 150) { if (this.ft > 27 && this.scale > .55) { this.scale -= .12; this.n = 60; this.resize(); } else if (this.ft > 30 && this.scale <= .56 && !this.cheap) { this.cheap = true; if (this.bloom) this.bloom.enabled = false; this.luz2.castShadow = false; this.n = 0; } else if (this.ft < 13 && this.scale < 1) { this.scale = Math.min(1, this.scale + .1); this.n = 0; this.resize(); } } const U = this.grade.uniforms; U.t.value = t % 97; U.bri.value = this.bri * (this.aj || 1); for (const k in this.fx) U[k].value = this.fx[k]; if (this.Q !== QUAL.minima) this.poeira(t); this.comp.render(dt); }
}
export { damp };
