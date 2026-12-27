// Perfil (o seu e o dos amigos usam a mesma página) e as imagens de compartilhar.
const plural = (n, um, varios) => n === 1 ? um : varios;
const lugarCidade = l => [TIPOS[l.tipo]?.[1], l.lat != null && nomeCidade(localDe(l.lat, l.lng))].filter(Boolean).join(', ');
function agrupar(vs) { // visitas soltas de amigos viram lugares
  const m = new Map(); for (const v of vs) { const k = v.ch || norm(v.l.nome); m.has(k) ? m.get(k).push(v) : m.set(k, [v]); }
  return [...m.values()].map(vs => ({ l: vs[0].l, vs, nota: media(vs.map(v => v.geral)), foto: vs.find(v => v.fotos?.length)?.fotos[0], ultima: vs[0].data || '' }));
}
const porNota = (a, b) => (b.nota ?? -1) - (a.nota ?? -1) || b.vs.length - a.vs.length;
function destaques(rs, fav) { const f = rs.filter(fav).sort(porNota).slice(0, 4); return f.length ? { titulo: 'Favoritos', rs: f } : { titulo: 'Mais bem avaliados', rs: rs.filter(r => r.nota != null).sort(porNota).slice(0, 4) }; }
const celula = (r, attr, sub, n = r.nota, pos = '') => `<button class="cel" ${attr}>${pos ? `<span class="pos">${pos}</span>` : ''}${prato(r.l.tipo, n, r.foto)}<strong>${h(r.l.nome)}</strong>${n != null ? `<b class="nota">${fmt(n)}</b>` : ''}<small class="mudo">${sub}</small></button>`;
const quatro = (d, attr, dica = '') => d.rs.length ? `<section class="bloco"><h2>${d.titulo}</h2>${dica}<div class="quatro">${d.rs.map(r => celula(r, attr(r), h(TIPOS[r.l.tipo]?.[1] || ''))).join('')}</div></section>` : '';
const placar = ns => `<div class="placar">${ns.map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join('')}</div>`;
const cabeca = (uid, nome, desde, ns, acoes) => `<div class="toalha"><div class="comanda cracha"><div class="quem-e">${NUVEM ? rosto(uid) : ''}<div><h2>${h(nome)}</h2>${desde ? `<p class="mudo">No Garfada desde ${desde}</p>` : ''}</div></div>${ns ? placar(ns) : ''}<div class="acoes fina">${acoes}</div></div></div>`;
const desdeQuando = t => { const d = new Date(t || 0); return t ? `${MES[d.getMonth()]} de ${d.getFullYear()}` : ''; };
function estatisticas(vs, tipoDe) {
  const cats = {}, H = Array(10).fill(0), tipos = {}; for (const [k] of CATS) cats[k] = media(vs.map(v => v.notas?.[k]));
  vs.forEach(v => { if (v.geral != null) H[Math.max(1, Math.min(10, Math.round(v.geral))) - 1]++; const t = tipoDe(v); if (t != null) tipos[t] = (tipos[t] || 0) + 1; });
  const mx = Math.max(1, ...H), tt = Object.entries(tipos).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return `<div class="duas"><div><h3>Distribuição das notas</h3><div class="hist">${H.map((n, i) => `<div>${n || ''}<i class="${n ? '' : 'zero'}" style="height:${n / mx * 100}px"></i>${i + 1}</div>`).join('')}</div></div>
    ${Object.values(cats).some(x => x != null) ? `<div><h3>Média por categoria</h3>${barras(cats)}</div>` : ''}<div><h3>Tipos de comida</h3><dl class="barras">${tt.map(([t, n]) => `<div><dt>${h(TIPOS[t]?.[1])}</dt><dd class="trilho"><i style="width:${n / tt[0][1] * 100}%"></i></dd><dd>${n}</dd></div>`).join('')}</dl></div></div>`;
}

