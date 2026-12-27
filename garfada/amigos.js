// Telas que só existem no site público: entrada, amigos e conta.
const ERRO_ENTRADA = { 'auth/invalid-credential': 'E-mail ou senha não conferem.', 'auth/wrong-password': 'E-mail ou senha não conferem.', 'auth/user-not-found': 'E-mail ou senha não conferem.', 'auth/email-already-in-use': 'Esse e-mail já tem conta. Toque em “Já tenho conta”.', 'auth/weak-password': 'A senha precisa de pelo menos 6 caracteres.', 'auth/invalid-email': 'Confira o e-mail.', 'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere pop-ups ou use e-mail e senha.', 'auth/network-request-failed': 'Sem conexão. Tente de novo.', 'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.', 'auth/operation-not-allowed': 'Esse jeito de entrar ainda não foi ativado.', 'auth/unauthorized-domain': 'Este endereço ainda não foi liberado no Firebase.', 'auth/operation-not-supported-in-this-environment': 'Este navegador não abre o Google. Use e-mail e senha.' };
const erroEntrada = e => /popup-closed|cancelled-popup/.test(e?.code) ? '' : ERRO_ENTRADA[e?.code] || 'Não deu para entrar. Tente de novo.';
let modoEntrada = 'criar', nomeNovo = '';
const guarda = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
function telaEntrada(aviso = '') {
  const criar = modoEntrada === 'criar', mail = $('#x-email')?.value || '';
  $('#v-diario').innerHTML = `<div class="toalha"><div class="posta"><div class="mesa">${GARFO}${prato(17)}${FACA}</div><div class="comanda"><h2>${criar ? 'Puxe uma cadeira' : 'Bom te ver de volta'}</h2><p>${guarda('garfada-convite') ? 'Um amigo chamou você. ' : /^#u\//.test(location.hash) ? 'Entre para ver o perfil que mandaram para você. ' : ''}Avalie os restaurantes que você visita e veja as notas dos amigos.</p>
    <button class="forte" data-faz="google">Entrar com Google</button>
    <form id="entrada">${criar ? '<label class="campo">Seu nome<input id="x-nome" autocomplete="name" maxlength="60" required></label>' : ''}<label class="campo">E-mail<input id="x-email" type="email" autocomplete="email" required value="${h(mail)}"></label><label class="campo">Senha<input id="x-senha" type="password" autocomplete="${criar ? 'new-password' : 'current-password'}" minlength="6" required></label>
    <p class="erro" role="alert">${h(aviso)}</p><button id="x-vai">${criar ? 'Criar conta' : 'Entrar'}</button></form>
    <div class="acoes"><button class="texto" data-faz="troca-entrada">${criar ? 'Já tenho conta' : 'Criar conta'}</button>${criar ? '' : '<button class="texto" data-faz="esqueci">Esqueci a senha</button>'}</div></div></div></div>`;
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'entrada') return; e.preventDefault(); const b = $('#x-vai'), m = $('#x-email').value.trim(), s = $('#x-senha').value; b.disabled = true;
  try { if (modoEntrada === 'criar') { nomeNovo = $('#x-nome').value; await Nuvem.auth.createUserWithEmailAndPassword(m, s); } else await Nuvem.auth.signInWithEmailAndPassword(m, s); }
  catch (x) { b.disabled = false; $('.erro').textContent = erroEntrada(x); }
});
// devolve quando a pessoa entrou; até lá mostra a tela de entrada
async function portaria() {
  const c = new URLSearchParams(location.search).get('convite'); if (c && /^\w{6,128}$/.test(c)) guarda('garfada-convite', c);
  if (location.search) history.replaceState(null, '', location.pathname + location.hash);
  document.body.classList.add('nuvem', 'fora');
  $('meta[name=viewport]').content = 'width=device-width,initial-scale=1,viewport-fit=cover';
  document.head.insertAdjacentHTML('beforeend', '<meta name="apple-mobile-web-app-title" content="Garfada"><link rel="manifest" href="app.webmanifest"><link rel="icon" href="icone.png"><link rel="apple-touch-icon" href="icone.png"><meta name="theme-color" content="#d4261c">');
  try { await Nuvem.ligar(); } catch (e) { $('#v-diario').innerHTML = `<p class="vazio">${e?.code === 'sem-config' ? 'O Garfada ainda está sendo montado. Volte daqui a pouco.' : 'O Garfada não carregou. Confira a conexão e recarregue a página.'}</p>`; return false; }
  Nuvem.pedirEntrada = () => { if (!$('#entrada')) telaEntrada(); };
  const u = await Nuvem.entrou(); $('#v-diario').innerHTML = '<p class="vazio">Abrindo seu diário…</p>';
  try { await Nuvem.preparar(u, nomeNovo); } catch { $('#v-diario').innerHTML = '<p class="vazio">Não consegui abrir sua conta. Confira a conexão e recarregue a página.</p>'; return false; }
  document.body.classList.remove('fora'); $('#eu').innerHTML = rosto(Nuvem.eu); Nuvem.ouvirAmigos(() => { Nuvem.ouvirExtras?.(() => { bolinha(); if (aba === 'amigos' && !folha) telaAmigos(); }); feed.em = 0; visto.em = 0; bolinha(); if (aba === 'amigos') telaAmigos(); else if (aba === 'perfil') telaPerfil(); }); ouvirFalas(); atenderConvite(); return true;
}
async function atenderConvite() {
  const c = guarda('garfada-convite'); if (!c) return; guarda('garfada-convite', null); if (c === Nuvem.eu) return;
  const p = await Nuvem.verPerfil(c); if (!p) return recado('Esse convite não vale mais.');
  try { const r = await Nuvem.convidar(c); recado(r === 'pedido' ? `Pedido enviado para ${p.nome}.` : `Você e ${p.nome} são amigos.`); } catch { recado('Não deu para enviar o pedido de amizade.'); }
}
const pessoa = u => u === Nuvem.eu ? Nuvem.perfil : Nuvem.perfis.get(u) || { nome: 'Alguém', foto: '' };
const rosto = u => { const p = pessoa(u), x = Nuvem.extraDe(u).foto; return x ? imgFoto(x, 'class="rosto" alt=""') : /^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(p.foto) ? `<img class="rosto" src="${h(p.foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="rosto" aria-hidden="true">${h([...p.nome][0]?.toUpperCase() || '?')}</span>`; };
const pedidosAmizade = () => [...Nuvem.amizades].filter(([, a]) => !a.aceita && a.para === Nuvem.eu);
const bolinha = () => $('nav a[href="#amigos"]').classList.toggle('novidade', pedidosAmizade().length + naoVistas() + falasNovas() > 0);

