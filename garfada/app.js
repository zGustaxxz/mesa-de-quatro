const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const CATS = [['comida','Comida'],['atend','Atendimento'],['amb','Ambiente'],['preco','Custo-benefício'],['beb','Bebidas']];
const MES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const media = a => { a = a.filter(x => typeof x === 'number'); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; };
const hoje = () => diaLocal(new Date());
const dataLonga = d => { const [a, m, x] = (d || '').split('-'); return x ? `${+x} de ${MES[m - 1]} de ${a}` : 'sem data'; };
const reais = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: n % 1 ? 2 : 0 });

let db, assets, baixa, podeEditar = true, aba = 'diario', cidade = '', lista = 'fui', mapa, sel = null, form = null, folha = null;
const E = { lugares: new Map(), visitas: new Map(), cfg: {}, ok: { lugares: false, visitas: false, cfg: false } };

/* ---------- dados ---------- */
const visitasDe = id => [...E.visitas.values()].filter(v => v.lugar === id).sort(porData);
const porData = (a, b) => (b.data || '').localeCompare(a.data || '') || (b.criado || 0) - (a.criado || 0);
function resumo(l) {
  const vs = visitasDe(l.id), cats = {}; for (const [k] of CATS) cats[k] = media(vs.map(v => v.notas?.[k]));
  return { l, vs, cats, nota: media(vs.map(v => v.geral)), foto: vs.find(v => v.fotos?.length)?.fotos[0], ultima: vs[0]?.data || '' };
}
const espera = ms => new Promise(r => setTimeout(r, ms));
async function gravar(f) { // uma nova tentativa quando a falha é passageira
  for (let t = 0; ; t++) try { return await f(); } catch (e) { if (t > 3 || !/unavailable|resource.exhausted/.test(e?.code)) throw e; await espera(700 * 2 ** t + Math.random() * 400); }
}
async function salvar(col, id, { id: _, ...d }) {
  if (NUVEM && col === 'visitas') { const l = E.lugares.get(d.lugar); if (l) { d.l = resumoLugar(l); d.ch = norm(l.nome); } } // o feed dos amigos lê só a visita
  d = JSON.parse(JSON.stringify(d)); await gravar(() => db.doc(`${col}/${id}`).set(d)); if (col === 'lugares') E.lugares.set(id, { ...d, id });
}
const resumoLugar = ({ nome, end, lat, lng, tipo, maps }) => ({ nome, end: end || '', lat: lat ?? null, lng: lng ?? null, tipo: tipo ?? PF, maps: maps || '' });
const apagar = (col, id) => gravar(() => db.doc(`${col}/${id}`).delete());
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const motivo = e => e?.code === 'quota_exceeded' ? 'O espaço do diário acabou.' : /invalid_argument|permission-denied/.test(e?.code) ? 'Você não tem permissão para editar este diário.' : 'Não deu para salvar agora. Tente de novo.';
let relogio;
function recado(t, acao, f) {
  clearTimeout(relogio); const r = $('#recado'); r.innerHTML = `<span>${h(t)}</span>${acao ? `<button type="button">${h(acao)}</button>` : ''}`; r.hidden = false;
  if (acao) r.querySelector('button').onclick = () => { r.hidden = true; f(); };
  (folha ? $('#folha') : document.body).append(r); relogio = setTimeout(() => r.hidden = true, acao ? 8000 : 4500);
}
const lugarIgual = x => [...E.lugares.values()].find(l => (x.maps && l.maps === x.maps) || (norm(l.nome) === norm(x.nome) && (x.lat == null || l.lat == null || metros(x.lat, x.lng, l.lat, l.lng) < 200)));

