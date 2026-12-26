// Pessoas do jogo: viajantes encapuzados, ecos translúcidos e a coisa sem rosto.
import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { robe, arm, hoodFace, G, M } from './kit.js';
const flat = g => { if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position','normal','uv'].includes(k)) g.deleteAttribute(k); return g; };
export const ROLE_COLOR = { A: 0xffa040, B: 0x5aa8ff };

export function lantern(role) {
  const g = new THREE.Group(), c = ROLE_COLOR[role], fr = mergeGeometries([flat(G.lathe([[.0, 0], [.085, 0], [.09, .02], [.06, .035], [.055, .05]], 8)), flat(G.lathe([[.06, .22], [.09, .235], [.07, .27], [.03, .31], [.02, .34], [0, .345]], 8)), ...[0, 1, 2, 3].map(k => flat(G.cyl(.006, .006, .19, 5).translate(Math.cos(k * Math.PI / 2 + .78) * .066, .04, Math.sin(k * Math.PI / 2 + .78) * .066))), flat(G.tor(.045, .006).translate(0, .385, 0))]);
  const mt = M.brass.clone(); mt.color.multiplyScalar(.3); g.add(new THREE.Mesh(fr, mt)); const core = new THREE.Mesh(new THREE.SphereGeometry(.028, 10, 8).scale(1, 1.5, 1).translate(0, .12, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.7) })); g.add(core);
  const gl = new THREE.Mesh(new THREE.CylinderGeometry(.056, .056, .18, 8, 1, true).translate(0, .13, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); g.add(gl); g.userData = { core, gl }; return g;
}
export function avatar(role) {
  const g = new THREE.Group(), cloth = M[role === 'A' ? 'velvet' : 'velvetBlue'].clone(); cloth.color.set(role === 'A' ? 0x6d3316 : 0x20406a); cloth.side = THREE.DoubleSide;
  const body = new THREE.Mesh(mergeGeometries([robe({ h: 1.74 }), arm(-1, .3), flat(G.tor(.2, .016).rotateX(Math.PI / 2).scale(1.15, 1, .85).translate(0, .98, 0))]), cloth); const face = new THREE.Mesh(hoodFace(1.74), M.black); const armR = new THREE.Group(); const a = new THREE.Mesh(arm(1, .9, 1.74).translate(-.25, -1.35, 0), cloth); armR.position.set(.25, 1.35, 0); armR.add(a); const l = lantern(role); l.position.set(-.06, -.62, -.4); armR.add(l);
  const eyes = new THREE.Mesh(mergeGeometries([-1, 1].map(s => flat(new THREE.SphereGeometry(.012, 8, 6).translate(s * .045, 1.585, -.118)))), new THREE.MeshBasicMaterial({ color: new THREE.Color(ROLE_COLOR[role]).multiplyScalar(1.6) }));
  g.add(body, face, armR, eyes); body.castShadow = true; g.traverse(o => o.layers.set(1)); g.userData = { armR, lantern: l, body }; return g;
}
const GV = `varying vec3 n; varying vec3 v; varying vec3 w; varying float y; uniform float t; void main(){ vec3 p=position; y=p.y; p.x+=sin(p.y*4.+t*1.3)*.012*(1.6-p.y); p.z+=cos(p.y*3.+t)*.012*(1.6-p.y); vec4 q=modelViewMatrix*vec4(p,1.); v=normalize(-q.xyz); n=normalize(normalMatrix*normal); w=p; gl_Position=projectionMatrix*q; }`;
const NOISE = `float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);} float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export function ghostMat(color, op = 1) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(color) }, a: { value: op } }, vertexShader: GV, fragmentShader: `varying vec3 n; varying vec3 v; varying vec3 w; varying float y; uniform float t; uniform vec3 c; uniform float a; ${NOISE} void main(){ float f=pow(1.-abs(dot(normalize(n),v)),1.6); float k=ns(w*7.+vec3(0,-t*.6,t*.2)); float d=smoothstep(1.-a,1.35-a,k*.6+y*.25+.28); float al=(f*.85+.13)*(.55+.6*k)*d*smoothstep(0.,.5,y); gl_FragColor=vec4(c*al*a*1.25,1.); }` }); }
const HAIR = (y, s = 1) => flat(new THREE.SphereGeometry(.125 * s, 16, 12, 0, 6.29, 0, 1.9).translate(0, y, .015));
const FIG = {
  i: () => mergeGeometries([robe({ h: 1.66, base: .56, waist: .125, chest: .175, folds: 15, hood: false }), arm(-1, .15, 1.62), arm(1, .15, 1.62), flat(new THREE.SphereGeometry(.098, 16, 12).scale(.9, 1.2, 1).translate(0, 1.53, 0)), HAIR(1.55), flat(new THREE.SphereGeometry(.13, 12, 10).scale(.95, 2.1, .6).translate(0, 1.33, .1)), flat(new THREE.SphereGeometry(.035, 8, 6).translate(.1, 1.62, .03))]),
  t: () => man(1.78, .22), a: () => man(1.82, .26),
  q: () => mergeGeometries([robe({ h: 1.58, base: .46, waist: .2, chest: .23, folds: 9, hood: false }), arm(-1, .6, 1.56), arm(1, .6, 1.56), flat(new THREE.SphereGeometry(.1, 16, 12).scale(.95, 1.15, 1).translate(0, 1.45, 0)), HAIR(1.47), flat(new THREE.SphereGeometry(.06, 10, 8).translate(0, 1.6, .05))]),
};
function man(h, ch) { return mergeGeometries([...[-1, 1].map(s => flat(G.cyl(.065, .09, h * .5, 10).translate(s * .1, 0, 0))), robe({ h, base: .27, waist: .2, chest: ch, folds: 7, hood: false }).translate(0, 0, 0).applyMatrix4(new THREE.Matrix4().makeScale(1, .64, 1)).translate(0, h * .312, 0), arm(-1, .1, h), arm(1, .1, h), flat(new THREE.SphereGeometry(.1, 16, 12).scale(.92, 1.22, 1).translate(0, h * .92, 0)), HAIR(h * .935)]); }
const cache = {};
export const GCOL = { i: 0xffe9d0, t: 0xffb866, a: 0x9fb6d8, q: 0xc9b8ff, h: 0xffffff };
export function ghost(who) { const g = cache[who] ||= FIG[who](); const m = new THREE.Mesh(g, ghostMat(GCOL[who], 0)); m.renderOrder = 7; m.visible = false; m.frustumCulled = false; return m; }
export function shadeFigure() {
  const g = new THREE.Group(), geo = mergeGeometries([robe({ h: 2.5, base: .62, waist: .2, chest: .3, folds: 9, tear: .5 }), arm(-1, 1.2, 2.5), arm(1, 1.2, 2.5), hoodFace(2.5)]);
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 1 }, hit: { value: 0 } }, vertexShader: GV, fragmentShader: `varying vec3 n; varying vec3 v; varying vec3 w; varying float y; uniform float t; uniform float a; uniform float hit; ${NOISE} void main(){ float f=pow(1.-abs(dot(normalize(n),v)),2.2); float k=ns(w*5.+vec3(0,-t*1.4,0))*.6+ns(w*13.+vec3(0,-t*2.2,3.))*.4; float al=smoothstep(.12,.62,k+y*.33)*(1.-hit*smoothstep(.2,.9,k)); vec3 c=mix(vec3(.004,.003,.008),vec3(.36,.12,.42),f*.75)+hit*vec3(1.4,1.1,.9)*smoothstep(.45,.6,k)*.6; gl_FragColor=vec4(c,al*a); }` });
  const me = new THREE.Mesh(geo, m); me.frustumCulled = false; me.renderOrder = 7; g.add(me); g.userData = { m }; g.visible = false; return g;
}
