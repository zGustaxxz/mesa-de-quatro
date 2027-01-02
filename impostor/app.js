// A tela do Impostor. As regras estão em regras.js e as palavras em palavras.js.
{
const $ = s => document.querySelector(s), app = $("#app"), dlg = $("#dlg"), LOJA = "impostor:1";
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const CORES = ["#e5352b", "#1f6fd6", "#f2a100", "#8b3fc7", "#e85a9b", "#12968c", "#ef6c1a", "#3a3f9e", "#7a4a22", "#58a81c", "#1ba7d9", "#222222"];
let S = novoEstado();

/* ---------- desenhos ---------- */
const bolas = l => l.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");
const CORPO = [[28, 50, 17], [40, 38, 17], [60, 38, 17], [72, 50, 17], [32, 64, 17], [68, 64, 17], [50, 66, 20], [50, 48, 22]];
const rosto = (cor, lobo) => lobo
  ? `<path d="M33 40 29 15 47 31ZM67 40 71 15 53 31Z" fill="#6f7b88"/><path d="m35 34-2-11 8 7ZM65 34l2-11-8 7Z" fill="#f2a5a0"/><path d="M33 44q0-15 17-15t17 15q0 14-17 30Q33 58 33 44Z" fill="#8794a1"/><path d="M50 50q-9 6-7 13 3 7 7 11 4-4 7-11 2-7-7-13Z" fill="#dfe5ea"/><path d="M45 62h10l-5 5Z" fill="#1a1a1a"/><path d="M36 44l11 4q-1 5-6 4t-5-8ZM64 44l-11 4q1 5 6 4t5-8Z" fill="#ffe14d"/><circle cx="43" cy="49" r="2"/><circle cx="57" cy="49" r="2"/><g fill="#fff8e8">${bolas([[41, 31, 7], [50, 28, 8], [59, 31, 7]])}</g>`
  : `<g fill="#3b302c"><ellipse cx="31" cy="46" rx="9" ry="5" transform="rotate(-18 31 46)"/><ellipse cx="69" cy="46" rx="9" ry="5" transform="rotate(18 69 46)"/><ellipse cx="50" cy="52" rx="15" ry="20"/></g><path d="M50 72a15 20 0 0 0 15-20q-4 12-22 15 3 5 7 5Z" fill="#241c19"/><circle cx="44" cy="49" r="5" fill="#fff"/><circle cx="56" cy="49" r="5" fill="#fff"/><circle cx="45" cy="50" r="2.4"/><circle cx="55" cy="50" r="2.4"/><path d="M47 62q3 3 6 0" stroke="#d9b8ab" stroke-width="2" fill="none" stroke-linecap="round"/><g fill="#fff8e8">${bolas([[41, 33, 7], [50, 30, 9], [59, 33, 7]])}</g>`;
const lenco = cor => `<path d="M33 69q17 12 34 0l2 7q-19 12-38 0Z" fill="${cor}"/><path d="M50 78l-7 12 7-3 7 3Z" fill="${cor}"/>`;
const bicho = (cor, lobo) => `<ellipse cx="50" cy="97" rx="34" ry="4" fill="#00000030"/>${lobo ? `<path d="M80 72q22-2 17-26 9 22-2 33-7 7-17 3Z" fill="#6f7b88"/><path d="M97 46q3 9 1 16-3-6-6-6Z" fill="#dfe5ea"/>` : ""}<path d="M36 78h8v18h-8ZM56 78h8v18h-8Z" fill="${lobo ? "#6f7b88" : "#3b302c"}"/><g fill="#e3d2ac">${bolas(CORPO.map(([x, y, r]) => [x + 1, y + 3, r]))}</g><g fill="#fff8e8">${bolas(CORPO.map(([x, y, r]) => [x - 1, y - 1, r - 1]))}</g>${rosto(cor, lobo)}${lenco(cor)}`;
const cara = (id, lobo) => `<svg viewBox="18 10 64 82" aria-hidden="true">${rosto(0, lobo)}${lenco(cor(id))}</svg>`;
const inteiro = (id, lobo, cls = "") => `<svg viewBox="0 8 104 94" class="${cls}" aria-hidden="true">${bicho(cor(id), lobo)}</svg>`;
const cor = id => CORES[Math.max(0, S.j.findIndex(p => p.id === id)) % CORES.length];
// o rebanho do cartaz tem um bicho por pessoa. O lugar do lobo é fixo: não diz nada sobre quem é o impostor
function rebanho() {
  const n = S.j.length, tras = Math.floor(n / 2), lobo = Math.min(n - 1, tras + 1), fila = (a, b, y, e) => S.j.slice(a, b).map((p, i, l) => { const x = 200 + (i - (l.length - 1) / 2) * Math.min(e * 92, 372 / l.length); return `<g transform="translate(${x - 50 * e} ${y}) scale(${e})"><g${a + i === lobo ? ' class="espia"' : ""}>${bicho(cor(p.id), a + i === lobo)}</g></g>`; }).join("");
  return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Um rebanho de ${n} ovelhas. Uma delas é um lobo disfarçado."><circle cx="318" cy="78" r="34" fill="#fff0b8"/><path d="M-400 150Q-120 90 90 138T470 120T800 140V260H-400Z" fill="#a9c65a"/><path d="M-400 176Q-60 130 170 168T800 150V260H-400Z" fill="#5fa84f"/><g fill="#8a5a2c"><path d="M-400 150H800v6H-400ZM-400 164H800v6H-400Z"/>${Array.from({ length: 24 }, (_, i) => `<path d="M${-396 + i * 50} 142h8v38h-8Z"/>`).join("")}</g><path d="M-400 200Q40 172 220 190T800 184V260H-400Z" fill="#2f8a4c"/>${fila(0, tras, 104, n > 9 ? .8 : .9)}<path d="M-400 236Q120 212 400 232T800 228V262H-400Z" fill="#1c5a33"/>${fila(tras, n, 146, n > 9 ? .95 : 1.08)}</svg>`;
}

/* ---------- telas ---------- */
const fichas = () => { const m = listaMinhas(S.minhas).length; return [...Object.keys(PALAVRAS), ...(m ? [MINHAS] : [])].map(c => `<button data-a="cat" data-v="${c}" aria-pressed="${S.cats.includes(c)}">${c}${c === MINHAS ? ` (${m})` : ""}</button>`).join(""); };
const TELAS = {
  inicio() {
    const seg = (c, v, l) => `<div class="seg" role="group">${l.map(([k, t]) => `<button data-a="opc" data-c="${c}" data-v="${k}" aria-pressed="${v === k}">${t}</button>`).join("")}</div>`;
    const imp = Math.min(S.imp, maxImp(S.j.length)), ve = { categoria: "Ele sabe o assunto, mas não a palavra.", dica: "Ele recebe uma dica vaga, sem o assunto.", nada: "Ele entra no escuro. Para mesa experiente." };
    return `<div class="cartaz"><div class="miolo"><h1>Impostor</h1><button class="nu" data-a="regras">Como joga</button></div>${rebanho()}</div>
<div class="papel"><div class="miolo">
<section><div class="linha"><h3>${S.j.length} pessoas na roda</h3><button class="nu" data-a="mais" ${S.j.length >= MAX ? "disabled hidden" : ""}>Adicionar</button></div><p class="sub">Na ordem em que estão sentadas. Um celular basta.</p>
<ul class="nomes">${S.j.map((p, i) => `<li>${cara(p.id)}<input id="n${p.id}" data-n="${p.id}" value="${esc(p.n)}" placeholder="Jogador ${i + 1}" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="next" aria-label="Nome do jogador ${i + 1}">${S.j.length > MIN ? `<button data-a="menos" data-v="${p.id}" aria-label="Tirar ${esc(nome(S, p.id))}">×</button>` : ""}</li>`).join("")}</ul></section>
${maxImp(S.j.length) > 1 ? `<section><h3>Impostores</h3>${seg("imp", imp, Array.from({ length: maxImp(S.j.length) }, (_, i) => [i + 1, i + 1]))}${imp > 1 ? seg("conhece", S.conhece, [[true, "Eles se conhecem"], [false, "Não se conhecem"]]) : ""}</section>` : ""}
<section><h3>O que o impostor vê</h3>${seg("ve", S.ve, [["categoria", "Categoria"], ["dica", "Uma dica"], ["nada", "Nada"]])}<p class="sub" style="margin-top:8px">${ve[S.ve]}</p></section>
<section><h3>Tempo de conversa</h3>${seg("tempo", S.tempo, [[0, "Livre"], [2, "2 min"], [4, "4 min"], [6, "6 min"]])}</section>
<section><div class="linha"><h3>Categorias</h3><button class="nu" data-a="todas">${Object.keys(PALAVRAS).every(c => S.cats.includes(c)) ? "Limpar" : "Marcar todas"}</button></div>
<div class="cats">${fichas()}</div></section>
<section><h3><label for="minhas">Palavras da turma</label></h3><p class="sub">Piadas internas, lugares, pessoas. Uma por linha.</p><textarea id="minhas" maxlength="4000">${esc(S.minhas)}</textarea></section>
${S.j.some(p => p.pts) ? `<section><button class="leve" data-a="zera">Zerar o placar</button></section>` : ""}
</div></div><div class="pe"><div class="miolo"><button class="vai" data-a="comeca">Começar rodada</button></div></div>`;
  },
  passa() {
    const r = S.r, id = S.j[r.i].id, ult = r.i === S.j.length - 1, n = esc(nome(S, id));
    return casca("noite", `${r.i + 1} de ${S.j.length}`, `<div class="barra" aria-hidden="true">${S.j.map((_, i) => `<i class="${i < r.i ? "ja" : ""}"></i>`).join("")}</div>
<div class="centro"><h2 tabindex="-1">Passe para ${n}</h2><p>Só ${n} olha a tela agora.</p></div>${cartaz(id)}
<div class="fim"><button class="vai" data-a="viu" ${r.viu ? "" : "disabled"}>${ult ? "Todos viram" : `Pronto, passar para ${esc(nome(S, S.j[r.i + 1].id))}`}</button></div>`);
  },
  pistas() {
    const r = S.r, n = S.j.length, k = S.j.findIndex(p => p.id === r.comeca);
    return casca("dia", r.volta > 1 ? `Volta extra ${r.volta - 1}` : "Pistas", `<div class="centro"><h2 tabindex="-1">${esc(nome(S, r.comeca))} começa</h2><p>Uma palavra de pista por pessoa, seguindo a seta. ${r.volta > 1 ? "Mais uma volta e votem de novo." : "Façam duas voltas, conversem e votem."}</p></div>
<div class="roda${n > 9 ? " cheia" : ""}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 27.5A22.5 22.5 0 1 1 27.5 50" fill="none" stroke="#b9791a" stroke-width="1.4" stroke-dasharray="3 2.5"/><path d="m24 53 3.5-5 3.5 5Z" fill="#b9791a"/></svg>${S.j.map((_, i) => { const p = S.j[(k + i) % n], a = i / n * 2 * Math.PI - Math.PI / 2; return `<div class="${i ? "" : "um"}" style="left:${50 + (n > 9 ? 42 : 40) * Math.cos(a)}%;top:${50 + (n > 9 ? 42 : 40) * Math.sin(a)}%">${cara(p.id)}<span>${esc(nome(S, p.id))}</span></div>`; }).join("")}
${S.tempo ? `<button class="relogio" id="rel" data-a="relogio"></button>` : `<div class="relogio" style="font-size:16px">Quem está<br>fingindo?</div>`}</div>
<div class="fim"><button class="vai" data-a="votar">Votar</button><button class="nu" data-a="esqueci">Alguém esqueceu a palavra</button></div>`);
  },
  esqueci() {
    const q = S.r.quem;
    return casca("noite", "Ver de novo", q ? `<div class="centro"><h2 tabindex="-1">Passe para ${esc(nome(S, q))}</h2><p>Os outros olham para o lado.</p></div>${cartaz(q)}<div class="fim"><button class="vai" data-a="volta">Voltar às pistas</button></div>`
      : `<h2 tabindex="-1">Quem quer ver de novo?</h2>${escolha([], "quem")}<div class="fim"><button class="leve" style="color:var(--tinta)" data-a="volta">Voltar</button></div>`);
  },
  voto() {
    const r = S.r, k = r.imps.length, f = k - r.acus.length;
    return casca("dia", "Votação", `<div><h2 tabindex="-1">No três, todos apontam</h2><p style="margin-top:8px">${k > 1 ? `Toque nas ${k} pessoas mais votadas.` : "Toque em quem recebeu mais dedos."}</p></div>${escolha(r.acus, "acusa")}
<div class="fim"><button class="vai" data-a="revela" ${f ? "disabled" : ""}>${f ? (k > 1 ? `Falta${f > 1 ? "m" : ""} ${f}` : "Escolha uma pessoa") : `Acusar ${esc(r.acus.map(x => nome(S, x)).join(" e "))}`}</button><button class="leve" data-a="empate">Deu empate, mais uma volta</button></div>`);
  },
  veredito() {
    const r = S.r, l = r.pego.map(x => nome(S, x)).join(" e "), pl = r.pego.length > 1, inoc = r.acus.filter(x => !r.pego.includes(x)).map(x => nome(S, x));
    return casca("noite", "Resultado", `<div class="centro"><div class="dois" style="${pl ? "" : "display:block"}">${r.pego.map(x => inteiro(x, true, "retrato")).join("")}</div><h2 tabindex="-1" style="margin-top:12px">${esc(l)} ${pl ? "eram impostores" : "era o impostor"}!</h2><p style="margin-top:8px">${inoc.length ? `${esc(inoc.join(" e "))} ${inoc.length > 1 ? "eram inocentes" : "era inocente"}. ` : ""}${r.palpite ? "O palpite bateu?" : `Última chance: ${pl ? "combinem um palpite e digam" : "diga em voz alta"} qual era a palavra.`}</p></div>
${r.palpite ? `<div class="palavra" style="color:var(--tinta)">A palavra era<b>${esc(r.w)}</b></div>` : ""}<div class="fim">${r.palpite ? `<div class="dois"><button class="leve" style="color:var(--tinta);min-height:58px" data-a="julga" data-v="1">Acertou</button><button class="vai" data-a="julga" data-v="0">Errou</button></div>` : `<button class="vai" data-a="mostra">Já disse, mostrar a palavra</button>`}</div>`);
  },
  placar() {
    const r = S.r, l = r.imps.map(x => nome(S, x)).join(" e "), pl = r.imps.length > 1, fugiu = r.imps.filter(x => !r.pego.includes(x)), top = Math.max(1, ...S.j.map(p => p.pts));
    const t = !r.pego.length ? `${l} ${pl ? "enganaram" : "enganou"} todo mundo` : fugiu.length ? `${fugiu.map(x => nome(S, x)).join(" e ")} escapou` : r.certo ? "Pego, mas acertou a palavra" : "O rebanho venceu";
    return casca("dia", "Placar", `<div class="centro">${!r.pego.length ? `<div class="dois" style="${pl ? "max-width:360px;margin:0 auto" : "display:block"}">${r.imps.map(x => inteiro(x, true, "retrato")).join("")}</div>` : ""}<h2 tabindex="-1">${esc(t)}</h2>${r.pego.length ? `<p style="margin-top:6px">${pl ? "Impostores" : "Impostor"}: ${esc(l)}</p>` : ""}</div>
<div class="palavra">A palavra era<b>${esc(r.w)}</b></div>
<ol class="placar">${S.j.slice().sort((a, b) => b.pts - a.pts).map(p => `<li>${cara(p.id, r.imps.includes(p.id))}<div class="tr"><i style="width:${p.pts / top * 100}%"></i><span>${esc(nome(S, p.id))}</span>${r.ganho[p.id] ? `<em>+${r.ganho[p.id]}</em>` : ""}</div><b>${p.pts}</b></li>`).join("")}</ol>
<div class="fim"><button class="vai" data-a="comeca">Próxima rodada</button><button class="leve" data-a="inicio">Mudar pessoas ou opções</button><button class="nu" data-a="corrige">Corrigir a votação</button></div>`);
  },
};
const casca = (cls, t, h) => `<div class="tela ${cls}"><div class="miolo topo" style="width:min(560px,100%)"><span>${t}</span>${S.f === "placar" ? "" : `<button class="nu" data-a="sair">Encerrar</button>`}</div><div class="miolo" style="flex:1;display:flex;flex-direction:column;gap:16px">${h}</div></div>`;
const cartaz = id => `<button class="carta" id="carta" data-id="${id}" aria-label="Segure para ver a sua carta, ${esc(nome(S, id))}"><div class="segredo" id="seg" aria-live="polite"></div><div class="capa">${inteiro(id)}<strong id="pega">Segure para ver</strong></div></button>`;
const escolha = (sel, a) => `<div class="votos">${S.j.map(p => `<button data-a="${a}" data-v="${p.id}" ${a === "acusa" ? `aria-pressed="${sel.includes(p.id)}"` : 'style="color:var(--tinta)"'}>${cara(p.id)}${esc(nome(S, p.id))}</button>`).join("")}</div>`;

let naTela = "";
function desenha() {
  const k = S.f + (S.r ? `${S.r.i}-${S.r.quem || ""}-${S.r.palpite || ""}-${S.r.volta}` : ""), mudou = k !== naTela, y = scrollY;
  aberta = false; clearTimeout(limpa); app.innerHTML = TELAS[S.f](); guarda(); acorda(S.f !== "inicio"); relogio();
  if (mudou) { scrollTo(0, 0); if (naTela) $("h2")?.focus({ preventScroll: true }); naTela = k; } else scrollTo(0, y);
}
// a cada mudança a partida fica salva no aparelho: recarregar a página no meio não perde a rodada
function guarda() { try { localStorage.setItem(LOJA, JSON.stringify(S)); } catch {} }
window.claude?.hot?.snapshot?.(() => S);
let some = 0; const avisa = t => { $("#aviso").textContent = t; clearTimeout(some); some = setTimeout(() => $("#aviso").textContent = "", 3200); };
function pergunta(h) { dlg.innerHTML = h; dlg.showModal(); }

/* ---------- segurar para ver: o segredo só existe na página enquanto o dedo está na tela ---------- */
let aberta = false, limpa = 0;
function abre() { const c = $("#carta"); if (!c || aberta) return; aberta = true; clearTimeout(limpa); const t = carta(S, +c.dataset.id); $("#seg").innerHTML = `<span>${esc(t.cima)}</span><b>${esc(t.meio)}</b><span>${esc(t.baixo)}</span>`; c.classList.add("aberta"); $("#pega").textContent = "Solte para esconder"; if (S.f === "passa" && !S.r.viu) { S.r.viu = true; guarda(); const b = $('[data-a="viu"]'); b.disabled = false; } }
function fecha() { if (!aberta) return; aberta = false; $("#carta")?.classList.remove("aberta"); clearTimeout(limpa); limpa = setTimeout(() => { const s = $("#seg"); if (s && !aberta) { s.textContent = ""; $("#pega").textContent = "Segure para ver"; } }, 220); }
app.addEventListener("pointerdown", e => { const c = e.target.closest("#carta"); if (c && e.button === 0) { try { c.setPointerCapture(e.pointerId); } catch {} abre(); } });
for (const t of ["pointerup", "pointercancel", "blur"]) addEventListener(t, fecha);
document.addEventListener("visibilitychange", () => { if (document.hidden) fecha(); else { acorda(S.f !== "inicio"); relogio(); } });
app.addEventListener("contextmenu", e => { if (e.target.closest("#carta")) e.preventDefault(); });
app.addEventListener("keydown", e => { if (e.target.id === "carta" && (e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) abre(); } else if (e.target.dataset?.n && e.key === "Enter") { const l = [...app.querySelectorAll("[data-n]")], p = l[l.indexOf(e.target) + 1]; p ? p.focus() : e.target.blur(); } });
app.addEventListener("keyup", e => { if (e.target.id === "carta" && (e.key === " " || e.key === "Enter")) { e.preventDefault(); fecha(); } });
// leitor de tela não segura: um toque abre, outro fecha
app.addEventListener("click", e => { if (e.target.closest("#carta") && e.detail === 0 && !e.pointerType) aberta ? fecha() : abre(); });

/* ---------- relógio, som e tela acesa ---------- */
let tique = 0, ac = null, trava = null;
const falta = () => S.r.ate ? Math.max(0, S.r.ate - Date.now()) : S.r.resta;
function relogio() {
  clearInterval(tique); const b = $("#rel"); if (!b) return;
  const f = () => { const m = falta(), s = Math.ceil(m / 1000), on = !!S.r.ate; b.classList.toggle("acabou", !m); b.innerHTML = m ? `<b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}</b>${on ? "Pausar" : m < S.tempo * 60000 ? "Continuar" : "Iniciar"}` : "<b>Fim</b>Votem"; if (on && !m) { S.r.ate = 0; S.r.resta = 0; guarda(); clearInterval(tique); toca(); } };
  f(); if (S.r.ate) tique = setInterval(f, 250);
}
function toca() { try { navigator.vibrate?.([200, 100, 200, 100, 400]); } catch {} if (!ac) return; [0, .25, .5].forEach((d, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.type = "triangle"; o.frequency.value = [660, 660, 880][i]; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .24); }); }
async function acorda(on) { try { if (on && !trava && !document.hidden) { trava = await navigator.wakeLock?.request("screen") || null; trava?.addEventListener("release", () => trava = null); } else if (!on && trava) { const t = trava; trava = null; await t.release(); } } catch {} }

