// Conversa com o Google Maps sem chave de API: links colados, arquivos do Takeout / Linha do tempo e CSV para o My Maps.
const LINK_G = /https?:\/\/(?:(?:www\.|maps\.)?google\.[a-z.]{2,6}\/maps|maps\.google\.[a-z.]{2,6}|maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)[^\s"'<>]*/i;
const ehLinkG = u => { const m = LINK_G.exec(u || ''); return !!m && m.index === 0; };
function lerLink(txt) {
  const url = LINK_G.exec(txt)?.[0].replace(/^http:/i, 'https:'), r = {}; let u = txt;
  if (url) { r.maps = url; const resto = txt.replace(LINK_G, ' ').replace(/\s+/g, ' ').trim(); if (resto) r.nome = resto.slice(0, 80); try { u = decodeURIComponent(url.replace(/\+/g, ' ')); } catch { u = url; } }
  const N = '(-?\\d{1,3}\\.\\d+)', c = new RegExp(`!3d${N}!4d${N}`).exec(u) || new RegExp(`[?&](?:q|query|ll|destination)=(?:loc:)?${N},\\s*${N}`).exec(u) || new RegExp(`@${N},${N}`).exec(u) || (!url && new RegExp(`^\\s*${N}\\s*[,; ]\\s*${N}\\s*$`).exec(u));
  if (c && Math.abs(c[1]) <= 90 && Math.abs(c[2]) <= 180) { r.lat = +c[1]; r.lng = +c[2]; }
  const n = url && (/\/place\/([^/@]+)/.exec(u)?.[1] || /[?&](?:q|query)=([^&]+)/.exec(u)?.[1]);
  if (n && !/^-?\d+\.\d+,/.test(n)) { const [a, ...b] = n.trim().split(', '); r.nome = a.slice(0, 80); if (b.length) r.end = b.join(', ').slice(0, 140); }
  return r.maps || r.lat != null ? r : null;
}
function linkMaps(l) {
  if (ehLinkG(l.maps)) return l.maps;
  const q = [l.nome, l.end, !l.end && l.lat != null && nomeCidade(localDe(l.lat, l.lng))].filter(Boolean).join(', ');
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
}
async function abrirZip(buf) { // Takeout chega em .zip
  const v = new DataView(buf), td = new TextDecoder(), out = []; let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  let n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true);
  while (n--) {
    const met = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true), nome = td.decode(new Uint8Array(buf, p + 46, nl));
    if (/\.(json|csv)$/i.test(nome)) {
      const i = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), b = new Blob([new Uint8Array(buf, i, tam)]);
      out.push([nome, await (met ? new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))) : b).text()]);
    }
    p += 46 + nl + xl + cl;
  }
  return out;
}
function lerCsv(s) {
  const L = [[]]; let c = '', q = false; s = s.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) { const k = s[i];
    if (q) { if (k === '"') { if (s[i+1] === '"') { c += k; i++; } else q = false; } else c += k; }
    else if (k === '"') q = true; else if (k === ',') { L.at(-1).push(c); c = ''; } else if (k === '\n') { L.at(-1).push(c.replace(/\r$/, '')); c = ''; L.push([]); } else c += k; }
  L.at(-1).push(c); return L.filter(r => r.some(x => x.trim()));
}
const diaLocal = d => { const x = new Date(d); return isNaN(x) ? '' : `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const txt = (s, n) => typeof s === 'string' ? s.trim().slice(0, n) : '';
function lerJson(j) {
  const out = [], coord = s => { const m = /(-?\d+\.?\d*)[°\s]*,\s*(-?\d+\.?\d*)/.exec(s || ''); return m ? [+m[1], +m[2]] : []; };
  if (Array.isArray(j?.features)) for (const f of j.features) { // Avaliações e Lugares salvos
    const p = f.properties || {}, l = p.location || p.Location || {}, g = f.geometry?.coordinates || [], url = (p.google_maps_url || p['Google Maps URL'] || '').replace(/^http:/, 'https:');
    const nota = +(p.five_star_rating_published ?? p['Star Rating'] ?? 0), texto = p.review_text_published || p['Review Comment'] || '', notas = {};
    for (const q of p.questions || []) { const s = q.question || '', v = +q.rating; if (!v) continue; const k = /food|comida/i.test(s) ? 'comida' : /service|servi|atend/i.test(s) ? 'atend' : /atmos|ambi/i.test(s) ? 'amb' : 0; if (k) notas[k] = Math.min(10, v * 2); }
    const nome = txt(l.name || l['Business Name'] || p.Title, 80); if (!nome) continue;
    const it = { k: nota || texto ? 'avaliacao' : 'salvo', nome, end: txt(l.address || l.Address, 140), maps: ehLinkG(url) ? url : '', data: diaLocal(p.date || p.Published), geral: nota ? Math.min(10, nota * 2) : null, notas, texto: txt(texto, 4000) };
    if (g[0] || g[1]) { it.lat = g[1]; it.lng = g[0]; } out.push(it);
  }
  const seg = Array.isArray(j) ? j : j?.semanticSegments || j?.timelineObjects || [];
  for (const s of seg) { // Linha do tempo: Android, iPhone e formato antigo
    const a = s.visit?.topCandidate, b = s.placeVisit; if (!a && !b) continue;
    if (/HOME|WORK/i.test(a?.semanticType || '')) continue;
    const [lat, lng] = a ? coord(typeof a.placeLocation === 'string' ? a.placeLocation : a.placeLocation?.latLng) : [b.location?.latitudeE7 / 1e7, b.location?.longitudeE7 / 1e7];
    const i = new Date(s.startTime || b?.duration?.startTimestamp), f = new Date(s.endTime || b?.duration?.endTimestamp), min = (f - i) / 6e4;
    if (!isFinite(lat) || !isFinite(lng) || !(min >= 12 && min <= 360)) continue;
    out.push({ k: 'parada', nome: txt(b?.location?.name, 80), end: txt(b?.location?.address, 140), lat, lng, data: diaLocal(i), hora: i.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), min: Math.round(min) });
  }
  return out;
}
function lerLista(s) { // listas do Maps exportadas em CSV
  const r = lerCsv(s), cab = r[0] || [], u = cab.findIndex(x => /^url$/i.test(x.trim())); if (u < 0) return [];
  return r.slice(1).filter(x => x[0]?.trim()).map(x => { const g = lerLink(x[u] || '') || {}; return { k: 'salvo', nome: txt(x[0], 80), end: '', texto: txt(x[1], 1000), maps: g.maps || '', ...(g.lat != null && { lat: g.lat, lng: g.lng }) }; });
}
async function lerArquivos(files) {
  const out = []; let ruins = 0;
  for (const f of files) {
    let ps; try { ps = /\.zip$/i.test(f.name) ? await abrirZip(await f.arrayBuffer()) : [[f.name, await f.text()]]; } catch { ruins++; continue; }
    for (const [nome, s] of ps) try { out.push(...(/\.csv$/i.test(nome) ? lerLista(s) : lerJson(JSON.parse(s)))); } catch { ruins++; }
  }
  return { itens: out, ruins };
}
const PALAVRAS = /restaur|pizz|burg|bar\b|boteco|caf[eé]|padaria|confeit|sushi|churras|lanch|grill|bistr|cantina|cozinha|galeto|sorvet|gelat|food|coffee|cervej|choper|trattoria|osteria|taco|temak|pastel|doceria|hamb/i;
// cruza com a base de restaurantes: completa coordenada, tipo e diz se parece comida
async function cruzar(itens, cidadePadrao) {
  const ids = new Set([cidadePadrao, ...itens.map(i => i.lat != null && cidadeDe(i.lat, i.lng))].filter(Boolean));
  for (const id of ids) try { await carregarLugares(id); } catch {}
  for (const i of itens) {
    const base = LUG[i.lat != null ? cidadeDe(i.lat, i.lng) : cidadePadrao] || [], n = norm(i.nome);
    if (i.k === 'parada') {
      i.perto = base.map(l => [metros(i.lat, i.lng, l.lat, l.lng), l]).filter(a => a[0] < 75).sort((a, b) => a[0] - b[0]).slice(0, 12).map(a => a[1]);
      if (i.nome) { const k = i.perto.findIndex(l => l.n === n); if (k >= 0) i.perto.unshift(...i.perto.splice(k, 1)); }
      i.comida = i.perto.length > 0; continue;
    }
    const perto = i.lat != null ? base.filter(l => Math.abs(l.lat - i.lat) < .0015 && Math.abs(l.lng - i.lng) < .0015 && (l.n.includes(n) || n.includes(l.n))) : base.filter(l => l.n === n);
    const l = i.lat != null || perto.length === 1 ? perto[0] : null;
    if (l) { i.tipo = l.tipo; i.end ||= l.end; if (i.lat == null) { i.lat = l.lat; i.lng = l.lng; } }
    i.comida = !!l || PALAVRAS.test(i.nome);
  }
  return itens;
}
const csv = linhas => '\uFEFF' + linhas.map(l => l.map(v => { let s = v == null ? '' : String(v); if (typeof v === 'string' && /^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
