// Contas pequenas usadas em todo lugar. Sem dependência de tela, para o robô de teste também usar.
export const rng = s => { s = (s >>> 0) || 1; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const sorteia = (r, a) => a[r() * a.length | 0];
export const embaralha = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
export const ss = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const outro = r => r === 'A' ? 'B' : 'A';
export const ang = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const PI = Math.PI, H2 = PI / 2, TAU = PI * 2;