/* ---------- toques ---------- */
const ACAO = {
  regras: () => pergunta(`<h2>Como joga</h2><ol><li>Cada pessoa pega o celular, segura a carta e vê a palavra secreta. O impostor só descobre que é o impostor.</li><li>Em roda, cada um diz uma palavra de pista. Óbvia demais, o impostor descobre. Vaga demais, desconfiam de você.</li><li>Depois de duas voltas e muita conversa, todos apontam ao mesmo tempo.</li><li>Impostor pego ainda tem uma chance: se disser a palavra, rouba a rodada.</li></ol><p><b>Pontos.</b> Impostor que escapa ganha 3. Pego que acerta a palavra ganha 2. Pego que erra dá 1 ponto a cada inocente.</p><div class="acoes"><button class="vai" data-a="fecha">Entendi</button></div>`),
  fecha: () => dlg.close(),
  mais() { if (S.j.length >= MAX) return; const id = S.prox++; S.j.push({ id, n: "", pts: 0 }); desenha(); $("#n" + id)?.focus(); },
  menos(v) { if (S.j.length <= MIN) return; S.j = S.j.filter(p => p.id !== +v); desenha(); },
  opc(v, b) { const c = b.dataset.c; S[c] = c === "ve" ? v : c === "conhece" ? v === "true" : +v; desenha(); },
  cat(v) { S.cats = S.cats.includes(v) ? S.cats.filter(c => c !== v) : [...S.cats, v]; desenha(); },
  todas() { const l = Object.keys(PALAVRAS), m = S.cats.includes(MINHAS) ? [MINHAS] : []; S.cats = l.every(c => S.cats.includes(c)) ? m : [...l, ...m]; desenha(); },
  zera() { S.j.forEach(p => p.pts = 0); desenha(); avisa("Placar zerado."); },
  comeca() { const p = problema(S); if (p) { if (S.f !== "inicio") { S.f = "inicio"; desenha(); } return avisa(p); } novaRodada(S); desenha(); },
  viu() { const r = S.r; if (!r.viu) return; if (r.i < S.j.length - 1) { r.i++; r.viu = false; } else S.f = "pistas"; desenha(); },
  relogio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} const r = S.r; if (!falta()) return; if (r.ate) { r.resta = falta(); r.ate = 0; } else r.ate = Date.now() + r.resta; guarda(); relogio(); },
  esqueci() { S.r.quem = 0; S.f = "esqueci"; desenha(); },
  quem(v) { S.r.quem = +v; desenha(); },
  volta() { S.r.quem = 0; S.f = "pistas"; desenha(); },
  votar() { const r = S.r; if (r.ate) { r.resta = falta(); r.ate = 0; } r.acus = []; S.f = "voto"; desenha(); },
  acusa(v) { const r = S.r, id = +v; if (r.acus.includes(id)) r.acus = r.acus.filter(x => x !== id); else { r.acus.push(id); if (r.acus.length > r.imps.length) r.acus.shift(); } desenha(); app.querySelector(`[data-a=acusa][data-v="${id}"]`)?.focus({ preventScroll: true }); },
  empate() { const r = S.r; r.volta++; r.resta = S.tempo * 60000; r.ate = 0; S.f = "pistas"; desenha(); },
  revela() { if (S.r.acus.length !== S.r.imps.length) return; S.r.palpite = 0; vota(S); desenha(); },
  mostra() { S.r.palpite = 1; desenha(); },
  julga(v) { pontua(S, v === "1"); desenha(); },
  corrige() { desfaz(S); desenha(); },
  inicio() { S.f = "inicio"; desenha(); },
  sair: () => pergunta(`<h2>Encerrar a rodada?</h2><p>A palavra é descartada e ninguém pontua.</p><div class="acoes"><button class="vai" data-a="encerra">Encerrar</button><button class="leve" data-a="fecha">Continuar jogando</button></div>`),
  encerra() { dlg.close(); S.f = "inicio"; desenha(); },
};
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) ACAO[b.dataset.a](b.dataset.v, b); });
app.addEventListener("input", e => { const t = e.target; if (t.dataset.n) S.j.find(p => p.id === +t.dataset.n).n = t.value; else if (t.id === "minhas") { // a categoria da turma nasce marcada e some quando a lista esvazia
  const tinha = listaMinhas(S.minhas).length; S.minhas = t.value; const tem = listaMinhas(S.minhas).length; if (tem && !tinha) S.cats = [...S.cats.filter(c => c !== MINHAS), MINHAS]; if (!tem) S.cats = S.cats.filter(c => c !== MINHAS); $(".cats").innerHTML = fichas(); } guarda(); });
function comecar(d) {
  try { const g = d && d.j ? d : JSON.parse(localStorage.getItem(LOJA)); if (g && g.v === 1 && Array.isArray(g.j) && g.j.length >= MIN && TELAS[g.f]) { S = { ...novoEstado(), ...g }; S.cats = S.cats.filter(c => c === MINHAS || PALAVRAS[c]); if (S.f !== "inicio" && !S.r) S.f = "inicio"; } } catch {}
  desenha();
}
const h = window.claude?.hot; h?.ready ? h.ready(comecar) : comecar(h?.data);
try { if (location.hostname.endsWith("github.io") || location.hostname === "localhost") navigator.serviceWorker?.register("sw.js").catch(() => {}); } catch {}
}