let feed = Object.assign([], { em: 0 }), vistas = [];
const notinhas = n => { const c = CATS.filter(([k]) => n[k] != null); return c.length ? `<ul class="notinhas">${c.map(([k, t]) => `<li>${t} <b>${fmt(n[k])}</b></li>`).join('')}</ul>` : ''; };
// serve para uma visita de amigo ou só para um lugar que ele quer conhecer
const cartaoVisita = (v, quem) => { const k = vistas.push(v) - 1, l = v.l || {}, dia = v.data != null ? `<small class="mudo">${h(dataLonga(v.data))}</small>` : ''; return `<article class="visita amiga">${quem ? `<button class="quem" data-amigo="${h(v.uid)}">${rosto(v.uid)}<span><strong>${h(pessoa(v.uid).nome)}</strong>${dia}</span></button>` : ''}
  <div class="ficha">${prato(l.tipo, v.geral, v.fotos?.[0])}<div><h3>${h(l.nome)}</h3><small class="mudo">${h(lugarCidade(l))}</small>${quem ? '' : dia}</div>${v.geral != null ? `<b class="nota">${fmt(v.geral)}</b>` : ''}</div>
  ${v.prato ? `<p><strong>Pediu:</strong> ${h(v.prato)}</p>` : ''}${v.texto ? `<p class="texto-livre">${h(v.texto)}</p>` : ''}${notinhas(v.notas || {})}${v.fotos?.length > 1 ? `<div class="album">${v.fotos.map(f => imgFoto(f)).join('')}</div>` : ''}${fichas(bomDe([v]))}
  ${v.id && v.uid ? `<p class="mudo curtidores" data-curtidores="${h(v.id)}">${curtidores(v.id)}</p>${ultimasFalas(v.uid, v.id)}` : ''}
  <div class="acoes fina">${v.id && v.uid ? botaoCurtir(v.id) + botaoFalar(v.uid, v.id) : ''}<button data-quero="${k}">Quero ir</button><button data-fui="${k}">Também fui</button><a class="botao" target="_blank" rel="noopener" href="${h(linkMaps(l))}">Maps</a></div></article>`; };
