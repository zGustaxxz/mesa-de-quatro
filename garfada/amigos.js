// Telas que só existem no site público: entrada, amigos e conta.
const ERRO_ENTRADA = { 'auth/invalid-credential': 'E-mail ou senha não conferem.', 'auth/wrong-password': 'E-mail ou senha não conferem.', 'auth/user-not-found': 'E-mail ou senha não conferem.', 'auth/email-already-in-use': 'Esse e-mail já tem conta. Toque em “Já tenho conta”.', 'auth/weak-password': 'A senha precisa de pelo menos 6 caracteres.', 'auth/invalid-email': 'Confira o e-mail.', 'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere pop-ups ou use e-mail e senha.', 'auth/network-request-failed': 'Sem conexão. Tente de novo.', 'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.', 'auth/operation-not-allowed': 'Esse jeito de entrar ainda não foi ativado.', 'auth/unauthorized-domain': 'Este endereço ainda não foi liberado no Firebase.', 'auth/operation-not-supported-in-this-environment': 'Este navegador não abre o Google. Use e-mail e senha.' };
const erroEntrada = e => /popup-closed|cancelled-popup/.test(e?.code) ? '' : ERRO_ENTRADA[e?.code] || 'Não deu para entrar. Tente de novo.';
let modoEntrada = 'criar', nomeNovo = '';
const guarda = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
function telaEntrada(aviso = '') {
  const criar = modoEntrada === 'criar', mail = $('#x-email')?.value || '';
  $('#v-diario').innerHTML = `<div class="toalha"><div class="posta"><div class="mesa">${GARFO}${prato(17)}${FACA}</div><div class="comanda"><h2>${criar ? 'Puxe uma cadeira' : 'Bom te ver de volta'}</h2><p>${guarda('garfada-convite') ? 'Um amigo chamou você. ' : ''}Avalie os restaurantes que você visita e veja as notas dos amigos.</p>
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
  document.body.classList.remove('fora'); $('#eu').innerHTML = rosto(Nuvem.eu); Nuvem.ouvirAmigos(() => { feed.em = 0; bolinha(); if (aba === 'amigos') telaAmigos(); }); atenderConvite(); return true;
}
async function atenderConvite() {
  const c = guarda('garfada-convite'); if (!c) return; guarda('garfada-convite', null); if (c === Nuvem.eu) return;
  const p = await Nuvem.verPerfil(c); if (!p) return recado('Esse convite não vale mais.');
  try { const r = await Nuvem.convidar(c); recado(r === 'pedido' ? `Pedido enviado para ${p.nome}.` : `Você e ${p.nome} são amigos.`); } catch { recado('Não deu para enviar o pedido de amizade.'); }
}
const pessoa = u => u === Nuvem.eu ? Nuvem.perfil : Nuvem.perfis.get(u) || { nome: 'Alguém', foto: '' };
const rosto = u => { const p = pessoa(u); return /^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(p.foto) ? `<img class="rosto" src="${h(p.foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="rosto" aria-hidden="true">${h([...p.nome][0]?.toUpperCase() || '?')}</span>`; };
const pedidosAmizade = () => [...Nuvem.amizades].filter(([, a]) => !a.aceita && a.para === Nuvem.eu);
const bolinha = () => $('nav a[href="#amigos"]').classList.toggle('novidade', pedidosAmizade().length > 0);

let feed = Object.assign([], { em: 0 }), vistas = [];
const cartaoVisita = (v, quem) => { const k = vistas.push(v) - 1, l = v.l || {}; return `<article class="visita amiga">${quem ? `<button class="quem" data-amigo="${h(v.uid)}">${rosto(v.uid)}<strong>${h(pessoa(v.uid).nome)}</strong></button>` : ''}
  <div class="ficha">${prato(l.tipo, v.geral, v.fotos?.[0])}<div><h3>${h(l.nome)}</h3><div class="linha-nota"><b class="nota">${fmt(v.geral)}</b><span class="mudo">${h(dataLonga(v.data))}</span></div></div></div>
  ${v.prato ? `<p><strong>Pediu:</strong> ${h(v.prato)}</p>` : ''}${v.texto ? `<p class="texto-livre">${h(v.texto)}</p>` : ''}${barras(v.notas || {})}${v.fotos?.length > 1 ? `<div class="album">${v.fotos.map(f => imgFoto(f)).join('')}</div>` : ''}
  <div class="acoes"><button data-quero="${k}">Quero ir</button><button data-fui="${k}">Também fui</button><a class="botao" target="_blank" rel="noopener" href="${h(linkMaps(l))}">Google Maps</a></div></article>`; };
async function telaAmigos() {
  const el = $('#v-amigos'), am = Nuvem.amigos(), ped = pedidosAmizade(), env = [...Nuvem.amizades].filter(([, a]) => !a.aceita && a.de === Nuvem.eu);
  const topo = `${ped.map(([u]) => `<div class="pedido">${rosto(u)}<span><strong>${h(pessoa(u).nome)}</strong> quer trocar diários com você.</span><div class="acoes"><button class="forte" data-aceita="${h(u)}">Aceitar</button><button data-recusa="${h(u)}">Recusar</button></div></div>`).join('')}
    <div class="turma">${am.map(u => `<button data-amigo="${h(u)}">${rosto(u)}${h(pessoa(u).nome.split(' ')[0])}</button>`).join('')}<button data-faz="convidar"><span class="rosto mais" aria-hidden="true">+</span>Convidar</button></div>
    ${env.length ? `<p class="mudo">Esperando resposta: ${env.map(([u]) => h(pessoa(u).nome)).join(', ')}.</p>` : ''}`;
  const pinta = meio => { el.innerHTML = `<div class="miolo">${topo}${meio}</div>`; };
  if (!am.length) return pinta('<div class="vazio"><h2>Mesa para mais um</h2><p style="margin:10px 0 18px">Mande seu convite. Quando a pessoa criar a conta e você aceitar, as visitas dela aparecem aqui.</p><button class="forte" data-faz="convidar">Convidar amigos</button></div>');
  const desenha = () => { vistas = []; pinta(feed.length ? `<div class="mural">${feed.slice(0, 40).map(v => cartaoVisita(v, true)).join('')}</div>` : '<p class="vazio">Seus amigos ainda não registraram nenhuma visita.</p>'); };
  if (feed.em) desenha(); else pinta('<p class="vazio">Buscando as visitas dos amigos…</p>');
  if (Date.now() - feed.em < 12e4) return;
  const rs = await Promise.all(am.map(u => Nuvem.visitasDoAmigo(u).catch(() => []))); feed = Object.assign(rs.flat().filter(v => v.l).sort(porData), { em: Date.now() }); if (aba === 'amigos') desenha();
}
async function folhaAmigo(u) {
  const p = pessoa(u); abrirFolha('amigo', p.nome, '<p class="vazio">Abrindo o diário…</p>', '<button class="texto" data-desfaz="' + h(u) + '">Desfazer amizade</button><span class="mudo"></span>');
  let vs; try { vs = (await Nuvem.visitasDoAmigo(u, q => q.orderBy('data', 'desc').limit(60))).filter(v => v.l); } catch { vs = null; } if (folha !== 'amigo') return; vistas = [];
  $('#folha .corpo').innerHTML = !vs ? '<p class="vazio">Não consegui abrir este diário agora.</p>' : `<div class="ficha amigo">${rosto(u)}<div class="linha-nota"><b class="nota">${fmt(media(vs.map(v => v.geral)))}</b><span class="mudo">média de ${vs.length >= 60 ? 'suas últimas 60' : vs.length} ${vs.length === 1 ? 'visita' : 'visitas'}</span></div></div>${vs.map(v => cartaoVisita(v)).join('') || '<p class="vazio">Nenhuma visita ainda.</p>'}`;
}
async function amigosAqui(l) {
  const am = Nuvem.amigos(); if (!am.length) return;
  const rs = (await Promise.all(am.map(u => Nuvem.visitasDoAmigo(u, q => q.where('ch', '==', norm(l.nome)).limit(20)).catch(() => [])))).map(vs => vs.filter(v => l.lat == null || v.l?.lat == null || metros(l.lat, l.lng, v.l.lat, v.l.lng) < 200)).filter(vs => vs.length);
  const el = $('#amigos-aqui'); if (!el || form?.lugar !== l.id || !rs.length) return;
  el.innerHTML = `<h3>Seus amigos aqui</h3><dl class="barras">${rs.map(vs => { const n = media(vs.map(v => v.geral)); return `<div><dt>${h(pessoa(vs[0].uid).nome.split(' ')[0])}</dt><dd class="trilho"><i style="width:${(n || 0) * 10}%"></i></dd><dd>${fmt(n)}</dd></div>`; }).join('')}</dl>`;
}
const telaConta = () => `<div class="google conta"><h2>Sua conta</h2><p>Seus amigos aceitos veem suas visitas, notas, comentários, fotos, valores e com quem você foi. Mais ninguém.</p><label class="campo" style="max-width:320px">Nome<input id="c-nome" maxlength="60" value="${h(Nuvem.perfil.nome)}"></label><div class="acoes"><button data-faz="salvar-nome">Salvar nome</button><button data-faz="sair">Sair</button><button class="texto" data-faz="excluir-conta">Excluir conta</button></div></div>`;
const LINK_CONVITE = () => `${location.origin}${location.pathname}?convite=${Nuvem.eu}`;
Object.assign(window.FAZ_NUVEM = {}, {
  google: async () => { try { await Nuvem.auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); } catch (e) { const el = $('.erro'); if (el) el.textContent = erroEntrada(e); } },
  'troca-entrada': () => { modoEntrada = modoEntrada === 'criar' ? 'entrar' : 'criar'; telaEntrada(); },
  esqueci: async () => { const m = $('#x-email').value.trim(); if (!m) return $('.erro').textContent = 'Escreva seu e-mail acima e toque de novo.'; try { await Nuvem.auth.sendPasswordResetEmail(m); $('.erro').textContent = 'Se houver conta com esse e-mail, o link para trocar a senha chega em instantes.'; } catch (e) { $('.erro').textContent = erroEntrada(e); } },
  convidar: async () => {
    const url = LINK_CONVITE(), t = 'Bora comparar notas de restaurante no Garfada?';
    if (navigator.share) try { return await navigator.share({ title: 'Garfada', text: t, url }); } catch (e) { if (e.name === 'AbortError') return; }
    abrirFolha('convite', 'Convidar amigos', `<p>Quem abrir este link e criar a conta manda um pedido para você. É só aceitar.</p><input id="link-convite" readonly value="${h(url)}" aria-label="Link do convite"><div class="acoes"><button class="forte" data-faz="copiar-convite">Copiar link</button><a class="botao" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t + ' ' + url)}">Mandar no WhatsApp</a></div>`);
  },
  'copiar-convite': async () => { try { await navigator.clipboard.writeText(LINK_CONVITE()); recado('Link copiado.'); } catch { $('#link-convite').select(); recado('Copie o link selecionado.'); } },
  'salvar-nome': async () => { const nome = $('#c-nome').value.trim(); if (!nome) return recado('Falta o nome.'); try { const p = { ...Nuvem.perfil, nome }; await Nuvem.escreve(Nuvem.fs.doc('usuarios/' + Nuvem.eu).set(p)); Nuvem.perfil = p; $('#eu').innerHTML = rosto(Nuvem.eu); recado('Nome salvo.'); } catch (e) { recado(motivo(e)); } },
  sair: () => Nuvem.sair(),
  'excluir-conta': () => abrirFolha('excluir', 'Excluir sua conta?', '<p>Apaga de vez suas visitas, lugares, fotos e amizades. Não dá para desfazer.</p>', '<button data-faz="fechar">Voltar</button><button class="forte" data-faz="excluir-tudo">Excluir tudo</button>'),
  'excluir-tudo': async () => {
    if (Date.now() - new Date(Nuvem.auth.currentUser.metadata.lastSignInTime) > 24e4) return recado('Por segurança, saia, entre de novo e repita em até 4 minutos.');
    const b = $('[data-faz=excluir-tudo]'); b.disabled = true; b.textContent = 'Excluindo…'; try { await Nuvem.excluir(); } catch { b.disabled = false; b.textContent = 'Excluir tudo'; recado('Não deu para excluir tudo. Tente de novo.'); } },
  'onde-estou': () => gps(p => { if (p.c && p.c !== cidade) trocarCidade(p.c, !cidade); mapa.setView([p.lat, p.lng], 17); mapa.eu?.remove(); mapa.eu = L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#2374d9', fillOpacity: 1 }).addTo(mapa); }),
  perto: () => gps(async p => {
    if (!p.c) return recado('Ainda não tenho os restaurantes da sua região. Busque pelo nome ou adicione na mão.');
    if (p.c !== cidade) await trocarCidade(p.c, !cidade); $('#busca').value = ''; await carregarLugares(p.c).catch(() => {});
    if (folha !== 'busca') return; const ls = (LUG[p.c] || []).map(l => [metros(p.lat, p.lng, l.lat, l.lng), l]).filter(a => a[0] < 600).sort((a, b) => a[0] - b[0]).slice(0, 25);
    achados = ls.map(a => lugarIgual(a[1]) || a[1]); $('#achados').innerHTML = ls.map((a, i) => linhaAchado(achados[i], i, Math.round(a[0]) + ' m')).join('') || '<p class="mudo">Nenhum restaurante conhecido a menos de 600 m.</p>';
  })
});
function gps(f) {
  if (!navigator.geolocation) return recado('Este navegador não informa a localização.'); recado('Procurando você…');
  navigator.geolocation.getCurrentPosition(p => { $('#recado').hidden = true; const { latitude: lat, longitude: lng } = p.coords; f({ lat, lng, c: cidadeDe(lat, lng) }); }, e => recado(e.code === 1 ? 'Libere a localização nas permissões do navegador.' : 'Não consegui achar sua localização.'), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
}
document.addEventListener('click', async e => {
  const d = e.target.closest('button')?.dataset; if (!d || !NUVEM) return;
  try {
    if (d.amigo) folhaAmigo(d.amigo); else if (d.aceita) await Nuvem.aceitar(d.aceita); else if (d.recusa) await Nuvem.desfazer(d.recusa);
    else if (d.desfaz) { await Nuvem.desfazer(d.desfaz); fecharFolha(); recado('Amizade desfeita.'); }
    else if (d.quero || d.fui) { const x = vistas[d.quero ?? d.fui]?.l; if (!x) return; const l = lugarIgual(x) || { ...x }; if (d.fui) return folhaVisita(l); await garantirLugar(l, { quero: true }); recado('Entrou na lista “Quero ir”.'); }
  } catch (x) { recado(motivo(x)); }
});
