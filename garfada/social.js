// Curtidas, atividade, etiquetas e a retrospectiva do ano.
const BOM = [['encontro', 'Encontro'], ['familia', 'Família'], ['amigos', 'Galera'], ['comemorar', 'Comemorar'], ['trabalho', 'Trabalho'], ['sozinho', 'Ir só'], ['rapido', 'Rapidinho'], ['barato', 'Gastar pouco']];
const bomDe = vs => BOM.filter(([k]) => vs.some(v => v.bom?.includes(k)));
const fichas = b => b.length ? `<p class="bom">Bom para ${h(junta(b.map(([, n]) => n.toLowerCase())))}</p>` : '';
const escolheBom = v => `<div class="campo">Bom para<div class="etiquetas" role="group" aria-label="Bom para">${BOM.map(([k, n]) => `<button type="button" data-bom="${k}" aria-pressed="${!!v.bom?.includes(k)}">${n}</button>`).join('')}</div></div>`;
const junta = ns => ns.length < 2 ? ns.join('') : `${ns.slice(0, -1).join(', ')} e ${ns.at(-1)}`;
const faz = t => { const m = Math.max(0, (Date.now() - t) / 6e4); return m < 1 ? 'agora' : m < 60 ? `há ${m | 0} min` : m < 1440 ? `há ${m / 60 | 0} h` : m < 43200 ? `há ${plural(m / 1440 | 0, '1 dia', `${m / 1440 | 0} dias`)}` : dataLonga(diaLocal(new Date(t))); };

