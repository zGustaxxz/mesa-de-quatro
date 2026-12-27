// Mapa próprio: ruas do OpenStreetMap e restaurantes do Overture, em arquivos por cidade, desenhados em canvas.
const CIDADES = [
  ['belo-horizonte','Belo Horizonte',[-44.04,-20.02,-43.86,-19.80],[-19.932,-43.938]],['brasilia','Brasília',[-48.10,-15.88,-47.79,-15.70],[-15.794,-47.882]],
  ['curitiba','Curitiba',[-49.36,-25.53,-49.18,-25.35],[-25.433,-49.276]],['florianopolis','Florianópolis',[-48.65,-27.72,-48.38,-27.40],[-27.595,-48.548]],
  ['fortaleza','Fortaleza',[-38.60,-3.83,-38.42,-3.69],[-3.732,-38.510]],['porto-alegre','Porto Alegre',[-51.38,-30.24,-50.93,-29.62],[-30.030,-51.212]],
  ['recife','Recife',[-34.97,-8.17,-34.83,-7.97],[-8.063,-34.891]],['rio-de-janeiro','Rio de Janeiro',[-43.47,-23.04,-43.09,-22.80],[-22.965,-43.190]],
  ['salvador','Salvador',[-38.54,-13.02,-38.32,-12.86],[-12.990,-38.500]],['sao-paulo','São Paulo',[-46.80,-23.70,-46.50,-23.46],[-23.560,-46.660]],
  ['serra-gaucha','Serra Gaúcha',[-51.25,-29.42,-50.80,-29.12],[-29.379,-50.875]]];
// cidades que a pessoa escolhe: cada uma mora no arquivo de uma região
const LOCAIS = [...CIDADES.map(([id, n,, c]) => [id, n, id, c]),
  ...[['canoas','Canoas',[-29.918,-51.181]],['cachoeirinha','Cachoeirinha',[-29.948,-51.094]],['gravatai','Gravataí',[-29.942,-50.992]],['alvorada','Alvorada',[-30.001,-51.078]],['viamao','Viamão',[-30.081,-51.023]],['guaiba','Guaíba',[-30.114,-51.327]],
    ['esteio','Esteio',[-29.852,-51.178]],['sapucaia-do-sul','Sapucaia do Sul',[-29.827,-51.146]],['sao-leopoldo','São Leopoldo',[-29.763,-51.147]],['novo-hamburgo','Novo Hamburgo',[-29.687,-51.131]],['campo-bom','Campo Bom',[-29.678,-51.059]]].map(([id, n, c]) => [id, n, 'porto-alegre', c]),
  ...[['gramado','Gramado',[-29.379,-50.875]],['canela','Canela',[-29.363,-50.812]],['caxias-do-sul','Caxias do Sul',[-29.168,-51.179]],['nova-petropolis','Nova Petrópolis',[-29.376,-51.112]]].map(([id, n, c]) => [id, n, 'serra-gaucha', c])];
const local = id => LOCAIS.find(l => l[0] === id);
const regiao = id => local(id)?.[2] || '';
const localDe = (lat, lng) => { const r = cidadeDe(lat, lng); return r ? LOCAIS.filter(l => l[2] === r).map(l => [metros(lat, lng, ...l[3]), l[0]]).sort((a, b) => a[0] - b[0])[0][1] : ''; };
const cidadeDe = (lat, lng) => CIDADES.find(([,,b]) => lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3])?.[0];
const nomeCidade = id => local(id)?.[1] || '';
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const metros = (a, b, c, d) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.hypot(x, y) * 6371000; };

const LUG = {}, RUAS = {}, pedidos = {};
async function baixar(arq, conta) {
  const r = await fetch(arq); if (!r.ok) throw new Error(arq + ' ' + r.status);
  if (!r.body || !conta) return r.json();
  const rd = r.body.getReader(), partes = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; partes.push(value); conta(n += value.length); }
  return JSON.parse(await new Blob(partes).text());
}
const umaVez = (k, f) => pedidos[k] ||= f().catch(e => { delete pedidos[k]; throw e; });
// cada lugar: {nome, lat, lng, tipo, end, n: nome normalizado, t: texto de busca}
const carregarLugares = (id, conta) => umaVez('l' + id, async () => LUG[id] = (await baixar(`mapa/${id}-lugares.json`, conta))
  .map(([nome, y, x, tipo, end], i) => ({ nome, lat: y / 1e5, lng: x / 1e5, tipo, end, i, n: norm(nome), t: ' ' + norm(nome + ' ' + end + ' ' + TIPOS[tipo][1]) })));