let buscando; // uma busca por vez, válida por dois minutos
function trazerFeed() {
  if (feed.em && Date.now() - feed.em < 12e4) return Promise.resolve(feed);
  return buscando ||= trazerFalas(Nuvem.amigos()).then(() => Promise.all(Nuvem.amigos().map(u => Nuvem.visitasDoAmigo(u, q => q.orderBy('data', 'desc').limit(25)).catch(() => [])))).then(rs => feed = Object.assign(rs.flat().filter(v => v.l).sort(porData), { em: Date.now() })).finally(() => buscando = null);
}
// lugares que os amigos avaliaram, com a nota de cada um
const dosAmigos = () => agrupar(feed).filter(r => r.nota != null).map(r => { const q = new Map(); r.vs.forEach(v => { if (v.geral != null && !q.has(v.uid)) q.set(v.uid, v.geral); }); return { ...r, nota: media([...q.values()]), dito: [...q].map(([u, n]) => `${pessoa(u).nome.split(' ')[0]} deu ${fmt(n)}`).join(', ') }; });
async function telaAmigos() {
  const el = $('#v-amigos'), am = Nuvem.amigos(), ped = pedidosAmizade(), env = [...Nuvem.amizades].filter(([, a]) => !a.aceita && a.de === Nuvem.eu);
  const topo = `${ped.map(([u]) => `<div class="pedido">${rosto(u)}<span><strong>${h(pessoa(u).nome)}</strong> quer trocar diários com você.</span><div class="acoes"><button class="forte" data-aceita="${h(u)}">Aceitar</button><button data-recusa="${h(u)}">Recusar</button></div></div>`).join('')}
    <div class="turma">${am.map(u => `<button data-amigo="${h(u)}">${rosto(u)}${h(pessoa(u).nome.split(' ')[0])}</button>`).join('')}<button data-faz="convidar"><span class="rosto mais" aria-hidden="true">+</span>Convidar</button></div>
    ${env.length ? `<p class="mudo">Esperando resposta: ${env.map(([u]) => h(pessoa(u).nome)).join(', ')}.</p>` : ''}`;
  const pinta = meio => { const y = $('main').scrollTop; el.innerHTML = `<div class="miolo">${topo}${atividade()}${meio}</div>`; $('main').scrollTop = y; };
  if (!am.length) return pinta('<div class="vazio"><h2>Mesa para mais um</h2><p style="margin:10px 0 18px">Mande seu convite. Quando a pessoa criar a conta e você aceitar, as visitas dela aparecem aqui.</p><button class="forte" data-faz="convidar">Convidar amigos</button></div>');
  const desenha = () => { vistas = []; const bons = dosAmigos().filter(r => r.nota >= 7.5 && !visitasDe(lugarIgual(r.l)?.id).length).sort(porNota).slice(0, 12);
    pinta(feed.length ? `${bons.length ? `<section class="bloco"><h2>Os amigos recomendam</h2><p class="mudo">Bem avaliados por eles e que você ainda não visitou.</p><div class="fila rolagem">${bons.map(r => celula(r, `data-vista="${vistas.push(r.vs[0]) - 1}"`, h(r.dito))).join('')}</div></section>` : ''}<h2>Últimas visitas</h2><div class="mural">${feed.slice(0, 40).map(v => cartaoVisita(v, true)).join('')}</div>` : '<p class="vazio">Seus amigos ainda não registraram nenhuma visita.</p>'); };
  if (feed.em) desenha(); else pinta('<p class="vazio">Buscando as visitas dos amigos…</p>');
  const em = feed.em; await trazerFeed(); if (feed.em !== em && aba === 'amigos') desenha();
}
async function pinosAmigos(enquadra) {
  await trazerFeed(); if (!mapa?.verAmigos || aba !== 'mapa') return; mapa.amigos.clearLayers();
  for (const r of dosAmigos()) if (r.l.lat != null && !visitasDe(lugarIgual(r.l)?.id).length) L.marker([r.l.lat, r.l.lng], { title: r.l.nome, alt: r.l.nome, icon: L.divIcon({ className: 'pino amigo', html: `<span>${fmt(r.nota)}</span>`, iconSize: [34, 34], iconAnchor: [17, 41] }) }).on('click', () => cartao({ ...(lugarIgual(r.l) || r.l), dito: r.dito })).addTo(mapa.amigos);
  const ps = mapa.amigos.getLayers().map(m => m.getLatLng()).filter(p => cidadeDe(p.lat, p.lng) === regiao(cidade)); if (enquadra && ps.length && !ps.some(p => mapa.getBounds().contains(p))) mapa.fitBounds(L.latLngBounds(ps), { padding: [60, 60], maxZoom: 15 });
}
async function amigosAqui(l) {
  const am = Nuvem.amigos(); if (!am.length) return;
  const rs = (await Promise.all(am.map(u => Nuvem.visitasDoAmigo(u, q => q.where('ch', '==', norm(l.nome)).limit(20)).catch(() => [])))).map(vs => vs.filter(v => l.lat == null || v.l?.lat == null || metros(l.lat, l.lng, v.l.lat, v.l.lng) < 200)).filter(vs => vs.length);
  const el = $('#amigos-aqui'); if (!el || form?.lugar !== l.id || !rs.length) return;
  el.innerHTML = `<h3>Seus amigos aqui</h3><dl class="barras">${rs.map(vs => { const n = media(vs.map(v => v.geral)); return `<div><dt>${h(pessoa(vs[0].uid).nome.split(' ')[0])}</dt><dd class="trilho"><i style="width:${(n || 0) * 10}%"></i></dd><dd>${fmt(n)}</dd></div>`; }).join('')}</dl>`;
}
// aba esquecida aberta no celular segue no código antigo: ao voltar para ela, confere e recarrega
const VERSAO = +/\?v=(\d+)/.exec(document.currentScript?.src || '')?.[1] || 0; let conferido = 0;
async function novaVersao() { const t = await (await fetch(location.pathname, { cache: 'reload' })).text(); return +/amigos\.js\?v=(\d+)/.exec(t)?.[1] || 0; }
async function conferirVersao() {
  if (!NUVEM || document.hidden || Date.now() - conferido < 6e4) return; conferido = Date.now();
  try { const v = await novaVersao(); if (v > VERSAO && !folha && !document.hidden && guarda('garfada-versao') !== String(v)) { guarda('garfada-versao', String(v)); location.reload(); } } catch { /* sem internet: tenta na próxima volta */ }
}
if (NUVEM) { document.addEventListener('visibilitychange', conferirVersao); addEventListener('pageshow', conferirVersao); }
const telaConta = () => `<div class="google conta"><h2>Sua conta</h2><p>Seus amigos aceitos veem suas visitas, notas, comentários, fotos, valores, curtidas e com quem você foi. Mais ninguém.</p><div class="acoes"><button data-faz="atualizar">Atualizar o app</button><button data-faz="sair">Sair</button><button class="texto" data-faz="excluir-conta">Excluir conta</button></div><small class="mudo">Versão ${VERSAO}</small></div>`;
const LINK_CONVITE = () => `${location.origin}${location.pathname}?convite=${Nuvem.eu}`;
Object.assign(window.FAZ_NUVEM = {}, {
  google: async () => { try { await Nuvem.auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); } catch (e) { const el = $('.erro'); if (el) el.textContent = erroEntrada(e); } },
  'troca-entrada': () => { modoEntrada = modoEntrada === 'criar' ? 'entrar' : 'criar'; telaEntrada(); },
  esqueci: async () => { const m = $('#x-email').value.trim(); if (!m) return $('.erro').textContent = 'Escreva seu e-mail acima e toque de novo.'; try { await Nuvem.auth.sendPasswordResetEmail(m); $('.erro').textContent = 'Se houver conta com esse e-mail, o link para trocar a senha chega em instantes.'; } catch (e) { $('.erro').textContent = erroEntrada(e); } },
  convidar: async () => {
    mandarLink('Convidar amigos', 'Bora comparar notas de restaurante no Garfada?', LINK_CONVITE(), 'Quem abrir este link e criar a conta manda um pedido para você. É só aceitar.');
  },
  'copiar-link': async () => { const c = $('#link-convite'); try { await navigator.clipboard.writeText(c.value); recado('Link copiado.'); } catch { c.select(); recado('Copie o link selecionado.'); } },
  atualizar: async () => { recado('Atualizando…'); try { await novaVersao(); location.reload(); } catch { recado('Sem conexão agora. Tente de novo.'); } },
  sair: () => Nuvem.sair(),
  'excluir-conta': () => abrirFolha('excluir', 'Excluir sua conta?', '<p>Apaga de vez suas visitas, lugares, fotos e amizades. Não dá para desfazer.</p>', '<button data-faz="fechar">Voltar</button><button class="forte" data-faz="excluir-tudo">Excluir tudo</button>'),
  'excluir-tudo': async () => {
    if (Date.now() - new Date(Nuvem.auth.currentUser.metadata.lastSignInTime) > 24e4) return recado('Por segurança, saia, entre de novo e repita em até 4 minutos.');
    const b = $('[data-faz=excluir-tudo]'); b.disabled = true; b.textContent = 'Excluindo…'; try { await Nuvem.excluir(); } catch { b.disabled = false; b.textContent = 'Excluir tudo'; recado('Não deu para excluir tudo. Tente de novo.'); } },
  'onde-estou': () => gps(p => { if (p.c && p.c !== regiao(cidade)) trocarCidade(localDe(p.lat, p.lng), !cidade); mapa.setView([p.lat, p.lng], 17); mapa.eu?.remove(); mapa.eu = L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#2374d9', fillOpacity: 1 }).addTo(mapa); }),
  'mapa-amigos': async () => { const b = $('#mapa-amigos'); mapa.verAmigos = !mapa.verAmigos; b.setAttribute('aria-pressed', mapa.verAmigos); mapa.amigos ||= L.layerGroup().addTo(mapa); mapa.amigos.clearLayers(); if (mapa.verAmigos) { await pinosAmigos(true); if (mapa.verAmigos && !mapa.amigos.getLayers().length) recado('Seus amigos ainda não avaliaram lugares que você não conhece.'); } },
  perto: () => gps(chegarPerto),
  'achar-cidade': () => gps(async p => { if (!p.c) return recado('Sua cidade ainda não está no mapa. Você pode registrar assim mesmo.'); await trocarCidade(localDe(p.lat, p.lng), true); recado(`Sua cidade: ${nomeCidade(cidade)}.`); }),
  'estou-aqui': () => gps(p => { if (folha !== 'editar' || !mini) return; const f = form; if (p.c && p.c !== f.rg) { f.rg = p.c; mini.cidade(p.c).catch(() => {}); } mini.setView([p.lat, p.lng], 18); carregarRuas(f.rg).then(() => form === f && mini && fixar(f), () => {}); fixar(f); })
});
async function chegarPerto(p) {
  if (!p.c) return recado('Ainda não tenho os restaurantes da sua região. Busque pelo nome ou adicione na mão.');
  if (p.c !== regiao(cidade)) await trocarCidade(localDe(p.lat, p.lng), !cidade); await carregarLugares(p.c).catch(() => {});
  if (folha !== 'busca') return; $('#busca').value = ''; if (!cruPerto()) $('#achados').innerHTML = '<p class="mudo">Nenhum restaurante conhecido a menos de 1,5 km.</p>';
}
// se a localização já foi liberada antes, a lista abre pelos mais próximos sem pedir nada
async function pertoSozinho() { try { if ((await navigator.permissions.query({ name: 'geolocation' })).state === 'granted') gps(p => { if (p.c && folha === 'busca' && !$('#busca').value) chegarPerto(p); }, true); } catch { /* Safari antigo */ } }
function gps(f, quieto) {
  if (!navigator.geolocation) return recado('Este navegador não informa a localização.'); if (!quieto) recado('Procurando você…');
  navigator.geolocation.getCurrentPosition(p => { if (!quieto) $('#recado').hidden = true; const { latitude: lat, longitude: lng } = p.coords; aqui = { lat, lng }; f({ lat, lng, c: cidadeDe(lat, lng) }); }, e => quieto || recado(e.code === 1 ? 'Libere a localização nas permissões do navegador.' : 'Não consegui achar sua localização.'), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
}
document.addEventListener('click', async e => {
  const d = e.target.closest('button')?.dataset; if (!d || !NUVEM) return;
  try {
    if (d.amigo) { if (folha) fecharFolha(); location.hash = '#u/' + d.amigo; } else if (d.aceita) await Nuvem.aceitar(d.aceita); else if (d.recusa) await Nuvem.desfazer(d.recusa);
    else if (d.desfaz) { await Nuvem.desfazer(d.desfaz); fecharFolha(); location.hash = '#amigos'; recado('Amizade desfeita.'); }
    else if (d.quero || d.fui) { const x = vistas[d.quero ?? d.fui]?.l; if (!x) return; const l = lugarIgual(x) || { ...x }; if (d.fui) return folhaVisita(l); await garantirLugar(l, { quero: true }); recado('Entrou na lista “Quero ir”.'); }
  } catch (x) { recado(motivo(x)); }
});