/* ---------- perfil de outra pessoa ---------- */
let visto = {}, modoPerfil = 'visitas';
async function telaPerfil() {
  const u = Nuvem.vendo, el = $('#v-perfil'); if (visto.uid !== u) { visto = { uid: u }; modoPerfil = 'visitas'; el.innerHTML = '<p class="vazio">Abrindo o perfil…</p>'; }
  const p = await Nuvem.verPerfil(u), vale = () => Nuvem.vendo === u && aba === 'perfil'; if (!vale()) return;
  if (!p) return el.innerHTML = '<div class="vazio"><p>Não consegui abrir este perfil. O link pode estar errado ou a conta foi excluída.</p></div>';
  const am = Nuvem.amizades.get(u);
  if (!am?.aceita) {
    visto.vs = null; const veio = am && am.para === Nuvem.eu;
    return el.innerHTML = cabeca(u, p.nome, desdeQuando(p.criado), null, veio ? `<button class="forte" data-aceita="${h(u)}">Aceitar pedido</button><button data-recusa="${h(u)}">Recusar</button>` : am ? `<button data-recusa="${h(u)}">Cancelar pedido</button>` : `<button class="forte" data-pede="${h(u)}">Pedir amizade</button>`)
      + `<p class="vazio">${veio ? `${h(p.nome)} quer trocar diários com você. Se aceitar, um vê as visitas do outro.` : am ? `Pedido enviado. O diário abre quando ${h(p.nome)} aceitar.` : 'As visitas e as notas só aparecem para amigos. Quando o pedido for aceito, um vê o diário do outro.'}</p>`;
  }
  if (visto.vs) desenhaPerfil(); if (visto.vs && Date.now() - visto.em < 6e4) return;
  try {
    const pega = q => Nuvem.fs.collection(`usuarios/${u}/lugares`).where(q, '==', true).limit(60).get().then(s => s.docs.map(d => d.data()));
    const [vs, favs, quer] = await Promise.all([Nuvem.visitasDoAmigo(u, q => q.orderBy('data', 'desc').limit(100)), pega('fav'), pega('quero')]);
    if (!vale()) return; visto = { uid: u, em: Date.now(), vs: vs.filter(v => v.l), favs: favs.map(l => norm(l.nome)), quer }; desenhaPerfil();
  } catch { if (vale() && !visto.vs) el.innerHTML = '<p class="vazio">Não consegui abrir este diário agora. Confira a conexão.</p>'; }
}
const linhaVista = (r, sub, n) => { const k = vistas.push(r.vs?.[0] || { l: r.l }) - 1; return `<button class="item sem-dia" data-vista="${k}">${prato(r.l.tipo, n, r.foto)}<span><strong>${h(r.l.nome)}</strong><p>${h(sub)}</p></span>${n != null ? `<b class="nota">${fmt(n)}</b>` : ''}</button>`; };
function desenhaPerfil() {
  const { uid: u, vs, favs, quer } = visto; if (!vs) return; const p = pessoa(u), nome = p.nome.split(' ')[0], rs = agrupar(vs), y = $('main').scrollTop; vistas = [];
  const comuns = rs.map(r => { const l = lugarIgual(r.l), m = l && resumo(l); return m?.nota != null && r.nota != null ? { r, meu: m.nota } : null; }).filter(Boolean), dif = media(comuns.map(c => Math.abs(c.meu - c.r.nota)));
  const lista = modoPerfil === 'quer' ? quer.map(l => linhaVista({ l }, lugarCidade(l))) : modoPerfil === 'melhores' ? [...rs].sort(porNota).map(r => linhaVista(r, r.vs.length > 1 ? `${r.vs.length} visitas` : lugarCidade(r.l), r.nota)) : vs.map(v => linhaVista({ l: v.l, vs: [v], foto: v.fotos?.[0] }, [dataLonga(v.data), v.prato || v.texto].filter(Boolean).join('. '), v.geral));
  $('#v-perfil').innerHTML = cabeca(u, p.nome, desdeQuando(p.criado), [[vs.length >= 100 ? '100+' : vs.length, plural(vs.length, 'visita', 'visitas')], [rs.length, plural(rs.length, 'lugar', 'lugares')], [fmt(media(vs.map(v => v.geral))), 'nota média']], `<button data-faz="partilhar-amigo">Compartilhar perfil</button>`)
    + `<div class="miolo">${quatro(destaques(rs, r => favs.includes(norm(r.l.nome))), r => `data-vista="${vistas.push(r.vs[0]) - 1}"`)}
    ${comuns.length ? `<section class="bloco"><h2>Você e ${h(nome)}</h2><p>${comuns.length === 1 ? 'Um lugar em comum' : `${comuns.length} lugares em comum`}. ${dif < .05 ? 'Vocês deram a mesma nota.' : `As notas diferem em ${fmt(dif)} ${dif > 1.04 ? 'pontos' : 'ponto'}${comuns.length > 1 ? ', em média' : ''}.`}</p>
      <table class="dois"><thead><tr><th>Lugar</th><th>Você</th><th>${h(nome)}</th></tr></thead><tbody>${comuns.sort((a, b) => Math.abs(b.meu - b.r.nota) - Math.abs(a.meu - a.r.nota)).slice(0, 8).map(c => `<tr><td>${h(c.r.l.nome)}</td><td>${fmt(c.meu)}</td><td>${fmt(c.r.nota)}</td></tr>`).join('')}</tbody></table></section>` : ''}
    <section class="bloco"><div class="abas" role="group" aria-label="Mostrar">${[['visitas', 'Visitas'], ['melhores', 'Melhores'], ['quer', 'Quer ir']].map(([k, n]) => `<button data-modo="${k}" aria-pressed="${k === modoPerfil}">${n}</button>`).join('')}</div>
    ${lista.join('') || `<p class="vazio">${modoPerfil === 'quer' ? `${h(nome)} ainda não marcou nenhum lugar para ir.` : 'Nenhuma visita ainda.'}</p>`}</section>
    ${vs.length ? estatisticas(vs, v => v.l.tipo) : ''}<button class="texto" data-faz="desfazer-amizade">Desfazer amizade</button></div>`;
  $('main').scrollTop = y;
}
function folhaVista(v) { abrirFolha('vista', v.l.nome, cartaoVisita(v, v.uid && v.data != null)); }

