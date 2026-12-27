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
const cabeca = (uid, nome, desde, ns, acoes) => { const x = NUVEM ? Nuvem.extraDe(uid) : {}; return `<div class="toalha${x.capa ? ' com-capa' : ''}">${x.capa ? imgFoto(x.capa, 'class="capa" alt=""') : ''}<div class="comanda cracha"><div class="quem-e">${NUVEM ? rosto(uid) : ''}<div><h2>${h(nome)}</h2>${desde ? `<p class="mudo">No Garfada desde ${desde}</p>` : ''}</div></div>${x.bio ? `<p class="bio">${h(x.bio)}</p>` : ''}${ns ? placar(ns) : ''}<div class="acoes fina">${acoes}</div></div></div>`; };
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
    const [vs, favs, quer] = await Promise.all([Nuvem.visitasDoAmigo(u, q => q.orderBy('data', 'desc').limit(100)), pega('fav'), pega('quero'), Nuvem.verExtra(u)]);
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
    ${comuns.length ? `<section class="bloco"><h2>Você e ${h(nome)}</h2>${gosto(comuns.length, dif) != null ? `<div class="gosto"><b>${gosto(comuns.length, dif)}%</b>de gosto parecido</div>` : ''}<p>${comuns.length === 1 ? 'Um lugar em comum' : `${comuns.length} lugares em comum`}. ${dif < .05 ? 'Vocês deram a mesma nota.' : `As notas diferem em ${fmt(dif)} ${dif > 1.04 ? 'pontos' : 'ponto'}${comuns.length > 1 ? ', em média' : ''}.`}</p>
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
// Stories: o Instagram cobre uns 250 px em cima e 300 embaixo, então ali só vai fundo ou assinatura
const FORMATOS = { stories: { H: 1920, fim: 1600, assina: 1740 }, post: { H: 1350, fim: 1180, assina: 1272 } }, MARGEM = 84, UTIL = 1080 - MARGEM * 2;
async function tela(H, pinta) {
  await Promise.all([CAP(60), DM(400, 30), DM(700, 30)].map(f => document.fonts.load(f, 'Ação 8,5'))).catch(() => {});
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = H; g.fillStyle = '#fff'; g.fillRect(0, 0, 1080, H); g.textBaseline = 'alphabetic';
  await pinta(g); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('imagem')), 'image/jpeg', .94));
}
const escreve = (g, t, x, y, fonte, cor, lado = 'left') => { g.font = fonte; g.fillStyle = cor; g.textAlign = lado; g.fillText(t, x, y); g.textAlign = 'left'; };
// a parte de cima termina em ondas, como o toldo do site
function toldo(g, a) { g.beginPath(); g.moveTo(0, 0); g.lineTo(1080, 0); g.lineTo(1080, a); for (let x = 1080; x > 0; x -= 90) g.arc(x - 45, a, 45, 0, Math.PI); g.closePath(); }
function selo(g, x, y, r, nota) { // o prato com a borda na medida da nota
  g.save(); g.shadowColor = '#2b111340'; g.shadowBlur = 36; g.shadowOffsetY = 10; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
  g.lineWidth = r * .1; g.strokeStyle = COR.trilho; g.beginPath(); g.arc(x, y, r * .86, 0, 7); g.stroke(); g.strokeStyle = COR.pano; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * .86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * nota / 10); g.stroke(); g.lineCap = 'butt';
  escreve(g, fmt(nota), x, y + r * .26, CAP(r * .76), COR.brasa, 'center');
}
function assinar(g, y, direita) { escreve(g, 'Garfada', MARGEM, y, CAP(54), COR.brasa); g.font = DM(400, 32); escreve(g, quebra(g, direita, 600, 1)[0], 1080 - MARGEM, y - 3, DM(400, 32), COR.mudo, 'right'); }
async function cartazVisita(v, l, op) {
  const F = FORMATOS[op.formato], nota = v.geral;
  return tela(F.H, async g => {
    let corpo = 108, nome; do { corpo -= 6; g.font = CAP(corpo); nome = quebra(g, l.nome, UTIL, 3); } while (nome.length > 2 && corpo > 72); nome = quebra(g, l.nome, UTIL, 2);
    g.font = DM(400, 40); const fala = op.texto && v.texto ? quebra(g, v.texto, UTIL, F.H > 1400 ? 3 : 2) : [], cats = CATS.filter(([k]) => v.notas?.[k] != null);
    const alt = nome.length * corpo * 1.06 + 62 + (cats.length ? 172 : 0) + (fala.length ? 34 + fala.length * 56 : 0), folga = nota != null ? 196 : 130, a = Math.round(Math.max(F.H * .3, F.fim - alt - folga));
    const foto = op.foto && v.fotos?.length ? await esperaFoto(v.fotos[op.qual || 0]) : null; g.save(); toldo(g, a); g.fillStyle = COR.pano; g.fill(); g.clip();
    if (foto) { const w = foto.naturalWidth, z = foto.naturalHeight, e = Math.max(1080 / w, (a + 45) / z); g.imageSmoothingQuality = 'high'; g.drawImage(foto, (1080 - w * e) / 2, (a + 45 - z * e) / 2, w * e, z * e); g.restore(); }
    else { g.restore(); const r = Math.min(290, a * .3), cy = F.H > 1400 ? a * .5 : a * .42; g.drawImage(await svgImg(GARFO, 160, 1000), 540 - r - 150, cy - r * .9, r * .288, r * 1.8); g.drawImage(await svgImg(FACA, 130, 1000), 540 + r + 90, cy - r * .9, r * .234, r * 1.8); await porPrato(g, 540, cy, r, l.tipo, null); }
    if (nota != null) selo(g, 1080 - MARGEM - 145, a - 6, 145, nota);
    let y = a + folga - 20; g.font = CAP(corpo); for (const t of nome) escreve(g, t, MARGEM - 4, y += corpo * 1.06 - (t === nome[0] ? corpo * .2 : 0), CAP(corpo), COR.ink); y += 62; g.font = DM(400, 38); escreve(g, quebra(g, lugarCidade(l), UTIL, 1)[0] || '', MARGEM, y, DM(400, 38), COR.mudo);
    if (cats.length) { // colunas da largura do próprio nome, com o mesmo respiro entre elas
      g.font = DM(400, 30); const ls = cats.map(([k, n]) => Math.max(g.measureText(n).width, 80)), vao = Math.min(76, (UTIL - ls.reduce((x, n) => x + n, 0)) / Math.max(cats.length - 1, 1)); let x = MARGEM; y += 112;
      cats.forEach(([k, n], i) => { escreve(g, fmt(v.notas[k]), x, y, CAP(62), COR.brasa); escreve(g, n, x, y + 42, DM(400, 30), COR.mudo); x += ls[i] + vao; }); y += 60;
    }
    if (fala.length) { y += 34; for (const t of fala) escreve(g, t, MARGEM, y += 56, DM(400, 40), COR.ink); }
    assinar(g, F.assina, [Nuvem.perfil.nome, v.data && dataLonga(v.data).replace(/ de \d+$/, '')].filter(Boolean).join(', '));
  });
}
async function cartazPerfil(op) {
  const F = FORMATOS[op.formato], alto = F.H > 1400, vs = [...E.visitas.values()].filter(v => E.lugares.has(v.lugar)), rs = [...E.lugares.values()].map(resumo).filter(r => r.vs.length), d = destaques(rs, r => r.l.fav), a = alto ? 410 : 170, fim = F.fim + (alto ? 40 : 20);
  const x = Nuvem.extra, capa = x.capa && await esperaFoto(x.capa), foto = x.foto ? await esperaFoto(x.foto) : /^https:\/\/lh[0-9]+\./.test(Nuvem.perfil.foto) ? await new Promise(ok => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = Nuvem.perfil.foto; setTimeout(() => ok(null), 4000); }) : null;
  return tela(F.H, async g => {
    g.save(); toldo(g, a); g.fillStyle = COR.pano; g.fill(); if (capa) { const e = Math.max(1080 / capa.naturalWidth, (a + 45) / capa.naturalHeight), w = capa.naturalWidth * e, z = capa.naturalHeight * e; g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(capa, (1080 - w) / 2, (a + 45 - z) / 2, w, z); } g.restore(); const cy = a + 20, r = alto ? 130 : 105; g.fillStyle = '#fff'; g.beginPath(); g.arc(540, cy, r + 14, 0, 7); g.fill(); g.fillStyle = '#17704a'; g.beginPath(); g.arc(540, cy, r, 0, 7); g.fill();
    if (foto?.naturalWidth) { g.save(); g.clip(); g.drawImage(foto, 540 - r, cy - r, r * 2, r * 2); g.restore(); } else escreve(g, [...Nuvem.perfil.nome][0]?.toUpperCase() || '', 540, cy + r * .36, CAP(r), '#fff', 'center');
    let y = cy + r + (alto ? 110 : 82); g.font = CAP(alto ? 84 : 68); escreve(g, quebra(g, Nuvem.perfil.nome, UTIL, 1)[0], 540, y, g.font, COR.ink, 'center'); y += alto ? 64 : 52;
    escreve(g, `${vs.length} ${plural(vs.length, 'visita', 'visitas')}, ${rs.length} ${plural(rs.length, 'lugar', 'lugares')}, nota média ${fmt(media(vs.map(v => v.geral)))}`, 540, y, DM(400, 36), COR.mudo, 'center');
    const lin = Math.ceil(d.rs.length / 2), passo = Math.min(alto ? 420 : 350, (fim - y - (alto ? 70 : 44)) / Math.max(lin, 1)), p = Math.min(alto ? 126 : 100, passo * .29); y += Math.max(alto ? 70 : 44, (fim - y - passo * lin) / 2);
    for (const [i, x] of d.rs.entries()) { const px = i === d.rs.length - 1 && !(i % 2) ? 540 : i % 2 ? 1080 - MARGEM - 215 : MARGEM + 215, py = y + (i >> 1) * passo + p; await porPrato(g, px, py, p, x.l.tipo, x.nota, x.foto); g.font = DM(700, 34); escreve(g, quebra(g, x.l.nome, 420, 1)[0], px, py + p + 52, g.font, COR.ink, 'center'); escreve(g, fmt(x.nota), px, py + p + 108, CAP(52), COR.brasa, 'center'); }
    assinar(g, F.assina, d.titulo);
  });
}
const IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
let part;
function folhaPartilha(id, ano) { // id de uma visita sua, ou nada para o seu perfil
  const v = id && E.visitas.get(id), l = v && E.lugares.get(v.lugar); if (id && !l) return;
  part = { v, l, op: { texto: false, foto: true, formato: 'stories', qual: 0, ano, cartao: 'resumo' }, arq: null }; const dica = '<p class="mudo" id="dica-partilha"></p>', marca = (k, n) => `<label class="marca"><input type="checkbox" data-op="${k}"${part.op[k] ? ' checked' : ''}>${n}</label>`;
  abrirFolha('partilha', ano ? `Seu ${ano} à mesa` : id ? 'Compartilhar visita' : 'Compartilhar perfil', `${ano ? '<div class="abas formato" role="group" aria-label="Imagem"><button data-cartao="resumo" aria-pressed="true">Resumo do ano</button><button data-cartao="top" aria-pressed="false">Melhores</button></div>' : ''}<div class="abas formato" role="group" aria-label="Formato"><button data-formato="stories" aria-pressed="true">Stories</button><button data-formato="post" aria-pressed="false">Post</button></div>${IPHONE ? dica : ''}<div class="previa" id="previa" role="status">Montando a imagem…</div>
    ${v?.fotos?.length > 1 ? `<div class="escolha rolagem" role="group" aria-label="Qual foto">${v.fotos.map((f, i) => `<button data-qual="${i}" aria-pressed="${!i}" aria-label="Foto ${i + 1}">${imgFoto(f)}</button>`).join('')}</div>` : ''}${v && (v.texto || v.fotos?.length) ? `<div class="marcas">${v.fotos?.length ? marca('foto', 'Mostrar a foto') : ''}${v.texto ? marca('texto', 'Mostrar o comentário') : ''}</div>` : ''}${IPHONE ? '' : dica}`, '');
  montar();
}
async function montar() {
  const p = part, st = p.op.formato === 'stories'; $('#folha .pe').innerHTML = ''; p.vez = (p.vez || 0) + 1; const vez = p.vez; let b; try { b = p.v ? await cartazVisita(p.v, p.l, p.op) : p.op.ano ? await cartazAno(p.op) : await cartazPerfil(p.op); } catch { b = null; }
  if (part !== p || p.vez !== vez || folha !== 'partilha') return; if (!b) return $('#previa').textContent = 'Não consegui montar a imagem neste navegador.';
  p.arq = new File([b], `garfada-${p.op.formato}.jpg`, { type: 'image/jpeg' }); p.url && URL.revokeObjectURL(p.url); p.url = URL.createObjectURL(b);
  p.texto = p.v ? `${p.l.nome}${p.v.geral != null ? `: nota ${fmt(p.v.geral)}` : ''} no meu Garfada.` : p.op.ano ? `Meu ${p.op.ano} à mesa: ${resumoAno(p.op.ano).vs.length} visitas.` : 'Meu diário de restaurantes no Garfada.';
  $('#previa').innerHTML = `<img src="${p.url}" alt="${h(p.texto)}">`; const pode = navigator.canShare?.({ files: [p.arq] });
  // no iPhone o Stories vai pela galeria: a janela de compartilhar pode levar o endereço do site junto
  const link = p.v || p.op.ano ? '' : '<button data-faz="copiar-perfil">Copiar link</button>', manda = t => `<button${t === 'Outros apps' ? '' : ' class="forte"'} data-faz="mandar-cartaz">${t}</button>`;
  $('#dica-partilha').innerHTML = IPHONE ? st ? '<strong>1.</strong> Segure o dedo na imagem e toque em Salvar em Fotos.<br><strong>2.</strong> Toque em Abrir Instagram e escolha a foto no Stories.' : 'Para o Instagram, segure o dedo na imagem, toque em Salvar em Fotos e publique pela galeria.'
    : `${st ? pode ? 'Na janela que abrir, escolha o Stories do Instagram.' : 'Baixe a imagem e abra no Stories do Instagram.' : pode ? 'Na janela que abrir, escolha para onde mandar.' : 'Baixe a imagem para publicar.'} Vai só a imagem, sem link.`;
  $('#folha .pe').innerHTML = link + (IPHONE ? st ? `${pode ? manda('Outros apps') : ''}<button class="forte" data-faz="abre-insta">Abrir Instagram</button>` : pode ? manda('Enviar') : '' : `<button ${pode ? '' : 'class="forte" '}data-faz="baixar-cartaz">Baixar${pode ? '' : ' imagem'}</button>${pode ? manda(st ? 'Publicar' : 'Enviar') : ''}`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-formato],[data-qual],[data-cartao]'); if (!b || !part) return; const d = b.dataset; if (d.formato) part.op.formato = d.formato; else if (d.cartao) part.op.cartao = d.cartao; else { part.op.qual = +d.qual; part.op.foto = true; const c = $('[data-op=foto]'); if (c) c.checked = true; }
  b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); montar();
});
document.addEventListener('change', e => { const k = e.target.dataset?.op; if (k && part) { part.op[k] = e.target.checked; montar(); } });
const copiar = async t => { try { await navigator.clipboard.writeText(t); recado('Link copiado.'); } catch { recado('Não deu para copiar. Use o botão Compartilhar.'); } };
Object.assign(window.FAZ_NUVEM, {
  'partilhar-perfil': () => folhaPartilha(), 'partilhar-visita': () => { const v = [...E.visitas.values()].sort(porData).find(v => v.geral != null && E.lugares.has(v.lugar)); v && folhaPartilha(v.id); },
  // só o arquivo: com texto ou link junto, o Instagram do iPhone mostra o link na publicação
  'mandar-cartaz': async () => { try { await navigator.share({ files: [part.arq] }); } catch (e) { if (e.name !== 'AbortError') recado('Não deu para compartilhar. Baixe a imagem.'); } },
  'abre-insta': () => { location.href = 'instagram://story-camera'; setTimeout(() => document.hidden || recado('Se o Instagram não abriu, abra por fora e escolha a foto na galeria.'), 2500); },
  'baixar-cartaz': () => { const a = document.createElement('a'); a.href = part.url; a.download = part.arq.name; document.body.append(a); a.click(); a.remove(); }, 'copiar-perfil': () => copiar(LINK_PERFIL(Nuvem.eu)),
  'partilhar-amigo': () => mandarLink('Compartilhar perfil', `Veja o perfil de ${pessoa(Nuvem.vendo).nome} no Garfada.`, LINK_PERFIL(Nuvem.vendo), 'Quem abrir este link vê o nome e pode pedir amizade. As visitas continuam só para amigos aceitos.'),
  'desfazer-amizade': () => { const u = Nuvem.vendo; abrirFolha('desfazer', 'Desfazer amizade?', `<p>Você e ${h(pessoa(u).nome)} deixam de ver o diário um do outro.</p>`, `<button data-faz="fechar">Voltar</button><button class="forte" data-desfaz="${h(u)}">Desfazer</button>`); }
});
document.addEventListener('click', async e => {
  const d = e.target.closest('button')?.dataset; if (!d || !NUVEM) return;
  if (d.vista) { const v = vistas[d.vista]; v && folhaVista(v); } else if (d.modo) { modoPerfil = d.modo; desenhaPerfil(); } else if (d.partilha) folhaPartilha(d.partilha);
  else if (d.pede) { e.target.closest('button').disabled = true; try { await Nuvem.convidar(d.pede); recado('Pedido enviado.'); } catch (x) { recado(motivo(x)); telaPerfil(); } }
});

/* ---------- editar o seu perfil ---------- */
let ed = null, corte = null; // ed.foto e ed.capa: undefined = como está, null = tirar, { blob, url } = nova
const MEDIDA = { foto: [640, 640], capa: [1600, 800] };
const perfilMexido = () => !!ed && (!!corte || ed.foto !== undefined || ed.capa !== undefined || $('#p-nome').value.trim() !== Nuvem.perfil.nome || $('#p-bio').value.trim() !== (Nuvem.extra.bio || ''));
function folhaPerfil() {
  ed = {}; corte = null;
  abrirFolha('perfil', 'Editar perfil', `<div id="p-form"><div id="p-previa"></div><label class="campo">Nome<input id="p-nome" maxlength="60" autocomplete="name" value="${h(Nuvem.perfil.nome)}"></label>
    <label class="campo">Bio<textarea id="p-bio" maxlength="160" rows="3" placeholder="O que você mais gosta de comer?">${h(Nuvem.extra.bio || '')}</textarea><small class="mudo" id="p-conta"></small></label>
    <p class="mudo">Seus amigos veem a bio, a foto e a capa. Quem ainda não é amigo vê só o nome${Nuvem.perfil.foto ? ' e a foto da conta Google' : ''}.</p></div><div id="p-corte" hidden></div>`);
  pintarEdicao();
}
function pintarEdicao() {
  const x = Nuvem.extra, img = (k, c) => ed[k] ? `<img class="${c}" src="${ed[k].url}" alt="">` : ed[k] === undefined && x[k] ? imgFoto(x[k], `class="${c}" alt=""`) : '';
  const temFoto = ed.foto || ed.foto === undefined && (x.foto || Nuvem.perfil.foto), rst = img('foto', 'rosto') || (ed.foto === undefined ? rosto(Nuvem.eu) : `<span class="rosto">${h([...Nuvem.perfil.nome][0]?.toUpperCase() || '?')}</span>`), temCapa = ed.capa || ed.capa === undefined && x.capa;
  $('#p-previa').innerHTML = `<div class="p-capa">${img('capa', 'capa')}<div class="acoes fina">${temCapa ? '<button data-tirap="capa">Tirar</button>' : ''}<label class="botao">${temCapa ? 'Trocar capa' : 'Pôr capa'}<input type="file" accept="image/*" data-pimg="capa"></label></div></div><div class="p-foto">${rst}<div class="acoes fina"><label class="botao">${temFoto ? 'Trocar foto' : 'Pôr foto'}<input type="file" accept="image/*" data-pimg="foto"></label>${temFoto ? '<button class="texto" data-tirap="foto">Tirar</button>' : ''}</div></div>`;
  $('#p-conta').textContent = `${$('#p-bio').value.length} de 160`; pePerfil();
}
const pePerfil = () => { $('#folha .pe').innerHTML = corte ? '<button data-faz="larga-corte">Voltar</button><button class="forte" data-faz="usa-corte">Usar assim</button>' : '<button class="forte" data-faz="salvar-perfil">Salvar perfil</button>'; };
async function abrirCorte(k, arq) {
  const u = URL.createObjectURL(arq), i = new Image(), e0 = ed; try { i.src = u; await i.decode(); } catch { return recado('Não consegui abrir essa foto.'); } finally { URL.revokeObjectURL(u); }
  if (ed !== e0 || folha !== 'perfil') return; const e = Math.min(1, 2200 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, i.naturalWidth * e); c.height = Math.max(1, i.naturalHeight * e); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  const [w, z] = MEDIDA[k]; corte = { k, c, x: .5, y: .5, zoom: 1, dedos: new Map() };
  $('#p-form').hidden = true; $('#p-corte').hidden = false; $('#p-corte').innerHTML = `<canvas id="quadro" class="${k}" width="${w}" height="${z}" tabindex="0" role="img" aria-label="Arraste para escolher a parte que aparece"></canvas><label class="campo">Aproximar<input id="zoom" type="range" min="1" max="4" step=".01" value="1"></label><p class="mudo">Arraste a imagem para escolher a parte que aparece.</p>`;
  pePerfil(); riscaCorte(); $('#folha .corpo').scrollTop = 0; ligaQuadro($('#quadro'));
}
function riscaCorte() { // o quadro já está no tamanho final: o que se vê é o que fica salvo
  const q = $('#quadro'), { c } = corte, s = Math.max(q.width / c.width, q.height / c.height) * corte.zoom, mx = q.width / 2 / s / c.width, my = q.height / 2 / s / c.height, g = q.getContext('2d');
  corte.s = s; corte.x = Math.min(1 - mx, Math.max(mx, corte.x)); corte.y = Math.min(1 - my, Math.max(my, corte.y));
  g.fillStyle = '#fff'; g.fillRect(0, 0, q.width, q.height); g.imageSmoothingQuality = 'high'; g.drawImage(c, q.width / 2 - corte.x * c.width * s, q.height / 2 - corte.y * c.height * s, c.width * s, c.height * s);
}
function ligaQuadro(q) {
  const anda = (dx, dy) => { corte.x -= dx / corte.s / corte.c.width; corte.y -= dy / corte.s / corte.c.height; riscaCorte(); }, vao = () => { const [a, b] = [...corte.dedos.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  q.addEventListener('pointerdown', e => { q.setPointerCapture(e.pointerId); corte.dedos.set(e.pointerId, [e.clientX, e.clientY]); });
  q.addEventListener('pointermove', e => {
    const a = corte?.dedos.get(e.pointerId); if (!a) return; const n = corte.dedos.size, r = q.width / q.clientWidth, d0 = n === 2 && vao(); corte.dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (n === 2) { corte.zoom = Math.min(4, Math.max(1, corte.zoom * vao() / d0)); $('#zoom').value = corte.zoom; } anda((e.clientX - a[0]) * r / n, (e.clientY - a[1]) * r / n);
  });
  for (const t of ['pointerup', 'pointercancel']) q.addEventListener(t, e => corte?.dedos.delete(e.pointerId));
  q.addEventListener('keydown', e => { const p = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key]; if (p) { e.preventDefault(); anda(...p); } });
}
const largaCorte = () => { corte = null; $('#p-corte').hidden = true; $('#p-corte').innerHTML = ''; $('#p-form').hidden = false; pintarEdicao(); };
async function salvarPerfil() {
  const nome = $('#p-nome').value.trim(), bio = $('#p-bio').value.trim().replace(/\n{3,}/g, '\n\n'), velho = Nuvem.extra, b = $('[data-faz=salvar-perfil]'), e = ed; if (!nome) return recado('Falta o nome.');
  b.disabled = true; b.textContent = 'Salvando…'; const novas = [];
  try {
    const n = { nome: 'Perfil', bio, foto: velho.foto || '', capa: velho.capa || '' };
    for (const k of ['foto', 'capa']) if (e[k]) { n[k] = (await assets.upload(e[k].blob)).id; novas.push(n[k]); } else if (e[k] === null) n[k] = '';
    await gravar(() => Nuvem.guardarExtra(n)); Nuvem.extra = { ...Nuvem.extra, ...n }; novas.length = 0;
    for (const k of ['foto', 'capa']) if (velho[k] && velho[k] !== n[k]) assets.delete(velho[k]).catch(() => {});
    const p = { ...Nuvem.perfil, nome, ...(e.foto === null && { foto: '' }) }; if (p.nome !== Nuvem.perfil.nome || p.foto !== Nuvem.perfil.foto) { await Nuvem.escreve(Nuvem.fs.doc('usuarios/' + Nuvem.eu).set(p)); Nuvem.perfil = p; }
    $('#eu').innerHTML = rosto(Nuvem.eu); if (ed === e && folha === 'perfil') fecharFolha(); if (aba === 'voce') telaVoce(); recado('Perfil salvo.');
  } catch (x) { novas.forEach(id => assets.delete(id).catch(() => {})); if (b.isConnected) { b.disabled = false; b.textContent = 'Salvar perfil'; } recado(motivo(x)); }
}
Object.assign(window.FAZ_NUVEM, {
  'editar-perfil': folhaPerfil, 'salvar-perfil': salvarPerfil, 'larga-corte': largaCorte,
  'usa-corte': async () => { const { k } = corte, blob = await emJpeg($('#quadro'), .84); if (!corte) return; ed[k] = { blob, url: URL.createObjectURL(blob) }; largaCorte(); }
});
document.addEventListener('change', e => { const k = e.target.dataset?.pimg, f = e.target.files?.[0]; if (k && f) { e.target.value = ''; abrirCorte(k, f); } });
document.addEventListener('input', e => { if (e.target.id === 'zoom' && corte) { corte.zoom = +e.target.value; riscaCorte(); } else if (e.target.id === 'p-bio') $('#p-conta').textContent = `${e.target.value.length} de 160`; });
document.addEventListener('click', e => { const k = e.target.closest('[data-tirap]')?.dataset.tirap; if (k && ed) { ed[k] = null; pintarEdicao(); } });