/* ---------- curtidas: cada um guarda as suas em lugares/perfil, que os amigos leem ---------- */
const primeiro = u => pessoa(u).nome.split(' ')[0];
const quemCurtiu = id => [...(Nuvem.extra.curtidas?.[id] ? ['você'] : []), ...Nuvem.amigos().filter(u => Nuvem.extraDe(u).curtidas?.[id]).map(primeiro)];
const curtidores = id => { const q = quemCurtiu(id); return q.length ? `Curtido por ${h(junta(q.length > 3 ? [...q.slice(0, 2), `mais ${q.length - 2}`] : q))}` : ''; };
const CORACAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.800a4.600 4.600 0 0 1 8.500 2.500c0 6.200-8.500 11.200-8.500 11.200z"/></svg>';
const botaoCurtir = id => `<button class="curtir" data-curte="${h(id)}" aria-pressed="${!!Nuvem.extra.curtidas?.[id]}">${CORACAO}Curtir</button>`;
async function curtir(id) {
  const c = { ...Nuvem.extra.curtidas }, tinha = !!c[id], antes = Nuvem.extra; if (tinha) delete c[id]; else c[id] = Date.now();
  const pinta = () => { document.querySelectorAll('[data-curte]').forEach(b => b.dataset.curte === id && b.setAttribute('aria-pressed', !!Nuvem.extra.curtidas?.[id])); document.querySelectorAll('[data-curtidores]').forEach(x => { if (x.dataset.curtidores === id) x.textContent = curtidores(id).replace(/&#39;/g, "'").replace(/&amp;/g, '&'); }); };
  Nuvem.extra = { ...antes, curtidas: c }; pinta();
  try { await Nuvem.guardarExtra({ curtidas: { [id]: tinha ? firebase.firestore.FieldValue.delete() : c[id] } }); } catch (e) { Nuvem.extra = antes; pinta(); recado(motivo(e)); }
}
const recebidas = () => Nuvem.amigos().flatMap(u => Object.entries(Nuvem.extraDe(u).curtidas || {}).filter(([id]) => E.visitas.has(id)).map(([id, t]) => ({ u, v: E.visitas.get(id), t }))).filter(x => E.lugares.has(x.v.lugar)).sort((a, b) => b.t - a.t);
const naoVistas = () => { const t = +guarda('garfada-visto') || 0; return recebidas().filter(x => x.t > t).length; };
function atividade() {
  const r = [...recebidas(), ...Falas.minhas.filter(c => c.de !== Nuvem.eu && E.lugares.has(E.visitas.get(c.v)?.lugar)).map(c => ({ u: c.de, v: E.visitas.get(c.v), t: c.criado, fala: c.t }))].filter(x => Date.now() - x.t < 2592e6).sort((a, b) => b.t - a.t).slice(0, 5); guarda('garfada-visto', String(Date.now())); setTimeout(bolinha);
  return r.length ? `<section class="bloco"><h2>Atividade</h2>${r.map(x => `<button class="ativ" ${x.fala ? `data-conversa="${h(Nuvem.eu)}/${h(x.v.id)}"` : `data-lugar="${h(x.v.lugar)}"`}>${rosto(x.u)}<span><strong>${h(primeiro(x.u))}</strong> ${x.fala ? 'comentou' : 'curtiu'} sua visita a ${h(E.lugares.get(x.v.lugar).nome)}${x.fala ? `: “${h(x.fala.length > 80 ? x.fala.slice(0, 80) + '…' : x.fala)}”` : ''} <small class="mudo">${faz(x.t)}</small></span></button>`).join('')}</section>` : '';
}

/* ---------- gosto parecido ---------- */
// diferença média de 0 ponto = 100%; de 5 pontos ou mais = 0%. Com menos de 3 lugares em comum o número não diz nada
const gosto = (n, dif) => n >= 3 ? Math.round(Math.max(0, 1 - dif / 5) * 100) : null;

/* ---------- retrospectiva ---------- */
const anosCheios = () => { const n = {}; for (const v of E.visitas.values()) if (v.data && E.lugares.has(v.lugar)) { const a = v.data.slice(0, 4); n[a] = (n[a] || 0) + 1; } return Object.keys(n).filter(a => n[a] >= 3).sort().reverse(); };
function resumoAno(ano) {
  const vs = [...E.visitas.values()].filter(v => v.data?.startsWith(ano) && E.lugares.has(v.lugar)), m = new Map(); for (const v of vs) m.has(v.lugar) ? m.get(v.lugar).push(v) : m.set(v.lugar, [v]);
  const rs = [...m].map(([id, x]) => ({ l: E.lugares.get(id), vs: x, nota: media(x.map(v => v.geral)), foto: x.find(v => v.fotos?.length)?.fotos[0] })), conta = f => { const c = {}; vs.forEach(v => { const k = f(v); c[k] = (c[k] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0]; };
  const novos = rs.filter(r => !visitasDe(r.l.id).some(v => v.data && v.data.slice(0, 4) < ano)).length, mais = [...rs].sort((a, b) => b.vs.length - a.vs.length)[0];
  return { ano, vs, rs, novos, nota: media(vs.map(v => v.geral)), top: rs.filter(r => r.nota != null).sort(porNota).slice(0, 5), mais: mais?.vs.length > 1 ? mais : null, tipo: conta(v => E.lugares.get(v.lugar).tipo ?? PF), mes: conta(v => +v.data.slice(5, 7)) };
}
const faixaAno = a => { const r = resumoAno(a); return `<button class="retro" data-ano="${a}"><span><strong>Seu ${a} à mesa</strong>${r.vs.length} visitas a ${r.rs.length} ${plural(r.rs.length, 'lugar', 'lugares')}</span><b>Ver retrospectiva</b></button>`; };
// no Diário ela só aparece na época: dezembro e janeiro
const faixaDiario = () => { if (!NUVEM) return ''; const d = new Date(), a = d.getMonth() === 11 ? d.getFullYear() : d.getMonth() === 0 ? d.getFullYear() - 1 : 0; return a && anosCheios().includes(String(a)) ? faixaAno(String(a)) : ''; };
async function cartazAno(op) {
  const F = FORMATOS[op.formato], alto = F.H > 1400, r = resumoAno(op.ano), corta = (g, t, w) => quebra(g, t, w, 1)[0] || '';
  const fundo = g => { g.fillStyle = COR.pano; g.fillRect(0, 0, 1080, F.H); }, pe = g => { escreve(g, 'Garfada', MARGEM, F.assina, CAP(54), '#fff'); g.font = DM(400, 32); escreve(g, corta(g, Nuvem.perfil.nome, 600), 1080 - MARGEM, F.assina - 3, g.font, '#ffe3df', 'right'); };
  const folhaBranca = (g, y, z) => { g.fillStyle = '#fff'; g.beginPath(); if (g.roundRect) g.roundRect(MARGEM - 24, y, UTIL + 48, z, 40); else g.rect(MARGEM - 24, y, UTIL + 48, z); g.fill(); };
  if (op.cartao === 'top') return tela(F.H, async g => {
    fundo(g); let y = alto ? 350 : 170; escreve(g, `Meu top ${r.top.length} de ${op.ano}`, MARGEM - 24, y, CAP(92), '#fff'); y += alto ? 60 : 44;
    const passo = Math.min(alto ? 232 : 184, (F.fim + 20 - y) / 5), z = passo * r.top.length + 30; folhaBranca(g, y, z);
    for (const [i, x] of r.top.entries()) {
      const cy = y + 15 + passo * i + passo / 2, p = passo * .38; escreve(g, String(i + 1), MARGEM + 46, cy + 24, CAP(66), COR.brasa, 'center'); await porPrato(g, MARGEM + 116 + p, cy, p, x.l.tipo, x.nota, x.foto);
      const tx = MARGEM + 116 + p * 2 + 30, w = 1080 - MARGEM - 170 - tx; g.font = DM(700, 40); const ls = quebra(g, x.l.nome, w, 2); let ty = cy + (ls.length > 1 ? -22 : 0) - 2; for (const t of ls) { escreve(g, t, tx, ty, DM(700, 40), COR.ink); ty += 46; } g.font = DM(400, 32); escreve(g, corta(g, lugarCidade(x.l), w), tx, ty, g.font, COR.mudo);
      escreve(g, fmt(x.nota), 1080 - MARGEM - 20, cy + 22, CAP(64), COR.brasa, 'right');
    }
    pe(g);
  });
  return tela(F.H, async g => {
    fundo(g); let y = alto ? 350 : 170; escreve(g, `Meu ${op.ano} à mesa`, MARGEM - 24, y, CAP(92), '#fff');
    const n = String(r.vs.length), t = alto ? 400 : 270; y += alto ? 350 : 236; escreve(g, n, MARGEM - 34, y, CAP(t), '#fff'); g.font = CAP(t); const x = MARGEM + g.measureText(n).width; escreve(g, plural(r.vs.length, 'visita', 'visitas'), x, y - 66, CAP(66), '#fff'); escreve(g, `a ${r.rs.length} ${plural(r.rs.length, 'lugar', 'lugares')}`, x, y, DM(400, 44), '#ffe3df');
    const fatos = [r.top[0] && ['Melhor do ano', r.top[0].l.nome, fmt(r.top[0].nota)], r.mais && ['Onde mais voltei', r.mais.l.nome, `${r.mais.vs.length} vezes`], r.tipo[1] > 1 && ['Comida preferida', TIPOS[r.tipo[0]]?.[1] || '', plural(r.tipo[1], '1 visita', `${r.tipo[1]} visitas`)], r.mes[1] > 1 && ['Mês mais cheio', MES[r.mes[0] - 1].replace(/^./, c => c.toUpperCase()), plural(r.mes[1], '1 visita', `${r.mes[1]} visitas`)], r.nota != null && ['Minha nota média', `${fmt(r.nota)} de 10`, ''], r.novos && ['Primeira vez', `${r.novos} ${plural(r.novos, 'lugar novo', 'lugares novos')}`, '']].filter(Boolean).slice(0, alto ? 6 : 4);
    y += alto ? 70 : 54; const passo = Math.min(alto ? 146 : 140, (F.fim + 40 - y - 40) / fatos.length); folhaBranca(g, y, passo * fatos.length + 40); y += 20;
    for (const [a, b, c] of fatos) { g.font = CAP(46); const wc = c ? g.measureText(c).width + 40 : 0; escreve(g, a, MARGEM + 20, y + passo * .36, DM(400, 32), COR.mudo); g.font = DM(700, 46); escreve(g, corta(g, b, UTIL - 40 - wc), MARGEM + 20, y + passo * .36 + 54, g.font, COR.ink); if (c) escreve(g, c, 1080 - MARGEM - 20, y + passo * .36 + 40, CAP(46), COR.brasa, 'right'); y += passo; }
    pe(g);
  });
}

document.addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.bom && form?.v) { const s = new Set(form.v.bom || []); s.has(d.bom) ? s.delete(d.bom) : s.add(d.bom); form.v.bom = BOM.map(b => b[0]).filter(k => s.has(k)); e.target.closest('button').setAttribute('aria-pressed', s.has(d.bom)); }
  else if (NUVEM && d.curte) curtir(d.curte); else if (NUVEM && d.ano) folhaPartilha(null, d.ano);
});