/* ---------- compartilhar ---------- */
const LINK_PERFIL = u => `${location.origin}${location.pathname}#u/${u}`;
async function mandarLink(titulo, texto, url, explica) {
  if (navigator.share) try { return await navigator.share({ title: 'Garfada', text: texto, url }); } catch (e) { if (e.name === 'AbortError') return; }
  abrirFolha('link', titulo, `<p>${explica}</p><input id="link-convite" readonly value="${h(url)}" aria-label="Link"><div class="acoes"><button class="forte" data-faz="copiar-link">Copiar link</button><a class="botao" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto + ' ' + url)}">Mandar no WhatsApp</a></div>`);
}
const imagem = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const svgImg = (s, w, a) => imagem('data:image/svg+xml,' + encodeURIComponent(/<svg[\s\S]*?<\/svg>/.exec(s)[0].replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${a}" `)));
async function esperaFoto(id) { pedirFoto(id); for (let t = 0; t < 40; t++) { const u = FOTOS.get(id); if (u) return imagem(u).catch(() => null); await espera(150); } return null; }
async function porPrato(g, x, y, r, tipo, nota, foto) {
  const f = foto && await esperaFoto(foto); g.drawImage(await svgImg(prato(tipo, nota, f ? 'x' : ''), 600, 600), x - r, y - r, r * 2, r * 2); if (!f) return;
  const q = r * .63, m = Math.min(f.naturalWidth, f.naturalHeight); g.save(); g.beginPath(); g.arc(x, y, q, 0, 7); g.clip(); g.drawImage(f, (f.naturalWidth - m) / 2, (f.naturalHeight - m) / 2, m, m, x - q, y - q, q * 2, q * 2); g.restore();
}
function quebra(g, t, larg, max) {
  const ls = []; let l = '';
  for (const p of String(t).replace(/\s+/g, ' ').trim().split(' ')) { const n = l ? l + ' ' + p : p; if (g.measureText(n).width <= larg || !l) l = n; else { ls.push(l); l = p; } }
  if (l) ls.push(l); const corta = ls.length > max; ls.length = Math.min(ls.length, max);
  return ls.map((x, i) => { let s = x, fim = corta && i === max - 1; if (!fim && g.measureText(s).width <= larg) return s; while (s.length > 1 && g.measureText(s + '…').width > larg) s = s.slice(0, -1); return s.trimEnd() + '…'; });
}
const COR = { pano: '#d4261c', brasa: '#c81f16', ink: '#2b1113', mudo: '#775053', trilho: '#f4dcd8' }, DM = (p, t) => `${p} ${t}px "DM Sans",sans-serif`, CAP = t => `400 ${t}px Caprasimo,Georgia,serif`;
async function tela(H, pinta) {
  await Promise.all([CAP(60), DM(400, 30), DM(700, 30)].map(f => document.fonts.load(f, 'Ação 8,5'))).catch(() => {});
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = H; g.fillStyle = COR.pano; g.fillRect(0, 0, 1080, H); g.fillStyle = '#fff3';
  for (let x = 0; x < 1080; x += 90) g.fillRect(x, 0, 45, H); for (let y = 0; y < H; y += 90) g.fillRect(0, y, 1080, 45);
  g.fillStyle = COR.brasa; g.fillRect(0, H - 130, 1080, 130); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = CAP(58); g.fillText('Garfada', 60, H - 46); g.font = DM(400, 28); g.textAlign = 'right'; g.fillText(location.host + location.pathname.replace(/\/(index\.html)?$/, ''), 1020, H - 52); g.textAlign = 'left';
  await pinta(g); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('imagem')), 'image/jpeg', .92));
}
const papel = (g, y, a) => { g.fillStyle = '#0003'; g.fillRect(60, y + 12, 960, a); g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(60, y, 960, a, 10) : g.rect(60, y, 960, a); g.fill(); };
async function cartazVisita(v, l, op) {
  const m = document.createElement('canvas').getContext('2d'); await document.fonts.load(CAP(76)).catch(() => {}); await document.fonts.load(DM(400, 36)).catch(() => {});
  m.font = CAP(76); const nome = quebra(m, l.nome, 850, 2); m.font = DM(400, 36); const txt = op.texto && v.texto ? quebra(m, v.texto, 850, 6) : [], ped = v.prato ? quebra(m, 'Pediu: ' + v.prato, 850, 2) : [];
  const cats = CATS.filter(([k]) => v.notas?.[k] != null), meio = Math.max(v.geral != null ? 170 : 0, cats.length * 54), alt = 110 + nome.length * 84 + 56 + meio + 30 + (ped.length ? ped.length * 50 + 14 : 0) + (txt.length ? txt.length * 50 + 14 : 0) + 30, H = Math.max(1350, 600 + alt + 190), y0 = Math.round((H - 130 - (540 + alt)) / 2);
  return tela(H, async g => {
    const cy = y0 + 250; g.drawImage(await svgImg(GARFO, 160, 1000), 150, cy - 210, 67, 420); g.drawImage(await svgImg(FACA, 130, 1000), 870, cy - 210, 55, 420); await porPrato(g, 540, cy, 235, l.tipo, v.geral, op.foto && v.fotos?.[0]);
    let y = y0 + 540; papel(g, y, alt); y += 74; g.fillStyle = COR.mudo; g.font = DM(700, 32); g.fillText(quebra(g, `Garfada de ${Nuvem.perfil.nome}`, 480, 1)[0], 115, y); g.font = DM(400, 32); g.textAlign = 'right'; g.fillText(v.data ? dataLonga(v.data) : '', 965, y); g.textAlign = 'left';
    g.fillStyle = COR.ink; g.font = CAP(76); y += 6; for (const s of nome) g.fillText(s, 115, y += 84); g.fillStyle = COR.mudo; g.font = DM(400, 34); g.fillText(quebra(g, lugarCidade(l), 850, 1)[0] || '', 115, y += 54); y += 26;
    if (v.geral != null) { g.fillStyle = COR.brasa; g.font = CAP(190); g.fillText(fmt(v.geral), 108, y + meio / 2 + 66); }
    const bx = v.geral != null ? 470 : 115; cats.forEach(([k, n], i) => { const by = y + (meio - cats.length * 54) / 2 + i * 54 + 36, x1 = bx + 245, w = 895 - x1; g.fillStyle = COR.ink; g.font = DM(400, 30); g.fillText(n, bx, by); g.fillStyle = COR.trilho; g.fillRect(x1, by - 20, w, 18); g.fillStyle = COR.pano; g.fillRect(x1, by - 20, w * v.notas[k] / 10, 18); g.fillStyle = COR.ink; g.font = DM(700, 32); g.textAlign = 'right'; g.fillText(fmt(v.notas[k]), 965, by); g.textAlign = 'left'; });
    y += meio + 14; g.fillStyle = COR.ink; g.font = DM(700, 36); for (const s of ped) g.fillText(s, 115, y += 50); if (ped.length) y += 14; g.font = DM(400, 36); for (const s of txt) g.fillText(s, 115, y += 50);
  });
}
async function cartazPerfil() {
  const vs = [...E.visitas.values()].filter(v => E.lugares.has(v.lugar)), rs = [...E.lugares.values()].map(resumo).filter(r => r.vs.length), d = destaques(rs, r => r.l.fav), linhas = Math.ceil(d.rs.length / 2), alt = 340 + linhas * 400, H = Math.max(1350, alt + 330), y0 = Math.round((H - 130 - alt) / 2) + 20;
  const foto = /^https:\/\/lh[0-9]+\./.test(Nuvem.perfil.foto) ? await new Promise(ok => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = Nuvem.perfil.foto; setTimeout(() => ok(null), 4000); }) : null;
  return tela(H, async g => {
    papel(g, y0, alt); let y = y0 + 130; g.fillStyle = '#17704a'; g.beginPath(); g.arc(190, y, 75, 0, 7); g.fill(); g.textAlign = 'center';
    if (foto?.naturalWidth) { g.save(); g.clip(); g.drawImage(foto, 115, y - 75, 150, 150); g.restore(); } else { g.fillStyle = '#fff'; g.font = CAP(80); g.fillText([...Nuvem.perfil.nome][0]?.toUpperCase() || '', 190, y + 28); }
    g.textAlign = 'left'; g.fillStyle = COR.ink; g.font = CAP(64); g.fillText(quebra(g, Nuvem.perfil.nome, 660, 1)[0], 300, y + 4); g.fillStyle = COR.mudo; g.font = DM(400, 34); g.fillText(`${vs.length} ${plural(vs.length, 'visita', 'visitas')}, ${rs.length} ${plural(rs.length, 'lugar', 'lugares')}, nota média ${fmt(media(vs.map(v => v.geral)))}`, 300, y + 56);
    g.fillStyle = COR.brasa; g.font = CAP(50); g.fillText(d.titulo, 115, y0 + 290); y = y0 + 330;
    for (const [i, r] of d.rs.entries()) { const x = d.rs.length === 1 ? 540 : i % 2 ? 760 : 320, cy = y + (i >> 1) * 400 + 125; await porPrato(g, x, cy, 118, r.l.tipo, r.nota, r.foto); g.textAlign = 'center'; g.fillStyle = COR.ink; g.font = DM(700, 32); g.fillText(quebra(g, r.l.nome, 400, 1)[0], x, cy + 166); g.fillStyle = COR.brasa; g.font = CAP(50); g.fillText(fmt(r.nota), x, cy + 222); g.textAlign = 'left'; }
  });
}
let part;
function folhaPartilha(id) { // id de uma visita sua, ou nada para o seu perfil
  const v = id && E.visitas.get(id), l = v && E.lugares.get(v.lugar); if (id && !l) return;
  part = { v, l, op: { texto: true, foto: true }, blob: null }; const marca = (k, n) => `<label class="marca"><input type="checkbox" data-op="${k}" checked>${n}</label>`;
  abrirFolha('partilha', id ? 'Compartilhar visita' : 'Compartilhar perfil', `<div class="previa" id="previa" role="status">Montando a imagem…</div>${v && (v.texto || v.fotos?.length) ? `<div class="marcas">${v.texto ? marca('texto', 'Mostrar o comentário') : ''}${v.fotos?.length ? marca('foto', 'Mostrar a foto') : ''}</div>` : ''}<p class="mudo">${id ? 'O valor e com quem você foi não aparecem na imagem. ' : ''}Quem receber abre seu perfil pelo link e pode pedir amizade. Só amigos aceitos veem o diário inteiro.</p>`, '');
  montar();
}
async function montar() {
  const p = part; $('#folha .pe').innerHTML = ''; p.vez = (p.vez || 0) + 1; const vez = p.vez; let b; try { b = p.v ? await cartazVisita(p.v, p.l, p.op) : await cartazPerfil(); } catch { b = null; }
  if (part !== p || p.vez !== vez || folha !== 'partilha') return; if (!b) return $('#previa').textContent = 'Não consegui montar a imagem neste navegador.';
  p.arq = new File([b], 'garfada.jpg', { type: 'image/jpeg' }); p.url && URL.revokeObjectURL(p.url); p.url = URL.createObjectURL(b);
  p.texto = p.v ? `${p.l.nome}${p.v.geral != null ? `: nota ${fmt(p.v.geral)}` : ''} no meu Garfada.` : 'Meu diário de restaurantes no Garfada.';
  $('#previa').innerHTML = `<img src="${p.url}" alt="${h(p.texto)}">`; const pode = navigator.canShare?.({ files: [p.arq] });
  $('#folha .pe').innerHTML = `<button data-faz="copiar-perfil">Copiar link</button><button ${pode ? '' : 'class="forte" '}data-faz="baixar-cartaz">Baixar imagem</button>${pode ? '<button class="forte" data-faz="mandar-cartaz">Compartilhar</button>' : ''}`;
}
document.addEventListener('change', e => { const k = e.target.dataset?.op; if (k && part) { part.op[k] = e.target.checked; montar(); } });
const copiar = async t => { try { await navigator.clipboard.writeText(t); recado('Link copiado.'); } catch { recado('Não deu para copiar. Use o botão Compartilhar.'); } };
Object.assign(window.FAZ_NUVEM, {
  'partilhar-perfil': () => folhaPartilha(), 'partilhar-visita': () => { const v = [...E.visitas.values()].sort(porData).find(v => v.geral != null && E.lugares.has(v.lugar)); v && folhaPartilha(v.id); },
  'mandar-cartaz': async () => { const p = part; try { await navigator.share({ files: [p.arq], text: `${p.texto} ${LINK_PERFIL(Nuvem.eu)}` }); } catch (e) { if (e.name !== 'AbortError') recado('Não deu para compartilhar. Baixe a imagem.'); } },
  'baixar-cartaz': () => { const a = document.createElement('a'); a.href = part.url; a.download = 'garfada.jpg'; document.body.append(a); a.click(); a.remove(); }, 'copiar-perfil': () => copiar(LINK_PERFIL(Nuvem.eu)),
  'partilhar-amigo': () => mandarLink('Compartilhar perfil', `Veja o perfil de ${pessoa(Nuvem.vendo).nome} no Garfada.`, LINK_PERFIL(Nuvem.vendo), 'Quem abrir este link vê o nome e pode pedir amizade. As visitas continuam só para amigos aceitos.'),
  'desfazer-amizade': () => { const u = Nuvem.vendo; abrirFolha('desfazer', 'Desfazer amizade?', `<p>Você e ${h(pessoa(u).nome)} deixam de ver o diário um do outro.</p>`, `<button data-faz="fechar">Voltar</button><button class="forte" data-desfaz="${h(u)}">Desfazer</button>`); }
});
document.addEventListener('click', async e => {
  const d = e.target.closest('button')?.dataset; if (!d || !NUVEM) return;
  if (d.vista) { const v = vistas[d.vista]; v && folhaVista(v); } else if (d.modo) { modoPerfil = d.modo; desenhaPerfil(); } else if (d.partilha) folhaPartilha(d.partilha);
  else if (d.pede) { e.target.closest('button').disabled = true; try { await Nuvem.convidar(d.pede); recado('Pedido enviado.'); } catch (x) { recado(motivo(x)); telaPerfil(); } }
});
