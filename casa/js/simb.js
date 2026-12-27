// Símbolos da porta do porão, desenhados à mão em qualquer tela.
export const SIMB = ['casa', 'sino', 'onda', 'barco', 'olho', 'chave', 'peixe', 'lua'];
export function simb(x, k, cx, cy, s, cor = '#e8e0cc', e = .11) { x.save(); x.translate(cx, cy); x.scale(s / 2, s / 2); x.strokeStyle = x.fillStyle = cor; x.lineWidth = e; x.lineCap = x.lineJoin = 'round'; const L = (...p) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }, A = (a, b, r, i = 0, f = 6.3) => { x.beginPath(); x.arc(a, b, r, i, f); x.stroke(); };
  switch (typeof k === 'number' ? SIMB[k] : k) {
    case 'casa': L([-.7, .7], [-.7, -.1], [0, -.75], [.7, -.1], [.7, .7], [-.7, .7]); L([-.15, .7], [-.15, .2], [.2, .2], [.2, .7]); break;
    case 'sino': x.beginPath(); x.moveTo(-.65, .45); x.quadraticCurveTo(-.4, .2, -.4, -.2); x.arc(0, -.2, .4, Math.PI, 0); x.quadraticCurveTo(.4, .2, .65, .45); x.closePath(); x.stroke(); A(0, .65, .13); break;
    case 'onda': for (const y of [-.45, 0, .45]) { x.beginPath(); x.moveTo(-.8, y); for (let i = 1; i <= 16; i++) x.lineTo(-.8 + i * .1, y + Math.sin(i * .1 * 7.8) * .16); x.stroke(); } break;
    case 'barco': L([-.8, .25], [-.5, .65], [.5, .65], [.8, .25], [-.8, .25]); L([0, .25], [0, -.75], [.55, .05], [0, .05]); break;
    case 'olho': x.beginPath(); x.moveTo(-.85, 0); x.quadraticCurveTo(0, -.85, .85, 0); x.quadraticCurveTo(0, .85, -.85, 0); x.stroke(); A(0, 0, .25); break;
    case 'chave': A(-.45, 0, .3); L([-.15, 0], [.8, 0]); L([.8, 0], [.8, .32]); L([.52, 0], [.52, .25]); break;
    case 'peixe': x.beginPath(); x.moveTo(.45, 0); x.quadraticCurveTo(-.1, -.65, -.8, 0); x.quadraticCurveTo(-.1, .65, .45, 0); x.stroke(); L([.45, 0], [.85, -.38], [.85, .38], [.45, 0]); A(-.45, -.06, .05); break;
    case 'lua': x.beginPath(); x.arc(0, 0, .72, .7, 5.6); x.quadraticCurveTo(-.15, 0, .55, .46); x.stroke(); break; }
  x.restore(); }
export function simbCanvas(k, px = 64, cor) { const c = document.createElement('canvas'); c.width = c.height = px; simb(c.getContext('2d'), k, px / 2, px / 2, px * .8, cor); return c; }
