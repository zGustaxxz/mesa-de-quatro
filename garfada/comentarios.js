// Comentários nas visitas. Só aparecem quando o banco já tem a regra de /comentarios:
// enquanto ela não for publicada no console do Firebase, a escuta é recusada e nada muda na tela.
const Falas = { on: false, minhas: [], deles: new Map(), rascunho: new Map(), perto: null };
const falasDe = (dono, v) => (dono === Nuvem.eu ? Falas.minhas : Falas.deles.get(dono) || []).filter(c => c.v === v).sort((a, b) => a.criado - b.criado);
const colFalas = dono => Nuvem.fs.collection(`usuarios/${dono}/comentarios`);
const lerFalas = s => s.docs.map(d => ({ ...d.data(), id: d.id }));
async function quemFala(cs) { await Promise.all([...new Set(cs.map(c => c.de))].filter(u => u !== Nuvem.eu).map(u => Nuvem.verPerfil(u))); }
function ouvirFalas() { // os comentários no seu diário chegam ao vivo; é aqui que se descobre se a regra existe
  try {
    colFalas(Nuvem.eu).orderBy('criado', 'desc').limit(80).onSnapshot({ includeMetadataChanges: true }, async s => {
      if (s.metadata.fromCache && !Falas.on) return; const cs = lerFalas(s); await quemFala(cs); const ligou = !Falas.on; Falas.on = true; Falas.minhas = cs; bolinha();
      if (ligou) feed.em = 0; if (aba === 'amigos' && !folha) telaAmigos(); if (Falas.perto?.dono === Nuvem.eu) pintarFalas();
    }, () => {});
  } catch { /* sem banco de verdade */ }
}
// junto com o feed vêm os últimos comentários de cada amigo
async function trazerFalas(am) { if (Falas.on) await Promise.all(am.map(async u => { try { const cs = lerFalas(await colFalas(u).orderBy('criado', 'desc').limit(30).get()); await quemFala(cs); Falas.deles.set(u, cs); } catch { /* fica sem */ } })); }
const linhaFala = (c, dono, apaga) => `<div class="fala">${rosto(c.de)}<div><strong>${h(c.de === Nuvem.eu ? 'Você' : pessoa(c.de).nome)}</strong> <small class="mudo">${faz(c.criado)}</small><p class="texto-livre">${h(c.t)}</p></div>${apaga && (c.de === Nuvem.eu || dono === Nuvem.eu) ? `<button class="texto" data-apaga-fala="${h(c.id)}">Apagar</button>` : ''}</div>`;
const botaoFalar = (dono, v) => { if (!Falas.on) return ''; const n = falasDe(dono, v).length; return `<button data-conversa="${h(dono)}/${h(v)}">${n ? plural(n, '1 comentário', `${n} comentários`) : dono === Nuvem.eu ? 'Comentários' : 'Comentar'}</button>`; };
const ultimasFalas = (dono, v) => { const cs = Falas.on ? falasDe(dono, v).slice(-2) : []; return cs.length ? `<div class="falas">${cs.map(c => linhaFala(c, dono)).join('')}</div>` : ''; };
const falasNovas = () => { const t = +guarda('garfada-visto') || 0; return Falas.minhas.filter(c => c.de !== Nuvem.eu && c.criado > t && E.visitas.has(c.v)).length; };
async function abrirConversa(dono, v, l) {
  Falas.perto = { dono, v }; const p = Falas.perto, outros = dono === Nuvem.eu ? 'Seus amigos veem esta conversa.' : `Os amigos de ${h(primeiro(dono))} também veem esta conversa.`;
  abrirFolha('conversa', l?.nome || 'Comentários', `<div id="falas"></div><p class="mudo">${outros}</p>`, `<textarea id="fala" rows="1" maxlength="500" placeholder="Escreva um comentário" aria-label="Seu comentário">${h(Falas.rascunho.get(v) || '')}</textarea><button class="forte" data-faz="falar">Enviar</button>`); pintarFalas();
  try { const cs = lerFalas(await colFalas(dono).where('v', '==', v).get()); await quemFala(cs); const k = new Set(cs.map(c => c.id)), juntas = [...(dono === Nuvem.eu ? Falas.minhas : Falas.deles.get(dono) || []).filter(c => c.v !== v || k.has(c.id)), ...cs].filter((c, i, a) => a.findIndex(x => x.id === c.id) === i); if (dono === Nuvem.eu) Falas.minhas = juntas; else Falas.deles.set(dono, juntas); if (Falas.perto === p) pintarFalas(true); } catch { if (Falas.perto === p) recado('Não consegui buscar os comentários agora.'); }
}
function pintarFalas(fim) { const el = $('#falas'), p = Falas.perto; if (!el || !p || folha !== 'conversa') return; const cs = falasDe(p.dono, p.v); el.innerHTML = cs.map(c => linhaFala(c, p.dono, true)).join('') || '<p class="vazio">Nenhum comentário ainda.</p>'; if (fim) $('#folha .corpo').scrollTop = 1e6; }
async function falar() {
  const p = Falas.perto, t = $('#fala').value.trim(), b = $('[data-faz=falar]'); if (!t || b.disabled) return $('#fala').focus(); b.disabled = true; const id = novoId(), c = { v: p.v, de: Nuvem.eu, t, criado: Date.now() };
  try { await colFalas(p.dono).doc(id).set(c); if (p.dono !== Nuvem.eu) Falas.deles.set(p.dono, [...(Falas.deles.get(p.dono) || []), { ...c, id }]); Falas.rascunho.delete(p.v); if (Falas.perto === p && folha === 'conversa') { $('#fala').value = ''; pintarFalas(true); } if (aba === 'amigos') telaAmigos(); }
  catch (e) { recado(motivo(e)); } finally { b.disabled = false; }
}
async function apagarFala(b) {
  if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Apagar mesmo?'; return; }
  const p = Falas.perto, id = b.dataset.apagaFala; b.disabled = true;
  try { await colFalas(p.dono).doc(id).delete(); Falas.minhas = Falas.minhas.filter(c => c.id !== id); Falas.deles.set(p.dono, (Falas.deles.get(p.dono) || []).filter(c => c.id !== id)); pintarFalas(); if (aba === 'amigos') telaAmigos(); } catch (e) { b.disabled = false; recado(motivo(e)); }
}
// visita apagada leva junto os comentários, depois do prazo do Desfazer
const limparFalas = vs => { if (NUVEM && Falas.on) setTimeout(() => vs.forEach(async v => { if (!E.visitas.has(v.id)) try { const s = await colFalas(Nuvem.eu).where('v', '==', v.id).get(); await Promise.all(s.docs.map(d => d.ref.delete())); } catch { /* somem com a conta */ } }), 11000); };
// ao excluir a conta, o que a pessoa escreveu no diário dos outros também sai
const apagarMinhasFalas = async () => { if (Falas.on) await Promise.all(Nuvem.amigos().map(async u => { const s = await colFalas(u).where('de', '==', Nuvem.eu).get(); await Promise.all(s.docs.map(d => d.ref.delete())); })); };
Object.assign(window.FAZ_NUVEM || {}, { falar });
document.addEventListener('click', e => { const b = e.target.closest('button'), d = b?.dataset; if (!NUVEM || !d) return; if (d.conversa) { const [u, v] = d.conversa.split('/'), l = u === Nuvem.eu ? E.lugares.get(E.visitas.get(v)?.lugar) : vistas.find(x => x.id === v)?.l; abrirConversa(u, v, l); } else if (d.apagaFala) apagarFala(b); });
document.addEventListener('input', e => { if (e.target.id === 'fala' && Falas.perto) Falas.rascunho.set(Falas.perto.v, e.target.value); });
