// Fora do Claude (site público) o Garfada usa Firebase: contas, diário por pessoa e amigos.
// As coleções têm a mesma forma que no artefato, então app.js não precisa saber onde está.
const NUVEM = !window.claude && /(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname);
const FOTOS = new Map(), VAZIA = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const imgFoto = (id, extra = 'alt=""') => NUVEM ? (pedirFoto(id), `<img data-f="${h(id)}" src="${FOTOS.get(id) || VAZIA}" ${extra}>`) : `<img src="/_blob/${encodeURIComponent(id)}" ${extra} loading="lazy">`;
async function pedirFoto(id) { // id = uid/foto
  if (FOTOS.has(id) || !/^[\w-]+\/[\w-]+$/.test(id)) return; FOTOS.set(id, '');
  try {
    const [u, f] = id.split('/'), s = await Nuvem.fs.doc(`usuarios/${u}/fotos/${f}`).get(); if (!s.exists) return;
    FOTOS.set(id, URL.createObjectURL(new Blob([s.data().b.toUint8Array()], { type: 'image/jpeg' })));
    document.querySelectorAll(`img[data-f="${CSS.escape(id)}"]`).forEach(i => i.src = FOTOS.get(id));
  } catch { FOTOS.delete(id); }
}
const Nuvem = {
  eu: null, perfil: null, extra: {}, extras: new Map(), amizades: new Map(), perfis: new Map(),
  async ligar() {
    const js = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
    await js('firebase-config.js'); const cfg = window.FIREBASE_CONFIG; if (!cfg) throw Object.assign(new Error('config'), { code: 'sem-config' });
    await js('lib/firebase-app-compat.js'); await Promise.all([js('lib/firebase-auth-compat.js'), js('lib/firebase-firestore-compat.js')]);
    const { emulador, ...c } = cfg; firebase.initializeApp(c); this.auth = firebase.auth(); this.fs = firebase.firestore(); this.auth.languageCode = 'pt-BR';
    if (emulador) { this.auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); this.fs.useEmulator('127.0.0.1', 8080); }
    if (guarda('garfada-limpar')) { await this.fs.clearPersistence().catch(() => {}); guarda('garfada-limpar', null); }
    await this.fs.enablePersistence({ synchronizeTabs: true }).catch(() => {}); // diário abre e salva sem internet
  },
  entrou() { return new Promise(ok => { const f = this.auth.onAuthStateChanged(u => { if (u) { f(); ok(u); } else this.pedirEntrada?.(); }); }); },
  async preparar(u, nome) {
    this.eu = u.uid; const r = this.fs.doc('usuarios/' + u.uid), s = await r.get();
    if (s.exists) return this.perfil = s.data();
    const foto = /^https:\/\/lh[0-9]+\.googleusercontent\.com\/[^ ]{1,400}$/.test(u.photoURL || '') ? u.photoURL : '';
    this.perfil = { nome: (nome || u.displayName || 'Sem nome').trim().slice(0, 60) || 'Sem nome', foto, criado: Date.now() }; await r.set(this.perfil); return this.perfil;
  },
  // sem internet o Firestore guarda no aparelho e só confirma depois: não prende a tela
  escreve: p => Promise.race([p, new Promise(ok => setTimeout(ok, navigator.onLine === false ? 300 : 8000))]),
  usa(nome) {
    const fs = this.fs, base = `usuarios/${this.eu}/`;
    return { db: {
        doc: p => { const r = fs.doc(base + p); return { set: d => this.escreve(r.set(d)), delete: () => this.escreve(r.delete()), onSnapshot: (n, e) => r.onSnapshot(n, e) }; },
        collection: c => ({ onSnapshot: (n, e) => fs.collection(base + c).onSnapshot({ includeMetadataChanges: true }, n, e) }) },
      user: { canEdit: async () => true },
      assets: { upload: async b => { const id = novoId(), bytes = new Uint8Array(await b.arrayBuffer()); await this.escreve(fs.doc(`${base}fotos/${id}`).set({ b: firebase.firestore.Blob.fromUint8Array(bytes), criado: Date.now() })); FOTOS.set(`${this.eu}/${id}`, URL.createObjectURL(b)); return { id: `${this.eu}/${id}` }; },
        delete: id => fs.doc(`${base}fotos/${id.split('/')[1]}`).delete() },
      downloads: { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv' })); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } } }[nome];
  },
  par(o) { return [this.eu, o].sort(); },
  ouvirAmigos(mudou) {
    this.fs.collection('amizades').where('uids', 'array-contains', this.eu).onSnapshot(async s => {
      this.amizades = new Map(s.docs.map(d => { const x = d.data(); return [x.uids.find(u => u !== this.eu), x]; }));
      await Promise.all([...[...this.amizades.keys()].map(u => this.verPerfil(u)), ...this.amigos().map(u => this.verExtra(u))]); mudou();
    }, () => {});
  },
  async verPerfil(u) { if (!this.perfis.has(u)) { const s = await this.fs.doc('usuarios/' + u).get().catch(() => null); if (s?.exists) this.perfis.set(u, s.data()); } return this.perfis.get(u); },
  // bio, foto e capa ficam em lugares/perfil: só os amigos aceitos leem, como o resto do diário
  async verExtra(u) { const s = await this.fs.doc(`usuarios/${u}/lugares/perfil`).get().catch(() => null); if (s) this.extras.set(u, s.exists ? s.data() : {}); },
  // as curtidas dos amigos chegam ao vivo
  ouvindo: new Map(),
  ouvirExtras(mudou) {
    const am = new Set(this.amigos()); for (const [u, para] of this.ouvindo) if (!am.has(u)) { para(); this.ouvindo.delete(u); this.extras.delete(u); }
    for (const u of am) if (!this.ouvindo.has(u)) this.ouvindo.set(u, this.fs.doc(`usuarios/${u}/lugares/perfil`).onSnapshot(s => { this.extras.set(u, s.exists ? s.data() : {}); mudou(); }, () => this.ouvindo.delete(u)));
  },
  guardarExtra(d) { return this.escreve(this.fs.doc(`usuarios/${this.eu}/lugares/perfil`).set({ nome: 'Perfil', ...d }, { merge: true })); },
  extraDe(u) { return (u === this.eu ? this.extra : this.amizades.get(u)?.aceita && this.extras.get(u)) || {}; },
  async convidar(o) {
    const uids = this.par(o), r = this.fs.doc('amizades/' + uids.join('_')), q = await this.fs.collection('amizades').where('uids', 'array-contains', this.eu).get(), ja = q.docs.find(d => d.id === r.id)?.data();
    if (!ja) { await r.set({ de: this.eu, para: o, uids, aceita: false, criado: Date.now() }); return 'pedido'; }
    if (ja.aceita) return 'amigos'; if (ja.para === this.eu) { await r.update({ aceita: true }); return 'aceito'; } return 'pedido';
  },
  aceitar(o) { return this.fs.doc('amizades/' + this.par(o).join('_')).update({ aceita: true }); },
  desfazer(o) { return this.fs.doc('amizades/' + this.par(o).join('_')).delete(); },
  amigos() { return [...this.amizades].filter(([, a]) => a.aceita).map(([u]) => u); },
  async visitasDoAmigo(u, f = q => q.orderBy('data', 'desc').limit(15)) { const s = await f(this.fs.collection(`usuarios/${u}/visitas`)).get(); return s.docs.map(d => ({ ...d.data(), id: d.id, uid: u })); },
  // a cópia local do diário é apagada na próxima abertura, antes de o banco ligar
  async sair() { guarda('garfada-limpar', '1'); await this.auth.signOut(); location.replace(location.pathname); },
  async excluir() {
    const u = this.auth.currentUser, apaga = async q => { for (;;) { const s = await q.limit(200).get({ source: 'server' }); if (s.empty) return; const b = this.fs.batch(); s.docs.forEach(d => b.delete(d.ref)); await b.commit(); if (s.size < 200) return; } };
    await apagarMinhasFalas().catch(() => {});
    await Promise.all([...['visitas', 'lugares', 'fotos', 'config', ...(Falas.on ? ['comentarios'] : [])].map(c => apaga(this.fs.collection(`usuarios/${this.eu}/${c}`))), apaga(this.fs.collection('amizades').where('uids', 'array-contains', this.eu))]); await this.fs.doc('usuarios/' + this.eu).delete(); await u.delete(); await this.sair();
  }
};