const mx = lng => (lng + 180) / 360, my = lat => { const s = Math.sin(lat * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
function abrirLinha(s) {
  const o = []; let i = 0, y = 0, x = 0;
  const v = () => { let r = 0, d = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << d; d += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < s.length) { y += v(); x += v(); o.push(mx(x / 1e5), my(y / 1e5)); }
  return Float64Array.from(o);
}
function caixa(p) { let a = 1, b = 1, c = 0, d = 0; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i+1]); d = Math.max(d, p[i+1]); } return [a, b, c, d]; }
const GR = 16384; // grade no zoom 14
const carregarRuas = (id, conta) => umaVez('r' + id, async () => {
  const d = await baixar(`mapa/${id}-ruas.json`, conta), linhas = [], grade = new Map();
  d.ruas.forEach((g, nivel) => g.forEach(([nm, s]) => {
    const p = abrirLinha(s), k = linhas.push({ p, nivel, nome: d.nomes[nm] }) - 1, viu = new Set();
    for (let i = 2; i < p.length; i += 2) {
      const x0 = Math.min(p[i-2], p[i]) * GR | 0, x1 = Math.max(p[i-2], p[i]) * GR | 0, y0 = Math.min(p[i-1], p[i+1]) * GR | 0, y1 = Math.max(p[i-1], p[i+1]) * GR | 0;
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const c = x * GR + y; if (!viu.has(c)) { viu.add(c); grade.has(c) ? grade.get(c).push(k) : grade.set(c, [k]); } }
    }
  }));
  const area = l => l.map(a => { const r = a.map(abrirLinha); return { r, c: caixa(r[0]) }; });
  return RUAS[id] = { linhas, grade, agua: area(d.agua), verde: area(d.verde) };
});
function linhasEm(R, x0, y0, x1, y1, max) {
  const v = new Set();
  for (let x = Math.floor(x0 * GR); x <= x1 * GR; x++) for (let y = Math.floor(y0 * GR); y <= y1 * GR; y++) for (const k of R.grade.get(x * GR + y) || []) if (R.linhas[k].nivel <= max) v.add(k);
  return [...v].sort((a, b) => R.linhas[b].nivel - R.linhas[a].nivel).map(k => R.linhas[k]);
}
// ruas pelo nome, sem ligar para "Rua", "Av." e número: devolve o ponto do meio da mais próxima
const TIPO_RUA = /^(rua|r|avenida|av|travessa|tv|alameda|al|estrada|estr|rodovia|rod|praca|pc|largo|beco)\s+/, miolo = s => norm(s.split(/,|\d/)[0]).replace(TIPO_RUA, '');
function acharRua(id, txt, perto) {
  const q = miolo(txt); if (q.length < 3 || !RUAS[id]) return null; let b = null, bd = 1e9;
  for (const l of RUAS[id].linhas) {
    if (!l.nome) continue; const n = l.busca ??= miolo(l.nome); if (n !== q && !(q.length > 4 && n.includes(q))) continue;
    const i = (l.p.length >> 2) * 2, lng = l.p[i] * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * l.p[i + 1]))) * 180 / Math.PI, d = metros(lat, lng, ...perto) + (n === q ? 0 : 1e5); if (d < bd) { bd = d; b = { lat, lng, nome: l.nome }; }
  }
  return b;
}
function ruaEm(id, lat, lng) { // rua com nome mais perto do ponto, até uns 60 m
  const R = RUAS[id]; if (!R) return ''; const x = mx(lng), y = my(lat), f = 60 / 40075016 / Math.cos(lat * Math.PI / 180); let b = '', bd = f;
  for (const l of linhasEm(R, x - f, y - f, x + f, y + f, 4)) if (l.nome) for (let i = 2; i < l.p.length; i += 2) {
    const ax = l.p[i - 2], ay = l.p[i - 1], dx = l.p[i] - ax, dy = l.p[i + 1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + t * dx - x, ay + t * dy - y); if (d < bd) { bd = d; b = l.nome; }
  }
  return b;
}
let CORES;
function lerCores() {
  const s = document.createElement('i'); document.body.append(s); CORES = {};
  for (const k of ['terra','agua','verde','rua','via','borda-rua','ink','mudo','bg','brasa','folha']) { s.style.color = `var(--${k})`; CORES[k] = getComputedStyle(s).color; }
  s.remove();
}
const LARG = [[1.6,2.2,3,4,6,8,11,15],[1,1.6,2.4,3.4,5,7,10,14],[0,.9,1.7,2.6,4,6,9,13],[0,0,1,1.9,3,5,8,12],[0,0,0,.9,1.9,3.6,6.5,10]];
const Camada = L.GridLayer.extend({
  createTile(co) {
    const t = document.createElement('canvas'), d = Math.min(devicePixelRatio || 1, 2), g = t.getContext('2d');
    t.width = t.height = 256 * d; g.scale(d, d);
    const E = 256 * 2 ** co.z, ox = co.x * 256, oy = co.y * 256, m = 12, x0 = (ox - m) / E, y0 = (oy - m) / E, x1 = (ox + 256 + m) / E, y1 = (oy + 256 + m) / E;
    const traca = p => { g.moveTo(p[0] * E - ox, p[1] * E - oy); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] * E - ox, p[i+1] * E - oy); };
    const R = RUAS[this.options.cidade]; if (!R) return t;
    for (const k of ['verde', 'agua']) { g.fillStyle = CORES[k]; g.beginPath(); for (const a of R[k]) if (a.c[0] < x1 && a.c[2] > x0 && a.c[1] < y1 && a.c[3] > y0) { a.r.forEach(p => { traca(p); g.closePath(); }); } g.fill('evenodd'); }
    const z = Math.max(11, Math.min(18, co.z)) - 11, ls = linhasEm(R, x0, y0, x1, y1, z >= 3 ? 4 : z + 1);
    g.lineCap = g.lineJoin = 'round';
    for (const borda of z >= 3 ? [1, 0] : [0]) for (let n = 4; n >= 0; n--) {
      const w = LARG[n][z]; if (!w) continue;
      g.beginPath(); for (const l of ls) if (l.nivel === n) traca(l.p);
      g.lineWidth = borda ? w + 1.4 : w; g.strokeStyle = CORES[borda ? 'borda-rua' : n < 2 ? 'via' : z < 3 ? 'borda-rua' : 'rua']; g.stroke();
    }
    return t;
  }
});
// nomes de rua e restaurantes ao redor
const Rotulos = L.Layer.extend({
  initialize(o) { L.setOptions(this, o); },
  onAdd(map) { this.c = L.DomUtil.create('canvas', 'leaflet-zoom-hide', map.getPanes().overlayPane); this.c.style.pointerEvents = 'none'; map.on('move viewreset zoomend resize', this.pede, this); this.pede(); },
  onRemove(map) { this.c.remove(); map.off('move viewreset zoomend resize', this.pede, this); cancelAnimationFrame(this.q); },
  pede() { cancelAnimationFrame(this.q); this.q = requestAnimationFrame(() => this.pinta()); },
  pinta() {
    const map = this._map; if (!map) return;
    const { x: W, y: H } = map.getSize(), z = map.getZoom(), d = Math.min(devicePixelRatio || 1, 2), g = this.c.getContext('2d');
    L.DomUtil.setPosition(this.c, map.containerPointToLayerPoint([0, 0]));
    if (this.c.width !== W * d || this.c.height !== H * d) { this.c.width = W * d; this.c.height = H * d; this.c.style.width = W + 'px'; this.c.style.height = H + 'px'; }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    if (z < 14) return;
    const E = 256 * 2 ** z, o = map.getPixelBounds().min, x0 = o.x / E, y0 = o.y / E, x1 = (o.x + W) / E, y1 = (o.y + H) / E, ocupado = [];
    const cabe = (x, y, w, h) => { const r = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; if (ocupado.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return false; ocupado.push(r); return true; };
    g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const C = this.options.cidade;
    const vistos = [];
    if (z >= 16) for (const l of LUG[C] || []) {
      const x = mx(l.lng) * E - o.x; if (x < -20 || x > W + 20) continue; const y = my(l.lat) * E - o.y; if (y < -20 || y > H + 20) continue;
      g.beginPath(); g.arc(x, y, z > 16 ? 5 : 3.5, 0, 7); g.fillStyle = CORES.brasa; g.fill(); g.lineWidth = 1.5; g.strokeStyle = CORES.bg; g.stroke();
      vistos.push([x, y, l]);
    }
    if (z >= 17) for (const [x, y, l] of vistos) {
      g.font = '600 13px "DM Sans",sans-serif'; const nm = l.nome.length > 24 ? l.nome.slice(0, 23) + '…' : l.nome, w = g.measureText(nm).width; if (cabe(x, y + 14, w + 6, 17)) { g.lineWidth = 3.5; g.strokeText(nm, x, y + 14); g.fillStyle = CORES.ink; g.fillText(nm, x, y + 14); }
    }
    const R = RUAS[C]; if (!R) return;
    g.font = '13px "DM Sans",sans-serif'; g.fillStyle = CORES.mudo; g.strokeStyle = CORES.bg; g.lineWidth = 3; const usados = {};
    for (const l of linhasEm(R, x0, y0, x1, y1, z >= 16 ? 4 : z - 12).reverse()) {
      if (!l.nome) continue; const w = g.measureText(l.nome).width, p = l.p;
      for (let i = 2; i < p.length; i += 2) {
        const ax = p[i-2] * E - o.x, ay = p[i-1] * E - o.y, bx = p[i] * E - o.x, by = p[i+1] * E - o.y, x = (ax + bx) / 2, y = (ay + by) / 2;
        if (x < 0 || y < 0 || x > W || y > H || Math.hypot(bx - ax, by - ay) < w * .8) continue;
        if ((usados[l.nome] || []).some(q => Math.hypot(q[0] - x, q[1] - y) < 320)) continue;
        let a = Math.atan2(by - ay, bx - ax); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
        if (!cabe(x, y, Math.abs(Math.cos(a)) * w + 16, Math.abs(Math.sin(a)) * w + 16)) continue;
        (usados[l.nome] ||= []).push([x, y]); g.save(); g.translate(x, y); g.rotate(a); g.strokeText(l.nome, 0, 0); g.fillText(l.nome, 0, 0); g.restore(); break;
      }
    }
  }
});
const mapas = new Set();
function novoMapa(el, cidade, centro, zoom) {
  if (!CORES) lerCores();
  const m = L.map(el, { zoomControl: false, minZoom: 11, maxZoom: 19, center: centro, zoom });
  m.attributionControl.setPrefix(false).addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://overturemaps.org">Overture Maps</a>');
  L.control.zoom({ position: 'topright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(m);
  m.ruas = new Camada({ cidade, maxZoom: 19, updateWhenIdle: false }).addTo(m); m.nomes = new Rotulos({ cidade }).addTo(m); mapas.add(m);
  m.on('unload', () => mapas.delete(m));
  m.cidade = async (id, conta) => {
    m.atual = m.ruas.options.cidade = m.nomes.options.cidade = id; m.ruas.redraw(); m.nomes.pede(); if (!id) return;
    const n = {}, soma = k => v => { n[k] = v; conta?.((n.r || 0) + (n.l || 0)); };
    await Promise.all([carregarRuas(id, soma('r')), carregarLugares(id, soma('l'))]);
    if (m.atual === id && m._container) { m.ruas.redraw(); m.nomes.pede(); }
  };
  return m;
}
const repintar = () => { lerCores(); mapas.forEach(m => { m.ruas.redraw(); m.nomes.pede(); }); };
new MutationObserver(repintar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', repintar);
