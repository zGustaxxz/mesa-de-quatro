// As regras do jogo, sem tela: sorteio da rodada, votação e pontos.
const MIN = 3, MAX = 12;
const sorteia = n => { const a = new Uint32Array(1), lim = 2 ** 32 - 2 ** 32 % n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
const embaralha = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = sorteia(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// os inocentes são sempre maioria
const maxImp = n => Math.max(1, Math.min(3, Math.floor((n - 1) / 2)));
const MINHAS = "Palavras da turma";
const listaMinhas = t => [...new Map(String(t || "").split(/[\n,;]+/).map(x => x.trim().slice(0, 30)).filter(Boolean).map(x => [x.toLowerCase(), x])).values()];
const novoEstado = () => ({ v: 1, prox: 9, j: Array.from({ length: 8 }, (_, i) => ({ id: i + 1, n: "", pts: 0 })), imp: 1, cats: Object.keys(PALAVRAS), ve: "categoria", conhece: true, tempo: 0, usadas: [], minhas: "", f: "inicio", r: null });
const nome = (s, id) => { const i = s.j.findIndex(p => p.id === id); return i < 0 ? "?" : s.j[i].n.trim() || `Jogador\u00a0${i + 1}`; };
const baralho = s => s.cats.flatMap(c => c === MINHAS ? listaMinhas(s.minhas).map(w => [w, "Coisa da turma", c]) : (PALAVRAS[c] || []).map(([w, d]) => [w, d, c]));

// devolve o motivo de não dar para começar, ou nada
function problema(s) {
  if (s.j.length < MIN) return `Precisa de pelo menos ${MIN} pessoas.`;
  const v = s.j.map(p => nome(s, p.id).toLowerCase().replace(/\s+/g, " ")), rep = v.findIndex((n, i) => v.indexOf(n) !== i);
  if (rep >= 0) return `Há dois nomes iguais: ${nome(s, s.j[rep].id)}. Mude um deles.`;
  if (!baralho(s).length) return "Escolha pelo menos uma categoria.";
}
function novaRodada(s) {
  let b = baralho(s), livres = b.filter(x => !s.usadas.includes(x[0]));
  if (!livres.length) { const todas = new Set(b.map(x => x[0])); s.usadas = s.usadas.filter(w => !todas.has(w)); livres = b.length > 1 && s.r ? b.filter(x => x[0] !== s.r.w) : b; }
  const [w, d, c] = livres[sorteia(livres.length)], ids = s.j.map(p => p.id), k = Math.min(s.imp, maxImp(ids.length));
  s.usadas.push(w);
  s.r = { w, d, c, ve: s.ve, conhece: s.conhece, imps: embaralha(ids).slice(0, k), i: 0, viu: false, comeca: ids[sorteia(ids.length)], volta: 1, acus: [], pego: [], certo: null, antes: null, ganho: {}, resta: s.tempo * 60000, ate: 0 };
  s.f = "passa";
}
// o que a pessoa lê quando segura a carta; as duas versões têm o mesmo formato, para não dar pista a quem está do lado
function carta(s, id) {
  const r = s.r, imp = r.imps.includes(id);
  if (!imp) return { cima: "A palavra é", meio: r.w, baixo: `Categoria: ${r.c}` };
  const par = r.conhece ? r.imps.filter(x => x !== id).map(x => nome(s, x)) : [];
  return { cima: "Você é o", meio: "Impostor", baixo: (r.ve === "categoria" ? `Categoria: ${r.c}` : r.ve === "dica" ? `Dica: ${r.d}` : "Você não sabe de nada") + (par.length ? `. Junto com ${par.join(" e ")}` : "") };
}
function vota(s) { const r = s.r; r.antes = s.j.map(p => [p.id, p.pts]); r.pego = r.imps.filter(x => r.acus.includes(x)); r.certo = null; if (r.pego.length) s.f = "veredito"; else pontua(s, null); }
// escapou: 3 para o impostor. Pego, mas disse a palavra: 2 para ele. Pego e errou: 1 para cada inocente
function pontua(s, certo) {
  const r = s.r; r.certo = certo; r.ganho = {};
  for (const p of s.j) { const imp = r.imps.includes(p.id), g = imp ? (r.pego.includes(p.id) ? (certo ? 2 : 0) : 3) : (r.pego.length && !certo ? r.pego.length : 0); if (g) { r.ganho[p.id] = g; p.pts += g; } }
  s.f = "placar";
}
function desfaz(s) { const m = new Map(s.r.antes); for (const p of s.j) if (m.has(p.id)) p.pts = m.get(p.id); s.r.ganho = {}; s.f = "voto"; }
if (typeof module !== "undefined") module.exports = { novoEstado, novaRodada, carta, vota, pontua, desfaz, problema, maxImp, listaMinhas, MINHAS, nome };