/* ---------- telas ---------- */
const barras = (cats) => `<dl class="barras">${CATS.filter(([k]) => cats[k] != null).map(([k, n]) => `<div><dt>${n}</dt><dd class="trilho"><i style="width:${cats[k] * 10}%"></i></dd><dd>${fmt(cats[k])}</dd></div>`).join('')}</dl>`;
function telaDiario() {
  const el = $('#v-diario'); if (!E.ok.lugares || !E.ok.visitas) return;
  const vs = [...E.visitas.values()].filter(v => E.lugares.has(v.lugar)).sort(porData);
  if (!vs.length) {
    el.innerHTML = `<div class="toalha"><div class="posta"><div class="mesa">${GARFO}${prato(17)}${FACA}</div><div class="comanda"><h2>A mesa está posta</h2><p>Registre onde você comeu, dê as notas de 1 a 10 e veja tudo no mapa.</p>
      ${podeEditar ? `<label class="campo">Sua cidade<select id="cidade-inicio">${opcoesCidade()}</select></label>${NUVEM && !cidade ? '<button class="texto" style="justify-self:start" data-faz="achar-cidade">Usar minha localização</button>' : ''}<div class="acoes"><button class="forte" data-faz="novo">Registrar visita</button><button data-faz="importar">Trazer do Google Maps</button></div>` : ''}</div></div></div>`;
    return;
  }
  const u = vs.find(v => v.geral != null) || vs[0], lu = E.lugares.get(u.lugar); let mes = '';
  el.innerHTML = `<div class="toalha"><div class="posta"><button class="mesa" data-lugar="${h(lu.id)}" aria-label="Abrir ${h(lu.nome)}">${GARFO}${prato(lu.tipo, u.geral, u.fotos?.[0])}${FACA}</button>
    <div class="comanda"><p class="mudo">Última garfada, ${h(dataLonga(u.data))}</p><h2>${h(lu.nome)}</h2><div class="linha-nota"><b class="nota">${fmt(u.geral)}</b><span class="mudo">nota geral</span></div>${barras(u.notas || {})}<div class="acoes fina"><button data-lugar="${h(lu.id)}">Ver detalhes</button>${NUVEM ? `<button data-partilha="${h(u.id)}">Compartilhar</button>` : ''}</div></div></div></div>
    <div class="miolo estreito">${faixaDiario()}${vs.map(v => { const l = E.lugares.get(v.lugar), [a, m, d] = (v.data || '').split('-'), k = d ? `${MES[m - 1]} de ${a}` : 'Sem data'; let t = ''; if (k !== mes) { mes = k; t = `<h3 class="mes">${h(k[0].toUpperCase() + k.slice(1))}</h3>`; }
      return `${t}<button class="item" data-lugar="${h(l.id)}"><span class="dia"><b>${d ? +d : '–'}</b></span>${prato(l.tipo, v.geral, v.fotos?.[0])}<span><strong>${h(l.nome)}</strong><p>${h(v.prato || v.texto || TIPOS[l.tipo]?.[1] || '')}</p></span>${v.geral != null ? `<b class="nota">${fmt(v.geral)}</b>` : '<span class="falta">Dar nota</span>'}</button>`; }).join('')}</div>`;
}
function telaLugares() {
  if (!E.ok.lugares || !E.ok.visitas) return;
  const q = norm($('#busca-lugares').value), o = $('#ordem').value;
  let rs = [...E.lugares.values()].map(resumo).filter(r => lista === 'quero' ? r.l.quero : r.vs.length);
  const op = (id, ts, tudo) => { const s = $(id), v = ts.some(([k]) => String(k) === s.value) ? s.value : ''; s.innerHTML = `<option value="">${tudo}</option>${ts.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}`; s.value = v; s.hidden = ts.length < 2 && !v; s.classList.toggle('ligado', !!v); return v; };
  const tipo = op('#so-tipo', TIPOS.map(([, n], i) => [i, n]).filter(([i]) => rs.some(r => (r.l.tipo ?? PF) === i)).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')), 'Toda comida'), bom = op('#so-bom', bomDe(rs.flatMap(r => r.vs)), 'Bom para…');
  const total = rs.length; if (tipo) rs = rs.filter(r => String(r.l.tipo ?? PF) === tipo); if (bom) rs = rs.filter(r => r.vs.some(v => v.bom?.includes(bom))); if (q) rs = rs.filter(r => norm(r.l.nome + ' ' + r.l.end + ' ' + TIPOS[r.l.tipo]?.[1]).includes(q));
  const val = r => o === 'nota' ? r.nota : r.cats[o];
  rs.sort((a, b) => o === 'nome' ? 0 : o === 'data' ? b.ultima.localeCompare(a.ultima) : (val(b) ?? -1) - (val(a) ?? -1)); if (o === 'nome' || lista === 'quero') rs.sort((a, b) => a.l.nome.localeCompare(b.l.nome, 'pt-BR'));
  $$('[data-lista]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lista === lista)); $('#ordem').disabled = lista === 'quero';
  const n = r => o === 'nome' || o === 'data' ? r.nota : val(r);
  const posto = lista === 'fui' && !q && !tipo && !bom && o !== 'nome' && o !== 'data';
  $('#grade').innerHTML = rs.map((r, i) => celula(r, `data-lugar="${h(r.l.id)}"`, r.vs.length > 1 ? r.vs.length + ' visitas' : h(TIPOS[r.l.tipo]?.[1] || ''), n(r), posto && n(r) != null ? i + 1 : '')).join('')
    || `<p class="vazio">${total ? 'Nada com essa busca ou filtro.' : lista === 'quero' ? 'Nenhum lugar na lista. Toque num restaurante do mapa e escolha “Quero ir”.' : 'Os lugares que você avaliar aparecem aqui, do melhor para o pior.'}</p>`;
}
function telaVoce() {
  if (!E.ok.lugares || !E.ok.visitas) return;
  const vs = [...E.visitas.values()], rs = [...E.lugares.values()].map(resumo).filter(r => r.vs.length), g = media(vs.map(v => v.valor)), ano = hoje().slice(0, 4), d = destaques(rs, r => r.l.fav);
  $('#v-voce').innerHTML = `${cabeca(NUVEM ? Nuvem.eu : '', NUVEM ? Nuvem.perfil.nome : 'Seu perfil', NUVEM ? desdeQuando(Nuvem.perfil.criado) : '', vs.length ? [[vs.length, plural(vs.length, 'visita', 'visitas')], [rs.length, plural(rs.length, 'lugar', 'lugares')], [fmt(media(vs.map(v => v.geral))), 'nota média'], [vs.filter(v => v.data?.startsWith(ano)).length, `em ${ano}`], ...(g != null ? [[h(reais(Math.round(g))), 'por pessoa']] : [])] : null, NUVEM ? `${vs.length ? '<button class="forte" data-faz="partilhar-perfil">Compartilhar perfil</button>' : ''}<button data-faz="editar-perfil">Editar perfil</button><button data-faz="convidar">Convidar amigos</button>` : '')}
    <div class="miolo">${NUVEM ? anosCheios().slice(0, 3).map(faixaAno).join('') : ''}${quatro(d, r => `data-lugar="${h(r.l.id)}"`, d.titulo !== 'Favoritos' ? '<p class="mudo">Para escolher seus 4 favoritos, abra um lugar e toque em Favoritar.</p>' : '')}${vs.length ? estatisticas(vs, v => E.lugares.get(v.lugar)?.tipo) : ''}
    <div class="google"><h2>Google Maps</h2><p>Traga suas avaliações, listas salvas e a linha do tempo, que mostra os lugares onde você parou. Depois leve suas notas de volta como um mapa seu.</p>
    <div class="acoes">${podeEditar ? '<button class="forte" data-faz="importar">Trazer do Google Maps</button>' : ''}${baixa && vs.length ? '<button data-faz="exportar">Levar notas para o Google Maps</button>' : ''}</div>
    ${baixa && vs.length ? '<details><summary>Como abrir as notas no Google Maps</summary><ol><li>Baixe o arquivo no botão acima.</li><li>No computador, abra <a href="https://www.google.com/mymaps" target="_blank" rel="noopener">google.com/mymaps</a>, crie um mapa e toque em Importar.</li><li>Escolha Latitude e Longitude como posição e Nome como título.</li><li>O mapa fica na sua conta e abre também no app do Google Maps, entre os seus mapas.</li></ol></details>' : ''}</div>
    ${podeEditar ? `<label class="campo" style="max-width:320px">Sua cidade<select id="cidade-voce">${opcoesCidade()}</select></label>` : ''}${NUVEM ? telaConta() : ''}</div>`;
}
const opcoesCidade = () => { const op = l => `<option value="${l[0]}"${l[0] === cidade ? ' selected' : ''}>${l[1]}</option>`, sub = (r, n) => `<optgroup label="${n}">${LOCAIS.filter(l => l[2] === r).map(op).join('')}</optgroup>`;
  return `<option value="">Escolha</option>${sub('porto-alegre', 'Grande Porto Alegre')}${sub('serra-gaucha', 'Serra Gaúcha')}<optgroup label="Outras capitais">${LOCAIS.filter(l => l[0] === l[2] && !/^(porto-alegre|serra-gaucha)$/.test(l[0])).map(op).join('')}</optgroup>`; };
// onde a pessoa está, só enquanto a página está aberta
let aqui = null;
const origem = () => aqui && cidadeDe(aqui.lat, aqui.lng) === regiao(cidade) ? [aqui.lat, aqui.lng] : local(cidade)?.[3];
const distancia = l => aqui && l.lat != null ? (m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : m < 1e5 ? (m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km' : '')(metros(aqui.lat, aqui.lng, l.lat, l.lng)) : '';
async function trocarCidade(id, guardar) {
  if (guardar && podeEditar && db && id && id !== E.cfg.cidade) gravar(() => db.doc('config/app').set({ ...E.cfg, cidade: id })).catch(e => recado(motivo(e)));
  cidade = id; ['cidade-mapa', 'cidade-voce', 'cidade-inicio'].forEach(k => { const s = document.getElementById(k); if (s) s.value = id; });
  if (mapa) { mapa.setView(local(id)?.[3] || [-15, -52], id ? 14 : 11); ligarMapa(); }
}

/* ---------- mapa ---------- */
const mb = n => (n / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
async function ligarMapa() {
  const av = $('#aviso-mapa'), id = cidade; if (!id) { av.textContent = 'Escolha a cidade para ver as ruas.'; return mapa.cidade(''); }
  av.textContent = 'Carregando o mapa…';
  try { await mapa.cidade(regiao(id), n => { if (id === cidade) av.textContent = `Carregando o mapa: ${mb(n)} MB`; }); if (id === cidade) dicaMapa(); }
  catch { if (id === cidade) { av.innerHTML = 'O mapa não carregou. <button class="texto" data-faz="religar">Tentar de novo</button>'; } }
}
const dicaMapa = () => { $('#aviso-mapa').textContent = LUG[regiao(cidade)] && mapa.getZoom() < 16 ? 'Aproxime para ver os restaurantes.' : ''; };
function telaMapa() {
  if (!mapa) {
    $('#cidade-mapa').innerHTML = opcoesCidade();
    mapa = novoMapa($('#mapa'), regiao(cidade), local(cidade)?.[3] || [-15, -52], cidade ? 14 : 11); mapa.pinos = L.layerGroup().addTo(mapa);
    mapa.on('zoomend', dicaMapa); mapa.on('click', e => {
      const p = mapa.latLngToContainerPoint(e.latlng); let b, bd = 18;
      if (mapa.getZoom() >= 16) for (const l of LUG[regiao(cidade)] || []) { if (Math.abs(l.lat - e.latlng.lat) > .002) continue; const d = mapa.latLngToContainerPoint([l.lat, l.lng]).distanceTo(p); if (d < bd) { bd = d; b = l; } }
      const { lat, lng } = e.latlng, id = cidadeDe(lat, lng);
      cartao(b ? lugarIgual(b) || b : podeEditar && $('#cartao').hidden && mapa.getZoom() >= 16 ? { novo: true, nome: '', tipo: PF, maps: '', lat: +lat.toFixed(6), lng: +lng.toFixed(6), end: ruaEm(id, lat, lng) } : null);
    });
    ligarMapa();
  }
  mapa.invalidateSize(); mapa.pinos.clearLayers(); if (NUVEM && mapa.verAmigos) pinosAmigos();
  for (const r of [...E.lugares.values()].map(resumo)) {
    if (r.l.lat == null || (!r.vs.length && !r.l.quero)) continue; const t = r.vs.length ? 36 : 28;
    L.marker([r.l.lat, r.l.lng], { title: r.l.nome, alt: r.l.nome, riseOnHover: true, zIndexOffset: Math.round((r.nota || 0) * 100), icon: L.divIcon({ className: 'pino' + (r.vs.length ? '' : ' quero'), html: `<span>${r.nota != null ? fmt(r.nota) : ''}</span>`, iconSize: [t, t], iconAnchor: [t / 2, t * 1.2] }) }).on('click', () => cartao(r.l)).addTo(mapa.pinos);
  }
}
function cartao(l) {
  const c = $('#cartao'); sel = l; c.hidden = !l; mapa?.marca?.remove(); if (!l) return; const r = l.id ? resumo(l) : null;
  if (l.novo) { mapa.marca = L.circleMarker([l.lat, l.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#2b1113', fillOpacity: 1, interactive: false }).addTo(mapa);
    return c.innerHTML = `${prato(PF)}<div><h3>Falta um lugar aqui?</h3><small class="mudo">${h(l.end || 'Ponto marcado no mapa')}</small></div><button class="fechar" data-faz="fecha-cartao" aria-label="Fechar">×</button><div class="acoes"><button class="forte" data-faz="novo-aqui">Adicionar lugar neste ponto</button></div>`; }
  c.innerHTML = `${prato(l.tipo, r?.nota, r?.foto)}<div><h3>${h(l.nome)}</h3><small class="mudo">${h(l.end || TIPOS[l.tipo]?.[1])}</small>${l.dito ? `<small><strong>${h(l.dito)}</strong></small>` : ''}</div><button class="fechar" data-faz="fecha-cartao" aria-label="Fechar">×</button><div class="acoes">
    ${podeEditar ? '<button class="forte" data-faz="visita-sel">Registrar visita</button>' : ''}${r ? `<button data-lugar="${h(l.id)}">Abrir</button>` : podeEditar ? '<button data-faz="quero-sel">Quero ir</button>' : ''}<a class="botao" target="_blank" rel="noopener" href="${h(linkMaps(l))}">Google Maps</a></div>`;
}

/* ---------- folhas ---------- */
function abrirFolha(nome, titulo, corpo, pe = '') {
  folha = nome; const d = $('#folha'), av = $('#recado'); av.hidden = true; document.body.append(av);
  d.innerHTML = `<div class="topo"><h2 id="folha-titulo" tabindex="-1" autofocus>${h(titulo)}</h2><button class="fechar" data-faz="fechar" aria-label="Fechar">×</button></div><div class="corpo">${corpo}</div><div class="pe">${pe}</div>`;
  if (!d.open) d.showModal();
}
let mini;
function fecharFolha() { mini?.remove(); mini = null; folha = null; form = null; document.activeElement?.blur(); document.documentElement.classList.remove('teclado'); document.body.append($('#recado')); if ($('#folha').open) $('#folha').close(); }
const sujo = () => folha === 'perfil' && perfilMexido() || folha === 'visita' && form && JSON.stringify(form.v) !== form.antes || form?.novas?.length;
function tentarFechar() {
  if (!sujo()) return fecharFolha();
  $('#folha .pe').innerHTML = '<span class="mudo">Descartar o que você preencheu?</span><button data-faz="descartar">Descartar</button><button class="forte" data-faz="continuar">Continuar</button>';
}
$('#folha').addEventListener('cancel', e => { e.preventDefault(); tentarFechar(); });

function folhaBusca(q = '') {
  abrirFolha('busca', 'Onde você comeu?', `<input id="busca" type="search" autocomplete="off" placeholder="Nome, rua ou link do Google Maps" aria-label="Nome, rua ou link do Google Maps" value="${h(q)}"><div class="onde"><select id="cidade-busca" aria-label="Cidade">${opcoesCidade()}</select>${NUVEM ? '<button data-faz="perto">Perto de mim</button>' : ''}</div><div class="achados" id="achados"></div>`);
  $('#busca').focus(); buscar(); if (NUVEM && !q) pertoSozinho();
}
let achados = [];
const linhaAchado = (l, i, dir = '') => `<button data-achado="${i}">${prato(l.tipo ?? PF)}<span><strong>${h(l.nome)}</strong><small>${h(l.end || '')}</small></span><span class="mudo">${dir}</span></button>`;
// 0,8 nome igual, 1 começa com, 2 contém, 3 endereço ou tipo, 4 parecido (um erro de digitação por palavra)
function achar(base, q, ts) {
  const r = base.filter(l => ts.every(t => l.t.includes(' ' + t))).map(l => [l.n === q ? .8 : l.n.startsWith(q) ? 1 : ts.every(t => (' ' + l.n).includes(' ' + t)) ? 2 : 3, l]);
  return r.length || q.length < 4 ? r : base.filter(l => { const ps = l.t.split(' '); return ts.every(t => ps.some(p => p.startsWith(t) || t.length > 3 && quase(t, p))); }).map(l => [4, l]);
}
function quase(a, b) { // no máximo uma letra trocada, a mais, a menos ou invertida
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
// lista por distância, quando a pessoa já deixou o navegador dizer onde está
function cruPerto() {
  const ls = aqui && LUG[cidadeDe(aqui.lat, aqui.lng)]; if (!ls || cidadeDe(aqui.lat, aqui.lng) !== regiao(cidade)) return false;
  const p = ls.map(l => [metros(aqui.lat, aqui.lng, l.lat, l.lng), l]).filter(a => a[0] < 1500).sort((a, b) => a[0] - b[0]).slice(0, 30); if (!p.length) return false;
  achados = p.map(a => lugarIgual(a[1]) || a[1]); $('#achados').innerHTML = `<h3 class="mes">Perto de você</h3>` + achados.map((l, i) => linhaAchado(l, i, distancia(p[i][1]))).join(''); return true;
}
async function buscar() {
  const cru = $('#busca').value.trim(), el = $('#achados'), link = lerLink(cru); achados = [];
  if (link) {
    const id = link.lat != null ? cidadeDe(link.lat, link.lng) : ''; if (id) await carregarLugares(id).catch(() => {}); if ($('#busca')?.value.trim() !== cru) return;
    const n = norm(link.nome), l = n && link.lat != null && LUG[id]?.find(x => metros(x.lat, x.lng, link.lat, link.lng) < 150 && (x.n.includes(n) || n.includes(x.n)));
    const x = { nome: '', end: l?.end || '', tipo: l?.tipo ?? PF, ...link }; achados = [x.nome && lugarIgual(x) || x];
    el.innerHTML = link.nome ? linhaAchado(achados[0], 0) : `<p>${link.lat != null ? 'Peguei a posição exata.' : 'Guardei o link exato, mas o link curto do Google não traz o nome.'} Como se chama o lugar?</p><div class="par" style="margin-top:12px"><input id="nome-link" aria-label="Nome do lugar" placeholder="Nome do lugar"><button class="forte" data-achado="0">Continuar</button></div>`;
    return;
  }
  const q = norm(cru), ts = q.split(' ').filter(Boolean), meus = [...E.lugares.values()].filter(l => ts.every(t => norm(l.nome + ' ' + l.end).includes(t))).slice(0, q ? 6 : 8);
  const rg = regiao(cidade); if (rg && !LUG[rg]) { el.innerHTML = '<p class="mudo">Carregando os restaurantes da cidade…</p>'; const c = cidade; try { await carregarLugares(rg); } catch { recado('A lista da cidade não carregou.'); } if ($('#busca')?.value.trim() !== cru || c !== cidade) return; }
  if (!q && cruPerto()) return;
  const o = origem(), nota = (l, c) => c + Math.min(l.lat == null || !o ? 1 : metros(...o, l.lat, l.lng) / 20000, 1) * .9 + l.i / 1e7;
  const base = (q ? achar(LUG[rg] || [], q, ts) : []).map(([c, l]) => [nota(l, c), l]).sort((a, b) => a[0] - b[0]).slice(0, 30).map(a => a[1]).filter(l => !meus.some(m => norm(m.nome) === l.n && m.lat != null && metros(m.lat, m.lng, l.lat, l.lng) < 200));
  achados = [...meus, ...base];
  el.innerHTML = achados.map((l, i) => linhaAchado(l, i, l.id ? (l.quero && !visitasDe(l.id).length ? 'Quero ir' : fmt(resumo(l).nota)) : distancia(l))).join('') + (q ? `<button data-faz="criar">${prato(PF)}<span><strong>Adicionar “${h(cru)}”</strong><small>Não está na lista? Marque a rua no mapa.</small></span></button>` : meus.length ? '' : `<p class="mudo">${cidade ? 'Digite o nome, a rua ou o tipo de comida. Também dá para colar o link que o Google Maps dá em Compartilhar.' : 'Escolha a cidade para buscar entre os restaurantes dela.'}</p>`);
}

const visitaNova = l => ({ lugar: l.id || '', data: hoje(), notas: {}, geral: null, manual: false, prato: '', texto: '', valor: null, com: '', fotos: [] });
function folhaVisita(l, v) {
  form = { l: { ...l }, v: v ? { ...visitaNova(l), ...JSON.parse(JSON.stringify(v)) } : visitaNova(l), novas: [], tiradas: [], dataMexida: !!v }; form.antes = JSON.stringify(form.v); pintarVisita();
}
const regua = (k, n, v, extra = '') => `<div class="regua"><div class="rot"><span>${n}</span>${extra}<output id="o-${k}">${fmt(v)}</output><button type="button" class="limpa" data-limpa="${k}" aria-label="Limpar ${n}"${v == null || (k === 'geral' && !form.v.manual) ? ' style="visibility:hidden"' : ''}>×</button></div><div class="dez" data-regua="${k}" role="slider" tabindex="0" aria-label="${n}" aria-valuemin="1" aria-valuemax="10" aria-valuenow="${v ?? ''}" aria-valuetext="${v == null ? 'sem nota' : fmt(v)}">${[...Array(10)].map((_, i) => `<i class="${v != null && i < Math.round(v) ? 'on' : ''}">${i + 1}</i>`).join('')}</div></div>`;
function pintarVisita() {
  const { l, v } = form;
  abrirFolha('visita', v.id ? 'Editar visita' : 'Nova visita', `<div class="ficha">${prato(l.tipo, geralDe())}<div><h3>${h(l.nome)}</h3><small class="mudo">${h(l.end || TIPOS[l.tipo]?.[1])}</small></div></div>
    <div class="geral">${regua('geral', 'Nota geral', geralDe())}<small class="mudo" id="dica-geral"></small></div>
    ${CATS.map(([k, n]) => regua(k, n, v.notas[k])).join('')}
    <div class="par"><label class="campo">Quando<input id="f-data" type="date" value="${h(v.data)}"></label><label class="campo">Valor por pessoa (R$)<input id="f-valor" inputmode="decimal" value="${v.valor != null ? h(String(v.valor).replace('.', ',')) : ''}"></label></div>
    <label class="campo">O que você pediu<input id="f-prato" maxlength="200" value="${h(v.prato)}"></label>
    <label class="campo">Comentário<textarea id="f-texto" maxlength="5000">${h(v.texto)}</textarea></label>
    <label class="campo">Com quem<input id="f-com" maxlength="200" value="${h(v.com)}"></label>
    ${escolheBom(v)}
    ${assets ? '<div class="fotos" id="fotos"></div>' : ''}`, `${v.id ? '<button class="texto" data-faz="apagar-visita">Apagar</button><span class="mudo"></span>' : ''}<button class="forte" id="salvar" data-faz="salvar">Salvar visita</button>`);
  dicaGeral(); pintarFotos();
}
const geralDe = () => form.v.manual ? form.v.geral : (m => m == null ? null : Math.round(m * 10) / 10)(media(CATS.map(([k]) => form.v.notas[k])));
function dicaGeral() { const m = media(CATS.map(([k]) => form.v.notas[k])); $('#dica-geral').textContent = form.v.manual ? (m != null ? `Escolhida por você. A média das categorias é ${fmt(m)}.` : 'Escolhida por você.') : 'É a média das categorias. Toque na régua para mudar.'; }
function darNota(k, n) {
  if (k === 'geral') { form.v.manual = n != null; form.v.geral = n; } else if (n == null) delete form.v.notas[k]; else form.v.notas[k] = n;
  for (const x of [k, 'geral']) { const v = x === 'geral' ? geralDe() : form.v.notas[x], r = $(`[data-regua=${x}]`); r.querySelectorAll('i').forEach((c, i) => c.classList.toggle('on', v != null && i < Math.round(v))); r.setAttribute('aria-valuenow', v ?? ''); r.setAttribute('aria-valuetext', v == null ? 'sem nota' : fmt(v)); $('#o-' + x).textContent = fmt(v); $(`[data-limpa=${x}]`).style.visibility = v == null || (x === 'geral' && !form.v.manual) ? 'hidden' : ''; }
  $('#folha .ficha .prato').outerHTML = prato(form.l.tipo, geralDe()); dicaGeral();
}
function pintarFotos() {
  const el = $('#fotos'); if (!el) return; const n = form.v.fotos.length + form.novas.length;
  el.innerHTML = form.v.fotos.map((f, i) => `<button type="button" class="tira" data-tira="${i}" aria-label="Tirar foto">${imgFoto(f)}</button>`).join('') + form.novas.map((f, i) => `<button type="button" class="tira" data-tira-nova="${i}" aria-label="Tirar foto"><img src="${f.url}" alt=""></button>`).join('') + (n < 6 ? '<label class="mais">Pôr foto<input id="f-foto" type="file" accept="image/*" multiple></label>' : '');
}
async function encolher(f) {
  const u = URL.createObjectURL(f), i = new Image(); try { i.src = u; await i.decode(); } finally { URL.revokeObjectURL(u); }
  const lado = NUVEM ? 1300 : 1400, e = Math.min(1, lado / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * e; c.height = i.naturalHeight * e; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return emJpeg(c, NUVEM ? .76 : .84);
}
async function emJpeg(c, q) { // o banco aceita até 900 KB por foto
  const jpg = q => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('foto')), 'image/jpeg', q));
  let b = await jpg(q); while (NUVEM && b.size > 8e5 && q > .3) b = await jpg(q -= .15); return b;
}
async function garantirLugar(l, extra = {}) {
  if (l.id && E.lugares.has(l.id)) { if (Object.keys(extra).some(k => l[k] !== extra[k])) await salvar('lugares', l.id, { ...E.lugares.get(l.id), ...extra }); return l.id; }
  const id = l.id || novoId(); await salvar('lugares', id, { nome: l.nome, end: l.end || '', lat: l.lat ?? null, lng: l.lng ?? null, tipo: l.tipo ?? PF, maps: l.maps || '', quero: false, criado: Date.now(), ...extra }); return id;
}
async function salvarVisita() {
  const b = $('#salvar'), f = form, v = f.v; if (b.disabled) return;
  if (geralDe() == null && !v.texto && !v.prato && !f.novas.length && !v.fotos.length) return recado('Dê pelo menos uma nota.');
  const geral = geralDe(); b.disabled = true; b.textContent = 'Salvando…';
  try {
    while (f.novas.length) { const r = await assets.upload(f.novas[0].blob); URL.revokeObjectURL(f.novas[0].url); v.fotos.push(r.id); f.novas.shift(); }
    f.l.id = v.lugar = await garantirLugar(f.l, { quero: false });
    const id = v.id || novoId(); if (!v.id && !f.dataMexida) v.data = hoje();
    await salvar('visitas', id, { ...v, geral, criado: v.criado || Date.now() });
    f.tiradas.forEach(x => assets.delete(x).catch(() => {}));
    if (form === f) fecharFolha(); if (NUVEM) recado('Visita salva.', 'Compartilhar', () => folhaPartilha(id)); else recado('Visita salva.');
  } catch (e) { b.disabled = false; b.textContent = 'Salvar visita'; if (form === f) pintarFotos(); recado(e?.code ? motivo(e) : 'Não deu para salvar. Tente de novo.'); }
}
function folhaLugar(id) {
  const l = E.lugares.get(id); if (!l) return fecharFolha(); const r = resumo(l), fotos = r.vs.flatMap(v => v.fotos || []);
  abrirFolha('lugar', l.nome, `<div class="ficha">${prato(l.tipo, r.nota, r.foto)}<div><div class="linha-nota"><b class="nota">${fmt(r.nota)}</b><span class="mudo">${r.vs.length ? (r.vs.length > 1 ? `média de ${r.vs.length} visitas` : 'nota geral') : 'ainda não visitado'}</span></div><p class="mudo">${h([TIPOS[l.tipo]?.[1], l.end].filter(Boolean).join(', '))}</p></div></div>
    ${Object.values(r.cats).some(x => x != null) ? barras(r.cats) : ''}
    <div class="acoes"><a class="botao" target="_blank" rel="noopener" href="${h(linkMaps(l))}">Abrir no Google Maps</a>${l.lat != null ? '<button data-faz="ver-mapa">Ver no mapa</button>' : ''}${podeEditar ? `<button data-faz="quero-lugar">${l.quero ? 'Tirar de quero ir' : 'Quero ir'}</button>${r.vs.length ? `<button data-faz="fav-lugar" aria-pressed="${!!l.fav}">${l.fav ? '★ Favorito' : '☆ Favoritar'}</button>` : ''}<button data-faz="editar-lugar">Editar lugar</button>` : ''}</div>
    ${fichas(bomDe(r.vs))}<div id="amigos-aqui"></div>
    ${fotos.length ? `<div class="album">${fotos.map(f => `${imgFoto(f, `alt="Foto em ${h(l.nome)}"`)}`).join('')}</div>` : ''}
    ${r.vs.map(v => `<div class="visita"><div class="linha-nota"><b class="nota" style="font-size:30px">${fmt(v.geral)}</b><strong>${h(dataLonga(v.data))}</strong></div>${v.prato ? `<p><strong>Pediu:</strong> ${h(v.prato)}</p>` : ''}${v.texto ? `<p class="texto-livre">${h(v.texto)}</p>` : ''}${r.vs.length > 1 ? barras(v.notas || {}) : ''}<p class="mudo">${h([v.valor != null && reais(v.valor) + ' por pessoa', v.com && 'com ' + v.com].filter(Boolean).join(', '))}</p>${NUVEM && curtidores(v.id) ? `<p class="mudo curtidores">${curtidores(v.id)}</p>` : ''}${podeEditar ? `<div class="acoes"><button data-edita="${h(v.id)}">${v.geral == null ? 'Dar nota' : 'Editar visita'}</button>${NUVEM ? `<button data-partilha="${h(v.id)}">Compartilhar</button>${botaoFalar(Nuvem.eu, v.id)}` : ''}</div>` : ''}</div>`).join('')}`,
    podeEditar ? '<button class="forte" data-faz="visita-lugar">Registrar visita</button>' : ''); form = { lugar: id }; if (NUVEM) amigosAqui(l);
}
function folhaEditar(l, depois) {
  mini?.remove(); mini = null; const c = (l.lat != null && cidadeDe(l.lat, l.lng)) || regiao(cidade), tem = l.lat != null, ini = tem ? [l.lat, l.lng] : origem() || local(c)?.[3];
  abrirFolha('editar', l.id ? 'Editar lugar' : 'Novo lugar', `<label class="campo">Nome<input id="e-nome" maxlength="80" value="${h(l.nome)}"></label><label class="campo">Tipo<select id="e-tipo">${TIPOS.map(([, n], i) => `<option value="${i}"${i === (l.tipo ?? PF) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="campo">Endereço<input id="e-end" maxlength="140" value="${h(l.end)}" placeholder="Rua e número"></label><label class="campo">Link do Google Maps<input id="e-maps" value="${h(l.maps)}" placeholder="Cole o link de Compartilhar"></label>
    <div class="campo">Posição<div class="acoes"><button type="button" data-faz="achar-rua">Achar a rua</button>${NUVEM ? '<button type="button" data-faz="estou-aqui">Estou no lugar</button>' : ''}</div><small class="mudo">Depois arraste o mapa até o pino ficar na porta.</small><div class="alvo"><div id="mini"></div></div></div>`,
    `${l.id ? '<button class="texto" data-faz="apagar-lugar">Apagar lugar</button><span class="mudo"></span>' : ''}<button class="forte" data-faz="salvar-lugar">${depois ? 'Continuar' : 'Salvar lugar'}</button>`);
  form = { e: l, depois, pos: tem ? [l.lat, l.lng] : null };
  mini = novoMapa($('#mini'), c, ini || [-15, -52], tem || (aqui && ini) ? 17 : 14); const f = form; f.rg = c; f.ruaMinha = !l.end;
  mini.on('dragend zoomend', () => fixar(f)); mini.cidade(c).catch(() => recado('O mapa não carregou.'));
}
// o pino manda: enquanto a pessoa não escreve o endereço, ele acompanha a rua
function fixar(f) { const p = mini.getCenter(); f.pos = [p.lat, p.lng]; const e = $('#e-end'); if (e && f.ruaMinha && mini.getZoom() > 15) e.value = ruaEm(f.rg, p.lat, p.lng); }
async function salvarLugar() {
  const f = form, nome = $('#e-nome').value.trim(), m = $('#e-maps').value.trim(), g = lerLink(m); if (!nome) return recado('Falta o nome do lugar.');
  if (m && !g?.maps) return recado('Esse link não parece ser do Google Maps.');
  const novoLink = g?.maps !== f.e.maps && g?.lat != null, l = { ...f.e, nome, tipo: +$('#e-tipo').value, end: $('#e-end').value.trim(), maps: g?.maps || '', lat: novoLink ? g.lat : f.pos ? +f.pos[0].toFixed(6) : null, lng: novoLink ? g.lng : f.pos ? +f.pos[1].toFixed(6) : null };
  if (f.depois) { mini?.remove(); mini = null; return f.depois(l); }
  try { await salvar('lugares', l.id, l); mini?.remove(); mini = null; if (NUVEM) for (const v of visitasDe(l.id)) await salvar('visitas', v.id, v); folhaLugar(l.id); recado('Lugar salvo.'); } catch (e) { recado(motivo(e)); }
}
async function apagarComVolta(ls, vs, msg) {
  fecharFolha(); try { for (const v of vs) await apagar('visitas', v.id); for (const l of ls) await apagar('lugares', l.id); } catch (e) { return recado(motivo(e)); }
  const fim = setTimeout(() => vs.flatMap(v => v.fotos || []).forEach(f => assets?.delete(f).catch(() => {})), 9000);
  limparFalas(vs); recado(msg, 'Desfazer', async () => { clearTimeout(fim); try { for (const l of ls) await salvar('lugares', l.id, l); for (const v of vs) await salvar('visitas', v.id, v); } catch (e) { recado(motivo(e)); } });
}

/* ---------- Google: trazer e levar ---------- */
let trazidos = [];
function folhaImportar() {
  abrirFolha('importar', 'Trazer do Google Maps', `<label class="arquivo"><span>Escolher arquivo</span><small class="mudo">.zip, .json ou .csv do Google</small><input id="arquivo" type="file" accept=".zip,.json,.csv,application/zip,application/json,text/csv" multiple></label>
    <p>O arquivo é lido aqui no aparelho. Só entra no diário o que você marcar.</p>
    <details open><summary>Onde estive (linha do tempo)</summary><ol><li>Android: Configurações, Localização, Serviços de localização, Linha do tempo, Exportar dados.</li><li>iPhone: no Google Maps, sua foto, Configurações, Conteúdo pessoal, Exportar dados da linha do tempo.</li><li>Escolha o arquivo aqui. Eu cruzo cada parada com os restaurantes por perto.</li></ol></details>
    <details><summary>Minhas avaliações e lugares salvos</summary><ol><li>Abra <a href="https://takeout.google.com" target="_blank" rel="noopener">takeout.google.com</a> e desmarque tudo.</li><li>Marque “Maps (seus lugares)” e “Salvos”.</li><li>O Google manda um .zip por e-mail. Escolha o .zip aqui, sem abrir.</li></ol></details>
    <details><summary>Só um lugar</summary><p>No Google Maps, toque em Compartilhar e copie o link. Aqui, toque em Registrar e cole na busca.</p></details>`);
}
async function receber(files) {
  if (!files.length) return; const c = $('#folha .corpo'); c.innerHTML = '<p class="vazio">Lendo o arquivo…</p>'; await espera(30);
  const { itens, ruins } = await lerArquivos(files); await cruzar(itens, regiao(cidade)); if (folha !== 'importar') return;
  const viu = new Set(); trazidos = itens.filter(i => {
    if (i.k === 'parada' && !i.perto.length) return false;
    const k = [i.k, i.maps || norm(i.nome), i.lat?.toFixed(4), i.data].join(); if (viu.has(k)) return false; viu.add(k);
    const l = i.k !== 'parada' && lugarIgual(i); if (l && (i.k === 'salvo' || visitasDe(l.id).some(v => v.data === i.data))) return false;
    if (i.k === 'parada' && i.perto.some(p => { const m = lugarIgual(p); return m && visitasDe(m.id).some(v => v.data === i.data); })) return false; return true;
  }).sort((a, b) => b.comida - a.comida || (b.data || '').localeCompare(a.data || ''));
  trazidos.forEach(i => i.on = i.comida && i.k !== 'parada'); trazidos.vis = 80;
  if (!trazidos.length) { folhaImportar(); return recado(ruins ? 'Não reconheci esse arquivo. Use o .zip, .json ou .csv do Google.' : itens.length ? 'Nada novo: tudo já está no diário ou longe dos restaurantes que conheço.' : 'O arquivo não tem lugares.'); }
  pintarTrazidos();
}
function pintarTrazidos() {
  const T = trazidos, n = k => T.filter(i => i.k === k).length, partes = [[n('avaliacao'), 'avaliação', 'avaliações'], [n('salvo'), 'lugar salvo', 'lugares salvos'], [n('parada'), 'parada perto de restaurante', 'paradas perto de restaurantes']].filter(a => a[0]).map(a => `${a[0]} ${a[0] > 1 ? a[2] : a[1]}`).join(', ');
  const y = $('#folha .corpo').scrollTop;
  $('#folha .corpo').innerHTML = `<p>Achei ${partes}. Marque o que entra no diário.${n('parada') ? ' Nas paradas, confira qual era o restaurante; a nota você dá depois.' : ''}${n('avaliacao') ? ' As estrelas viram nota de 1 a 10 (4 estrelas = 8), com a data da avaliação.' : ''}</p><div class="acoes"><button data-faz="marca-todos">Marcar todos</button><button data-faz="marca-nenhum">Desmarcar todos</button></div>
    <div class="importa">${T.slice(0, T.vis).map((i, k) => `<label><input type="checkbox" id="t-${k}" data-t="${k}"${i.on ? ' checked' : ''}><span>${i.k === 'parada' ? `<strong>${h(dataLonga(i.data))}, ${h(i.hora)}</strong> <small class="mudo">${i.min} min</small><select data-perto="${k}" aria-label="Qual restaurante">${i.perto.map((l, p) => `<option value="${p}"${p === (i.esc || 0) ? ' selected' : ''}>${h(l.nome)}</option>`).join('')}</select>` : `<strong>${h(i.nome)}</strong><br><small class="mudo">${h(i.k === 'salvo' ? 'Quero ir' : dataLonga(i.data))}${i.lat == null ? ', sem posição no mapa' : ''}</small>`}</span><b class="nota">${i.geral != null ? fmt(i.geral) : ''}</b></label>`).join('')}</div>${T.length > T.vis ? `<button data-faz="mais-trazidos">Mostrar mais ${Math.min(80, T.length - T.vis)}</button>` : ''}`;
  $('#folha .corpo').scrollTop = y; contarTrazidos();
}
const contarTrazidos = () => { const n = trazidos.filter(i => i.on).length; $('#folha .pe').innerHTML = `<button class="forte" id="trazer" data-faz="trazer"${n ? '' : ' disabled'}>Trazer ${n} para o diário</button>`; };
async function trazer() {
  const fila = trazidos.filter(i => i.on), b = $('#trazer'); b.disabled = true; let n = 0; const feitos = [];
  try {
    for (const i of fila) {
      const p = i.k === 'parada' ? i.perto[i.esc || 0] : i, ja = lugarIgual(p) || feitos.find(l => (p.maps && l.maps === p.maps) || (norm(l.nome) === norm(p.nome) && (l.lat == null || p.lat == null || metros(l.lat, l.lng, p.lat, p.lng) < 200)));
      let id = ja?.id; if (!id) { const l = { nome: p.nome, end: p.end || '', lat: p.lat ?? null, lng: p.lng ?? null, tipo: p.tipo ?? PF, maps: p.maps || '', quero: i.k === 'salvo', criado: Date.now(), id: novoId() }; await salvar('lugares', l.id, l); id = l.id; feitos.push(l); }
      if (i.k !== 'salvo') await salvar('visitas', novoId(), { ...visitaNova({ id }), data: i.data || '', notas: i.notas || {}, geral: i.geral ?? null, manual: i.geral != null, texto: i.texto || '', criado: Date.now() });
      i.on = false; i.feito = true; b.textContent = `Trazendo ${++n} de ${fila.length}`;
    }
    trazidos = []; fecharFolha(); recado(`${n} ${n > 1 ? 'itens entraram' : 'item entrou'} no diário.`); location.hash = fila.every(i => i.k === 'salvo') ? '#lugares' : '#diario';
  } catch (e) { trazidos = Object.assign(trazidos.filter(i => !i.feito), { vis: 80 }); fila.forEach(i => { if (!i.feito) i.on = true; }); if (folha === 'importar') pintarTrazidos(); recado(`${n} entraram. ${motivo(e)}`); }
}
async function exportar() {
  const rs = [...E.lugares.values()].map(resumo).filter(r => r.vs.length || r.l.quero);
  const dados = csv([['Nome', 'Nota geral', ...CATS.map(c => c[1]), 'Visitas', 'Última visita', 'Comentário', 'Tipo', 'Endereço', 'Latitude', 'Longitude', 'Google Maps'], ...rs.map(r => [r.l.nome, r.nota == null ? (r.l.quero ? 'Quero ir' : '') : +r.nota.toFixed(1), ...CATS.map(([k]) => r.cats[k] == null ? '' : +r.cats[k].toFixed(1)), r.vs.length, r.ultima, r.vs.find(v => v.texto)?.texto || '', TIPOS[r.l.tipo]?.[1], r.l.end, r.l.lat ?? '', r.l.lng ?? '', linkMaps(r.l)])]);
  try { await baixa.save({ filename: 'garfada-google-maps.csv', data: dados }); recado('Arquivo salvo. Agora importe no Google My Maps.'); } catch (e) { if (e?.code !== 'declined') recado(e?.code === 'host_unavailable' ? 'Este app não salva arquivos. Abra a página num navegador.' : 'Não deu para salvar o arquivo.'); }
}

/* ---------- ações ---------- */
const lugarSel = () => E.lugares.get(form?.lugar);
const FAZ = {
  novo: () => folhaBusca(), importar: folhaImportar, exportar, religar: ligarMapa, fechar: tentarFechar, descartar: fecharFolha, salvar: salvarVisita, 'salvar-lugar': salvarLugar, trazer,
  continuar: () => { if (folha === 'perfil') return pePerfil(); const y = $('#folha .corpo').scrollTop; pintarVisita(); $('#folha .corpo').scrollTop = y; }, 'fecha-cartao': () => cartao(null), 'visita-sel': () => folhaVisita(sel),
  'quero-sel': async () => { try { const id = await garantirLugar(sel, { quero: true }); cartao(E.lugares.get(id) || null); recado('Entrou na lista “Quero ir”.'); } catch (e) { recado(motivo(e)); } },
  'visita-lugar': () => folhaVisita(lugarSel()), 'editar-lugar': () => folhaEditar(lugarSel()),
  'quero-lugar': async () => { const l = lugarSel(); try { const n = { ...l, quero: !l.quero }; await salvar('lugares', l.id, n); E.lugares.set(l.id, n); if (folha === 'lugar') folhaLugar(l.id); } catch (e) { recado(motivo(e)); } },
  'fav-lugar': async () => { const l = lugarSel(); if (!l.fav && [...E.lugares.values()].filter(x => x.fav).length >= 4) return recado('Você já tem 4 favoritos. Tire um deles primeiro.'); try { await salvar('lugares', l.id, { ...l, fav: !l.fav }); if (folha === 'lugar') folhaLugar(l.id); recado(l.fav ? 'Saiu dos favoritos.' : 'Agora aparece no topo do seu perfil.'); } catch (e) { recado(motivo(e)); } },
  'ver-mapa': () => { const l = lugarSel(), c = cidadeDe(l.lat, l.lng); fecharFolha(); location.hash = '#mapa'; ir('mapa'); if (c && c !== regiao(cidade)) { trocarCidade(localDe(l.lat, l.lng)); } mapa.setView([l.lat, l.lng], 17); cartao(l); },
  'apagar-visita': () => apagarComVolta([], [E.visitas.get(form.v.id)], 'Visita apagada.'), 'apagar-lugar': () => { const l = form.e; apagarComVolta([E.lugares.get(l.id)], visitasDe(l.id), 'Lugar apagado.'); },
  'novo-aqui': () => { const { novo, ...l } = sel; cartao(null); folhaEditar(l, x => folhaVisita(x)); },
  'achar-rua': async () => { const t = $('#e-end').value.trim(), f = form; if (!t) return recado('Escreva a rua no endereço primeiro.'); await carregarRuas(f.rg).catch(() => {}); if (form !== f || !mini) return; const c = mini.getCenter(), r = acharRua(f.rg, t, origem() || [c.lat, c.lng]); if (!r) return recado('Não achei essa rua. Arraste o mapa até o lugar.'); f.ruaMinha = false; mini.setView([r.lat, r.lng], 17); fixar(f); recado(`Achei: ${r.nome}. Ajuste o pino.`); },
  criar: () => folhaEditar({ nome: $('#busca').value.trim(), tipo: PF, end: '', maps: '' }, l => folhaVisita(l)),
  'marca-todos': () => { trazidos.forEach(i => i.on = true); pintarTrazidos(); }, 'marca-nenhum': () => { trazidos.forEach(i => i.on = false); pintarTrazidos(); }, 'mais-trazidos': () => { trazidos.vis += 80; pintarTrazidos(); }
};
Object.assign(FAZ, window.FAZ_NUVEM);
document.addEventListener('click', e => {
  const t = e.target.closest('button,[data-faz]'); if (!t || t.disabled) return; const d = t.dataset;
  if (t.id === 'novo') { if (db) folhaBusca(); else recado('O diário ainda não abriu.'); }
  else if (d.faz) FAZ[d.faz]?.(); else if (d.lugar) folhaLugar(d.lugar); else if (d.lista) { lista = d.lista; telaLugares(); }
  else if (d.achado) { const l = achados[d.achado]; if (!l) return; const n = $('#nome-link'); if (n) { l.nome = n.value.trim().slice(0, 80); if (!l.nome) return recado('Falta o nome do lugar.'); const j = lugarIgual(l); return j || l.lat != null ? folhaVisita(j || l) : folhaEditar(l, x => folhaVisita(x)); } folhaVisita(l); }
  else if (d.edita) { const v = E.visitas.get(d.edita); folhaVisita(E.lugares.get(v.lugar), v); } else if (d.limpa) darNota(d.limpa, null);
  else if (d.tira) { form.tiradas.push(...form.v.fotos.splice(d.tira, 1)); pintarFotos(); } else if (d.tiraNova) { URL.revokeObjectURL(form.novas.splice(d.tiraNova, 1)[0].url); pintarFotos(); }
});
let arrasta;
const notaEm = (r, x) => { const b = r.getBoundingClientRect(); return Math.max(1, Math.min(10, Math.ceil((x - b.left) / b.width * 10))); };
document.addEventListener('pointerdown', e => { const r = e.target.closest?.('.dez'); if (r) arrasta = { r, x: e.clientX, y: e.clientY }; });
document.addEventListener('pointermove', e => { if (arrasta && (arrasta.on ||= Math.abs(e.clientX - arrasta.x) > 6)) darNota(arrasta.r.dataset.regua, notaEm(arrasta.r, e.clientX)); });
document.addEventListener('pointerup', e => { if (arrasta && folha === 'visita') { if (Math.abs(e.clientY - arrasta.y) < 24 || arrasta.on) darNota(arrasta.r.dataset.regua, notaEm(arrasta.r, e.clientX)); } arrasta = null; });
document.addEventListener('pointercancel', () => arrasta = null);
document.addEventListener('keydown', e => { const r = e.target.closest?.('.dez'); if (!r) return; const k = r.dataset.regua, v = k === 'geral' ? geralDe() : form.v.notas[k], n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (n) { e.preventDefault(); darNota(k, v == null ? 5 : Math.max(1, Math.min(10, Math.round(v) + n))); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); darNota(k, e.key === 'End' ? 10 : 1); } else if (e.key === 'Delete' || e.key === 'Backspace') darNota(k, null); });
let adia;
document.addEventListener('input', e => {
  const i = e.target.id;
  if (i === 'e-end' && form) form.ruaMinha = !e.target.value.trim(); else if (i === 'busca') { clearTimeout(adia); adia = setTimeout(() => $('#busca') && buscar(), 130); } else if (i === 'busca-lugares') telaLugares();
  else if (folha === 'visita' && form) { const v = form.v, x = e.target.value; if (i === 'f-data') { v.data = x; form.dataMexida = true; } if (i === 'f-prato') v.prato = x; if (i === 'f-texto') v.texto = x; if (i === 'f-com') v.com = x; if (i === 'f-valor') { const n = parseFloat(x.replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')); v.valor = isFinite(n) ? n : null; } }
});
document.addEventListener('change', async e => {
  const t = e.target, i = t.id;
  if (i === 'ordem' || i === 'so-tipo' || i === 'so-bom') telaLugares(); else if (/^cidade-/.test(i)) { await trocarCidade(t.value, true); if (i === 'cidade-busca') buscar(); }
  else if (i === 'arquivo') receber([...t.files]); else if (t.dataset.t) { trazidos[t.dataset.t].on = t.checked; contarTrazidos(); }
  else if (t.dataset.perto) { const k = t.dataset.perto; trazidos[k].esc = +t.value; trazidos[k].on = true; $('#t-' + k).checked = true; contarTrazidos(); }
  else if (i === 'f-foto') { const f = form; for (const x of [...t.files].slice(0, 6 - f.v.fotos.length - f.novas.length)) try { const b = await encolher(x); f.novas.push({ blob: b, url: URL.createObjectURL(b) }); } catch { recado('Não consegui abrir essa foto.'); } if (form === f) pintarFotos(); }
});

/* ---------- início ---------- */
const TELAS = { diario: telaDiario, lugares: telaLugares, mapa: telaMapa, voce: telaVoce, ...(NUVEM && { amigos: () => telaAmigos(), perfil: () => telaPerfil() }) };
function ir(a) { const u = NUVEM && /^u\/(\w{6,128})$/.exec(a)?.[1]; if (u) { Nuvem.vendo = u; a = u === Nuvem.eu ? 'voce' : 'perfil'; } else if (a === 'perfil') a = 'amigos'; aba = TELAS[a] && !document.body.classList.contains('fora') ? a : 'diario'; for (const k in TELAS) $('#v-' + k).hidden = k !== aba; $$('nav a, #eu').forEach(x => x.hash === '#' + (aba === 'perfil' ? 'amigos' : aba) ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')); TELAS[aba](); }
addEventListener('hashchange', () => { ir(location.hash.slice(1)); $('main').scrollTop = 0; });
let pede; const redesenha = () => { cancelAnimationFrame(pede); pede = requestAnimationFrame(() => { if (aba === 'perfil') desenhaPerfil(); else if (aba !== 'amigos') TELAS[aba](); if (sel?.id && !$('#cartao').hidden) cartao(E.lugares.get(sel.id)); }); };
const semDados = t => { if (!E.ok.lugares || !E.ok.visitas) $('#v-diario').innerHTML = `<p class="vazio">${t}</p>`; };
async function abrir(volta) {
  if (NUVEM && !await portaria()) return;
  ir(location.hash.slice(1));
  const claude = window.claude, usa = n => NUVEM ? Nuvem.usa(n) : claude?.use ? claude.use(n).catch(() => null) : null, tempo = setTimeout(() => semDados('O diário está demorando para responder. Ele abre assim que a conexão voltar.'), 10000);
  const [d, u, a, b] = await Promise.all([usa('db'), usa('user'), usa('assets'), usa('downloads')]); db = d; assets = a; baixa = b;
  if (!db) { clearTimeout(tempo); $('#novo').hidden = true; return semDados('Entre na sua conta do Claude para abrir o diário.'); }
  podeEditar = (await u?.canEdit?.()) ?? true; $('#novo').hidden = !podeEditar;
  const morreu = () => { clearTimeout(tempo); semDados('Não consegui abrir o diário. Recarregue a página.'); recado('A conexão com o diário caiu. Recarregue a página.'); };
  for (const c of ['lugares', 'visitas']) db.collection(c).onSnapshot(s => {
    if (s.metadata?.fromCache && s.empty) return; E[c] = new Map(s.docs.map(x => [x.id, { ...x.data(), id: x.id }])); E.ok[c] = true; if (NUVEM && c === 'lugares') { Nuvem.extra = E.lugares.get('perfil') || {}; E.lugares.delete('perfil'); $('#eu').innerHTML = rosto(Nuvem.eu); } if (E.ok.lugares && E.ok.visitas) clearTimeout(tempo); redesenha();
  }, morreu);
  db.doc('config/app').onSnapshot(s => { E.cfg = s.exists ? { ...s.data() } : {}; if (!cidade && E.cfg.cidade) trocarCidade(E.cfg.cidade); }, () => {});
  if (volta?.v) { form = { ...volta, novas: [], tiradas: volta.tiradas || [] }; pintarVisita(); recado('Seu rascunho voltou.'); }
}
// teclado do celular: a folha acompanha a parte visível da tela
const vista = window.visualViewport;
function acomodar() {
  const r = document.documentElement, t = !!folha && vista.scale < 1.05 && r.clientHeight - vista.height > 120;
  r.style.setProperty('--alto', vista.height + 'px'); r.style.setProperty('--topo', vista.offsetTop + 'px');
  if (t === r.classList.contains('teclado')) return;
  r.classList.toggle('teclado', t); const f = document.activeElement;
  if (t && f?.closest('.corpo')) requestAnimationFrame(() => f.scrollIntoView({ block: 'center' }));
}
if (vista) for (const e of ['resize', 'scroll']) vista.addEventListener(e, acomodar);
const quente = window.claude?.hot;
quente?.snapshot?.(() => folha === 'visita' && form?.v ? { l: form.l, v: form.v, antes: form.antes, tiradas: form.tiradas, dataMexida: form.dataMexida } : {});
quente?.ready ? quente.ready(abrir) : abrir(quente?.data);
