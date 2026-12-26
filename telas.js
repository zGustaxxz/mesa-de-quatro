// Telas de cada jogo. V[id](s, me) devolve HTML; me = -1 é a visão pública.
// Todo texto digitado já passou por limpa() em app.js, que tira < > & e aspas.
const J = a => `data-a='${JSON.stringify(a)}'`;
const bt = (t, a, c="", x="") => `<button class="${c}" ${J(a)} ${x}>${t}</button>`;
const sel = (t, k, v, c="", x="") => `<button class="${c} ${L[k]===v?"on":""}" aria-pressed="${L[k]===v}" data-l='${JSON.stringify([k,v])}' ${x}>${t}</button>`;
const campo = (rot, max, botao, base={}, x="") => `<form class="campo" data-f='${JSON.stringify(base)}'><label for="txt">${rot}</label><div><input id="txt" data-m="txt" maxlength="${max}" autocomplete="off" value="${L.txt||""}" ${x}><button class="pri">${botao}</button></div></form>`;
const selo = i => `<span class="selo" style="--c:${CORES[i]};--t:${TEXTO[i]}">${mee(i)}<b>${nm(i)}</b></span>`;
const ganho = g => g ? `<ul class="ganho">${ALL.filter(i=>g[i]).map(i=>`<li>${selo(i)} <b>+${g[i]}</b></li>`).join("")||"<li>Ninguém pontuou</li>"}</ul>` : "";
const tit = (h, p="") => `<header class="tit"><h2>${h}</h2>${p?`<p>${p}</p>`:""}</header>`;
const espera = (s, h="Enviado") => `${tit(h, "Agora é com o resto da mesa.")}<div class="rodinha">${pendentes(S.g,s).map(i=>`<div>${mee(i)}<b>${nm(i)}</b></div>`).join("")}</div>`;
const lista = a => a.length<2 ? a.join("") : a.slice(0,-1).join(", ")+" e "+a[a.length-1];

/* desenho: cada traço = cor(1) + espessura(1) + pontos de 3 letras (9 bits x, 9 bits y), separados por ponto */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const TINTAS = ["#221C1A","#D7261E","#1F5BE0","#0B9A5B","#FFB400","#FF7DB0","#8B5A2B","#FFFFFF"];
const ponto = (x,y) => { const n=(x<<9)|y; return B64[n>>12]+B64[(n>>6)&63]+B64[n&63] };
const pontos = t => { const p=[]; for(let i=2;i+2<t.length;i+=3){ const n=(B64.indexOf(t[i])<<12)|(B64.indexOf(t[i+1])<<6)|B64.indexOf(t[i+2]); p.push([n>>9,n&511]) } return p };
const traco = t => { const p=pontos(t); if(!p.length) return ""; let d=`M${p[0][0]} ${p[0][1]}`; if(p.length===1) d+="l.1 0"; for(let i=1;i<p.length;i++){ const a=p[i], b=p[i+1]; d+= b?`Q${a[0]} ${a[1]} ${(a[0]+b[0])/2} ${(a[1]+b[1])/2}`:`L${a[0]} ${a[1]}` } return `<path d="${d}" stroke="${TINTAS[B64.indexOf(t[0])]||TINTAS[0]}" stroke-width="${[7,18,44][B64.indexOf(t[1])]||7}"/>` };
const desenho = (d, id="") => `<svg ${id} class="papel" viewBox="0 0 512 512" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="desenho"><rect width="512" height="512" fill="#fff"/><g>${String(d).split(".").filter(Boolean).map(traco).join("")}</g></svg>`;
const TINTA_MAX = 2600;

const V = {};

V.rabisco = (s, me) => {
  if (s.ph==="album") { const c=s.ch[s.c], dono=me===s.c;
    return tit(`O álbum de ${nm(s.c)}`, `Álbum ${s.c+1} de ${N()}`)+`<ol class="album"><li><b class="frase">${c.w}</b><small>${nm(s.c)} pediu</small></li>${c.st.map(p=>`<li>${p.d!==undefined?(p.d?desenho(p.d):'<b class="frase">(folha em branco)</b>'):`<b class="frase">${p.v}</b>`}<small>${nm(p.p)} ${p.d!==undefined?"desenhou":"entendeu"}</small></li>`).join("")}</ol>`+
    (dono?`<div class="bloco"><p><b>${nm(me)}, quem mais brilhou?</b></p><div class="linha">${ALL.filter(i=>i!==me).map(i=>sel(selo(i),"p",i,"op")).join("")}</div><label class="chk"><input type="checkbox" id="ok" data-c="ok" ${L.ok?"checked":""}> A frase chegou inteira do outro lado</label>${bt("Dar o coração e passar",{p:L.p,ok:!!L.ok},"pri",L.p===undefined?"disabled":"")}</div>`:`<p class="nota">${nm(s.c)} está escolhendo quem mais brilhou.</p>`) }
  if (me<0||!pendentes("rabisco",s).includes(me)) return espera(s);
  if (s.ph==="frase") return tit("Escolha a frase secreta",s.sh?"A próxima pessoa vai ter que desenhar isso.":"Você mesmo vai desenhar isso.")+`<div class="pilha">${s.opt[me].map(f=>bt(f,{v:f},"op grande")).join("")}</div>`+campo("Ou invente a sua",60,"Usar");
  const c=s.ch[G.rabisco.dono(s,me)], u=c.st[c.st.length-1];
  if (s.ph==="desenha") return tit(`Desenhe: ${u?u.v:c.w}`,"Sem letras nem números.")+`<div class="atelie">${desenho(L.d||"",'id="pad"')}<div class="tinta" aria-label="tinta restante"><i id="nivel" style="width:${100-100*(L.d||"").length/TINTA_MAX}%"></i></div><div class="linha">${TINTAS.map((t,i)=>`<button class="cor ${(L.cor||0)===i?"on":""}" style="background:${t}" aria-label="${["preto","vermelho","azul","verde","amarelo","rosa","marrom","borracha"][i]}" data-l='["cor",${i}]'></button>`).join("")}</div><div class="linha">${["Fino","Médio","Grosso"].map((t,i)=>`<button class="${(L.esp||0)===i?"on":""}" data-l='["esp",${i}]'>${t}</button>`).join("")}<button data-u="volta">Desfazer</button><button data-u="limpa">Limpar</button></div><button class="pri" data-u="manda">Pronto, passa adiante</button></div>`;
  return tit("O que é isto?","Descreva o que você vê. A próxima pessoa só vai ler a sua frase.")+(u.d?desenho(u.d):'<p class="frase">(folha em branco)</p>')+campo("Sua descrição",60,"Mandar");
};

V.balela = (s, me) => { const q=s.qs[s.r], cab=v=>tit(q[0].replace("___",`<span class="lac">${v||""}</span>`), `Rodada ${s.r+1} de 6${s.r===5?", valendo o dobro":""}`);
  if (s.res) return cab(q[1])+`<div class="pilha">${s.o.map((o,j)=>{const v=ALL.filter(i=>s.in[i]===j); return `<div class="resp ${o.ok?"certa":""}"><b>${o.v}</b><small>${o.ok?"A verdade":o.by.length?"Balela de "+lista(o.by.map(nm)):"Balela da casa"}</small>${v.length?`<div class="linha">${v.map(selo).join("")}</div>`:""}</div>`}).join("")}</div>`+ganho(s.g);
  if (me<0||me in s.in) return cab()+espera(s);
  if (s.ph==="mente") return cab()+campo("Sua mentira para completar a frase",50,"Mentir");
  return cab()+`<p class="nota">Qual é a verdade?</p><div class="pilha">${s.o.map((o,j)=>bt(o.v+(o.by.includes(me)?" <small>(sua)</small>":""),{i:j},"op grande",o.by.includes(me)?"disabled":"")).join("")}</div>`;
};

V.boa = (s, me) => { const cab=tit(s.qs[s.r],`Rodada ${s.r+1} de 5`);
  if (s.res) return cab+`<div class="pilha">${s.a.map((a,j)=>({...a,j,n:ALL.filter(i=>s.in[i]===j)})).sort((a,b)=>b.n.length-a.n.length).map(a=>`<div class="resp ${a.n.length&&a.n.length===Math.max(...s.a.map((_,j)=>ALL.filter(i=>s.in[i]===j).length))?"certa":""}"><b>${a.v}</b><small>de ${nm(a.p)}${a.n.length===N()-1?", levou a mesa inteira":""}</small>${a.n.length?`<div class="linha">${a.n.map(selo).join("")}</div>`:""}</div>`).join("")}</div>`+ganho(s.g);
  if (me<0||me in s.in) return cab+espera(s);
  if (s.ph==="escreve") return cab+campo("Sua resposta",90,"Mandar");
  return cab+`<p class="nota">Vote na melhor.</p><div class="pilha">${s.a.map((a,j)=>bt(a.v+(a.p===me?" <small>(sua)</small>":""),{i:j},"op grande",a.p===me?"disabled":"")).join("")}</div>`;
};

V.infiltrado = (s, me) => { const T=TEMAS[s.ts[s.r]], fim=s.res, sabe=fim||(me>=0&&me!==s.inf), minha=pendentes("infiltrado",s).includes(me);
  const h=fim?(s.pego?(s.ch===s.w?`${nm(s.inf)} foi pego, mas acertou a palavra`:`Pegaram ${nm(s.inf)}!`):`${nm(s.inf)} escapou`):me<0?"Quem está perdido aqui?":me===s.inf?"Você é o infiltrado":`A palavra é ${T[s.w][0]}`;
  const p=fim?`A palavra era ${T[s.w][0]}.`:me===s.inf?"Finja que sabe. A palavra é uma destas.":`Rodada ${s.r+1} de ${s.ts.length}`;
  return tit(h,p)+`<div class="palavras"><small>${s.ts[s.r]}</small>${T.map(([w],j)=>s.ph==="caca"&&minha?bt(w,{i:j}):`<span class="${sabe&&j===s.w?"on":""} ${fim&&s.ch===j&&j!==s.w?"errou":""}">${w}</span>`).join("")}</div>
  <ul class="pistas">${s.ord.map(i=>`<li>${selo(i)}<span>${s.cl.filter(c=>c.p===i).map(c=>`<b>${c.v}</b>`).join("")||"<i>...</i>"}</span>${fim?`<small>votou em ${nm(s.in[i])}</small>`:""}</li>`).join("")}</ul>`+
  (fim?ganho(s.g):s.ph==="pista"?(minha?campo(`Sua ${s.t>=N()?"segunda ":""}pista, uma palavra`,20,"Dar pista"):`<p class="nota">Vez de ${nm(s.ord[volta(s.t)])} dar a pista.</p>`):s.ph==="voto"?(minha?`<div class="bloco"><p><b>${nm(me)}, quem é o infiltrado?</b></p><div class="linha">${ALL.filter(i=>i!==me).map(i=>bt(selo(i),{p:i},"op")).join("")}</div></div>`:'<p class="nota">Votação aberta. Discutam!</p>'):minha?'<p class="nota">Pegaram você. Toque na palavra que acha que é a secreta.</p>':`<p class="nota">${nm(s.inf)} foi pego e está tentando adivinhar a palavra.</p>`);
};

V.uma = (s, me) => { const w=s.qs[s.r].w, q=G.uma.quem(s), placar=`Palavra ${s.r+1} de ${s.qs.length}, ${s.ok} ${s.ok===1?"acerto":"acertos"}`;
  const cl=(x)=>`<div class="fichas">${s.cl.map(c=>`<div class="${c.x?"nula":""}"><b>${c.x&&!x?"anulada":c.v}</b><small>${nm(c.p)}</small></div>`).join("")}</div>`;
  if (s.res) return tit(s.hit?`Acertou! Era ${w}`:`Era ${w}`,s.v?`${nm(q)} disse \u201c${s.v}\u201d. ${placar}`:`${nm(q)} passou. ${placar}`)+cl(true)+(!s.hit&&s.v?`<p class="nota">${bt("A mesa aceita como certo",{t:"aceita"})}</p>`:"");
  if (s.ph==="dica") { if(me===q) return tit("Você vai adivinhar",placar)+`<p class="nota">Os outros estão escrevendo pistas. Pistas repetidas somem.</p>`+`<div class="rodinha">${pendentes("uma",s).map(i=>`<div>${mee(i)}<b>${nm(i)}</b></div>`).join("")}</div>`; if(me<0||me in s.in) return espera(s); return tit(w,`${nm(q)} precisa adivinhar. ${placar}`)+campo("Sua pista, uma palavra que ninguém mais vá escrever",20,"Mandar") }
  if (me===q) return tit("Qual é a palavra?",placar)+cl()+campo("Seu chute",30,"Chutar")+`<p class="nota">${bt("Passar",{passa:1})}</p>`;
  return tit(me<0?"Hora do chute":w,`${nm(q)} está pensando. ${placar}`)+cl(true);
};

const regua = (s, marcas, alvo, v) => `<div class="regua" data-live style="--v:${v??50}"><div class="tubo">${alvo!==undefined?[25,17,10,4].map((d,i)=>`<i class="z z${i}" style="left:${Math.max(0,alvo-d)}%;right:${Math.max(0,100-alvo-d)}%"></i>`).join(""):""}${v!==undefined?'<i class="ponteiro"></i>':""}${marcas.map(([i,x],j)=>`<span class="marca" style="left:${x}%;top:${j%2?"100%":"-34px"}">${mee(i)}</span>`).join("")}</div><div class="pontas"><b>${s.qs[s.r][0]}</b><b>${s.qs[s.r][1]}</b></div></div>`;
V.termo = (s, me) => { const m=G.termo.med(s), n=`Rodada ${s.r+1} de ${s.qs.length}`;
  if (s.res) return tit(`\u201c${s.pista}\u201d`,`Pista de ${nm(m)}. ${n}`)+regua(s,ALL.filter(i=>i!==m).map(i=>[i,s.in[i]]),s.alvo)+ganho(s.g);
  if (s.ph==="dica") return me===m?tit("Dê uma pista que caiba neste ponto",`Entre ${s.qs[s.r][0]} e ${s.qs[s.r][1]}. ${n}`)+regua(s,[],s.alvo)+campo("Sua pista, sem números",50,"Dar pista"):tit(`${nm(m)} está vendo o ponto secreto`,n)+regua(s,[]);
  if (me<0||me===m||me in s.in) return tit(`\u201c${s.pista}\u201d`,`Pista de ${nm(m)}`)+regua(s,[],me===m?s.alvo:undefined)+`<p class="nota">Falta marcar: ${lista(pendentes("termo",s).map(nm))}.</p>`;
  const v=L.v??50; return tit(`\u201c${s.pista}\u201d`,`${nm(me)}, onde isso fica? Pista de ${nm(m)}. ${n}`)+regua(s,[],undefined,v)+`<div class="bloco"><label for="val" class="so">Posição na escala</label><input type="range" id="val" min="0" max="100" value="${v}" data-m="v"><button class="pri" data-u="mira">Marcar aqui</button></div>`;
};

const DUPLA = ["azul","verde"];
V.dupla = (s, me) => { const t=s.tm, mestre=me>=0&&(me===G.dupla.mestre(s,0)||me===G.dupla.mestre(s,1)), ve=s.res||mestre, minha=pendentes("dupla",s).includes(me);
  const h=s.res?(s.bomba?`Bomba! Ponto do time ${DUPLA[s.v]}`:`O time ${DUPLA[s.v]} fechou`):s.ph==="dica"?(minha?"Dê uma pista ao seu time":`${nm(G.dupla.mestre(s,t))} está bolando a pista`):`${s.d.v}, ${s.d.n}`;
  const p=s.res?`Partida ${s.r+1} de 2`:s.ph==="chuta"?`Vez de ${lista(G.dupla.agentes(s,t).map(nm))}, time ${DUPLA[t]}. Restam ${s.d.left} toques.`:`Time ${DUPLA[t]} joga. Partida ${s.r+1} de 2`;
  return tit(h,p)+`<div class="linha centro">${[0,1].map(x=>`<span class="resta t${x}">${lista(ALL.filter(i=>i%2===x).map(nm))}: faltam ${G.dupla.resta(s,x)}</span>`).join("")}</div>
  <div class="codigo">${s.w.map((w,j)=>{const c=s.op[j]||ve?"t"+s.key[j]:"", a=s.op[j]?"aberta":""; return minha&&s.ph==="chuta"&&!s.op[j]?(L.c===j?bt(`${w}<small>Confirmar</small>`,{i:j},"certeza"):sel(w,"c",j)):`<span class="${c} ${a}">${w}${s.key[j]===3&&(s.op[j]||ve)?"<small>bomba</small>":""}</span>`}).join("")}</div>`+
  (s.res?"":minha&&s.ph==="dica"?`<div class="bloco"><p><b>Quantas palavras a pista liga?</b></p><div class="linha">${[1,2,3,4,5].map(n=>`<button class="${(L.n||2)===n?"on":""}" data-l='["n",${n}]'>${n}</button>`).join("")}</div>${campo("Pista, uma palavra",22,"Dar pista",{n:L.n||2})}</div>`:minha?`<p class="nota">Toque numa palavra e confirme. ${s.d.hit?bt("Parar por aqui",{para:1}):""}</p>`:"")+
  (s.log.length?`<p class="nota">Pistas dadas: ${s.log.map(x=>`<span class="resta t${x.t}">${x.v}, ${x.n}</span>`).join(" ")}</p>`:"");
};

V.dado = (s, me) => { const b=s.bid, T=G.dado.total(s), minha=pendentes("dado",s).includes(me);
  const h=s.res?(s.lose===s.quem?`${nm(s.quem)} duvidou à toa`:`${nm(s.lose)} foi pego mentindo`):minha?(b?"Suba a aposta ou duvide":"Abra a rodada"):`Vez de ${nm(s.cur)}`;
  const aposta=b?`<div class="aposta"><b>${b.q}</b><span>×</span>${dadoSvg(b.f)}<small>aposta de ${nm(b.by)}</small></div>`:`<div class="aposta vazia"><small>Sem aposta ainda. ${T} dados na mesa.</small></div>`;
  const copos=`<ul class="copos">${ALL.map(i=>`<li class="${s.n[i]?"":"fora"} ${!s.res&&s.cur===i?"vez":""}">${selo(i)}<span class="dados">${s.n[i]?(s.res||i===me?s.d[i].map(d=>dadoSvg(d,s.res&&b&&(d===b.f||d===1)?"bate":"")).join(""):'<i class="tapado"></i>'.repeat(s.n[i])):"<small>fora do jogo</small>"}</span></li>`).join("")}</ul>`;
  if (s.res) return tit(h,`Havia ${s.real} na mesa, contando os coringas. ${nm(s.lose)} perde um dado.`)+(tem3d?"":aposta+copos);
  let ui=""; if(minha){ let q=L.q, f=L.f; if(q===undefined){ q=b?b.q:Math.max(1,Math.round(T/4)); f=b?(b.f<6?b.f+1:2):2; if(b&&b.f===6) q++; L.q=q; L.f=f } const ok=G.dado.vale(s,q,f);
    ui=`<div class="bloco"><div class="linha centro"><button data-l='["q",${Math.max(1,q-1)}]' aria-label="menos">&minus;</button><b class="num">${q}</b><button data-l='["q",${Math.min(T,q+1)}]' aria-label="mais">+</button></div><div class="linha centro">${[2,3,4,5,6].map(x=>`<button class="face ${f===x?"on":""}" data-l='["f",${x}]'>${dadoSvg(x)}</button>`).join("")}</div><div class="linha centro">${bt(`Apostar ${q} de ${f}`,{t:"lance",q,f},"pri",ok?"":"disabled")}${b?bt("Duvido!",{t:"duvido"},"perigo"):""}</div></div>` }
  return tit(h,`${T} dados na mesa. O 1 é coringa.`)+(tem3d?(b?`<p class="nota">Aposta na mesa: <b>${b.q} de ${b.f}</b>, de ${nm(b.by)}.</p>`:"")+(me>=0&&s.n[me]?`<div class="meus"><small>Seus dados</small><div class="linha centro">${s.d[me].map(d=>dadoSvg(d)).join("")}</div></div>`:""):aposta+copos)+ui;
};

const pao = c => { const n=G.fila.pao(c); return `<i class="paes">${"<s></s>".repeat(n)}</i>` };
const cartaPao = (c, x="", tag="span", at="") => `<${tag} class="cp p${G.fila.pao(c)} ${x}" ${at}><b>${c}</b>${pao(c)}</${tag}>`;
V.fila = (s, me) => { const leva=s.ph==="leva", quem=leva?s.q[0].p:-1, minha=pendentes("fila",s).includes(me), novas=new Map(s.last.map(x=>[x.c,x.p]));
  const h=s.res?"Acabou o pão desta mão":leva?`${nm(quem)} tirou ${s.q[0].c} e precisa levar uma fila`:minha?"Escolha uma carta":me>=0&&me in s.in?"Carta na mesa, virada":"Todos escolhendo";
  return tit(h,`Mão ${s.h+1} de 2`)+(tem3d?(leva&&minha?`<div class="linha centro">${s.f.map((f,j)=>bt(`Fila ${j+1}: queima ${G.fila.soma(f)}`,{f:j},"pri")).join("")}</div>`:""):`<div class="filas">${s.f.map((f,j)=>`<div class="fl">${f.map(c=>cartaPao(c,novas.has(c)?"nova":"","span",novas.has(c)?`style="--c:${CORES[novas.get(c)]}"`:"")).join("")}${'<span class="cp vaga"></span>'.repeat(5-f.length)}${leva&&minha?bt(`Levar (${G.fila.soma(f)})`,{f:j},"pri"):""}</div>`).join("")}</div>`)+
  (s.last.length?`<p class="nota">${s.last.map(x=>`<b>${nm(x.p)}</b> ${x.c}${x.b?`, queimou ${x.b}`:""}`).join(" · ")}</p>`:"")+
  (me>=0&&s.m[me].length?`<div class="mao">${s.m[me].map(c=>!leva&&minha?cartaPao(c,"","button",J({c})):cartaPao(c,s.in[me]===c?"nova":"apagada")).join("")}</div>`:"");
};

const cartaBar = c => c.v ? `<span class="cb"><b>${c.v}</b><small>petiscos</small></span>` : `<span class="cb treta"><svg viewBox="0 0 100 100" aria-hidden="true">${ICONE[c.t]}</svg><small>${TRETAS[c.t]}</small></span>`;
V.saideira = (s, me) => { const minha=pendentes("saideira",s).includes(me), risco=Math.round(G.saideira.risco(s)*100);
  const h=s.res?(s.caiu?`${s.msg} de novo! ${lista(s.caiu.map(nm))} ${s.caiu.length>1?"perderam":"perdeu"} tudo`:"Todo mundo foi para casa"):minha?"Mais uma ou vai para casa?":me>=0&&!s.on.includes(me)?"Você já está em casa":"A mesa decide em segredo";
  return tit(h,`Noite ${s.n} de 5`)+(tem3d?(s.tb.some(c=>!c.v)?`<p class="nota tretas">${s.tb.filter(c=>!c.v).map(c=>`<span>${TRETAS[c.t]}</span>`).join("")}</p>`:""):`<div class="bar">${s.tb.map(cartaBar).join("")}</div>`)+`<ul class="copos">${ALL.map(i=>`<li class="${s.on.includes(i)?"":"fora"}">${selo(i)}<span>${s.on.includes(i)?`<b>${s.pot[i]}</b> na mão`:s.res&&s.caiu&&s.caiu.includes(i)?"perdeu tudo":"em casa"}</span></li>`).join("")}</ul>`+
  (s.dec&&!s.res?`<p class="nota">Na última carta: ${Object.keys(s.dec).map(i=>`${nm(+i)} ${s.dec[i]==="fica"?"ficou":"foi embora"}`).join(", ")}.</p>`:"")+
  (s.res?"":`<p class="nota">Sobras na mesa: <b>${s.sobra}</b>. Chance de a treta repetir na próxima carta: <b>${risco}%</b>.</p>`)+
  (minha?`<div class="linha centro duelo">${bt("Mais uma!",{v:"fica"},"pri")}${bt(`Ir para casa com ${s.pot[me]}`,{v:"vaza"})}</div>`:"");
};

const pecaSvg = (cs, cor) => { const w=Math.max(...cs.map(c=>c[0]))+1, h=Math.max(...cs.map(c=>c[1]))+1; return `<svg viewBox="0 0 ${w*10} ${h*10}" style="width:${w*13}px;height:${h*13}px" aria-hidden="true">${cs.map(([x,y])=>casa(x*10,y*10,cor)).join("")}</svg>` };
const casa = (x,y,c,o="") => `<g ${o}><rect x="${x+.4}" y="${y+.4}" width="9.200" height="9.200" rx="1.200" fill="${c}"/><rect x="${x+6.600}" y="${y+.4}" width="3" height="9.200" rx="1" fill="#000" opacity=".2"/><path d="M${x+2} ${y+2.500}h1.600v2h-1.600Zm2.600 0h1.600v2h-1.600Zm-2.600 3.500h1.600v2h-1.600Zm2.600 0h1.600v2h-1.600Z" fill="#fff" opacity=".85"/></g>`;
V.quarteirao = (s, me) => { const minha=s.cur===me&&!s.over, i=me<0?s.cur:me; let gh="", ok=false, cs=null;
  if (minha&&L.p!==undefined&&s.m[me].includes(L.p)) { const os=ORI[L.p]; cs=os[(L.o||0)%os.length]; const w=Math.max(...cs.map(c=>c[0])), h=Math.max(...cs.map(c=>c[1])); if(L.cx!==undefined){ L.x=Math.max(0,Math.min(13-w,L.cx-(w>>1))); L.y=Math.max(0,Math.min(13-h,L.cy-(h>>1))); ok=G.quarteirao.cabe(s,me,cs,L.x,L.y); gh=cs.map(([x,y])=>casa((L.x+x)*10,(L.y+y)*10,ok?CORES[me]:"#D7261E",`opacity="${ok?.8:.55}"`)).join("") } }
  const qs=minha?G.quarteirao.quinas(s,me):[];
  L.fant=minha&&cs&&L.cx!==undefined?{cs,x:L.x,y:L.y,ok}:null;
  return tit(minha?(L.p===undefined?"Escolha um prédio":L.cx===undefined?"Toque no terreno para posicionar":ok?"Pode construir":"Aí não cabe"):`${nm(s.cur)} está construindo`,minha?(tem3d?"Arraste pelo terreno. Os pontos mostram onde dá para encostar.":"Os pontos mostram as quinas onde você pode encostar."):"")+
  (tem3d?"":`<svg id="lote" class="lote" viewBox="-1 -1 142 142" role="img" aria-label="terreno"><rect x="-1" y="-1" width="142" height="142" rx="3" fill="#C9CEC4"/>${[...s.b].map((c,j)=>{const x=j%14*10,y=(j/14|0)*10; return c==="."?`<rect x="${x+.4}" y="${y+.4}" width="9.200" height="9.200" rx="1" fill="#EEF1EA"/>`:casa(x,y,CORES[c],s.u&&s.u.includes(j)?'class="nv"':"")}).join("")}${qs.map(([x,y])=>`<circle cx="${x*10+5}" cy="${y*10+5}" r="1.800" fill="${CORES[me]}"/>`).join("")}${gh}</svg>`)+
  (minha?`<div class="linha centro"><button data-u="gira" ${cs?"":"disabled"}>Girar</button><button data-u="vira" ${cs?"":"disabled"}>Espelhar</button>${bt("Construir",{p:L.p,o:(L.o||0)%(cs?ORI[L.p].length:1),x:L.x,y:L.y},"pri",ok?"":"disabled")}</div>`:"")+
  `<div class="pecas" style="--c:${CORES[i]}">${s.m[i].slice().sort((a,b)=>FORMAS[b].length-FORMAS[a].length).map(p=>minha?`<button class="${L.p===p?"on":""}" aria-label="prédio de ${FORMAS[p].length}" data-l='["p",${p}]'>${pecaSvg(L.p===p&&cs?cs:ORI[p][0],CORES[i])}</button>`:`<span>${pecaSvg(ORI[p][0],CORES[i])}</span>`).join("")}</div>`;
};

const diz = p => p.map(x=>Array.isArray(x)?`<b>${nm(x[0])}</b>`:x).join("");
const oque = s => { const a=s.a, A=ACOES[a.x]; return `${nm(a.by)} quer ${A.n.toLowerCase()}${a.tg!==null?` em ${nm(a.tg)}`:""}${A.role!==undefined?`, dizendo ser ${PAPEIS[A.role].n}`:""}` };
const respostas = (s, i) => { const barra=G.golpe.podeBarrar(s,i), d=`data-s="${i}"`; return `${s.ph==="barrou"||s.duv?bt("Duvido!",{t:"duvido"},"perigo",d):""}${barra.map(r=>bt(`Barrar como ${PAPEIS[r].n}`,{t:"barra",r},"",d)).join("")}` };
V.golpe = (s, me, grupo) => { const pd=pendentes("golpe",s), minha=pd.includes(me);
  let h="", ui="";
  if (s.ph==="vez") { h=minha?"Sua vez. Qual é o plano?":`Vez de ${nm(s.cur)}`;
    if(minha){ const c=s.c[me], al=ALL.filter(i=>i!==me&&s.h[i].length); ui=L.x&&ACOES[L.x].alvo?`<div class="bloco"><p><b>${ACOES[L.x].n} em quem?</b></p><div class="linha">${al.map(i=>bt(selo(i),{x:L.x,tg:i},"op",L.x==="fofoca"&&!s.c[i]?"disabled":"")).join("")}</div><button data-l='["x",null]'>Voltar</button></div>`:
      `<div class="acoes">${Object.entries(ACOES).map(([k,A])=>{const no=c<(A.custo||0)||(c>=10&&k!=="golpe"), t=`<b>${A.n}</b><small>${A.d}</small>${A.role!==undefined&&!s.h[me].includes(A.role)?'<em>blefe</em>':""}`; return A.alvo?`<button data-l='["x","${k}"]' ${no?"disabled":""}>${t}</button>`:bt(t,{x:k},"",no?"disabled":"")}).join("")}</div>` } }
  else if (s.ph==="reage"||s.ph==="barrou") { h=s.ph==="reage"?oque(s):`${nm(s.b.by)} barrou, dizendo ser ${PAPEIS[s.b.r].n}`;
    if(grupo) ui=`<div class="bloco"><p><b>Alguém reage?</b></p>${grupo.map(i=>`<div class="reage">${selo(i)}<div class="linha">${respostas(s,i)}<button data-l='["peek",${L.peek===i?-1:i}]'>${L.peek===i?"Esconder":"Espiar"}</button></div>${L.peek===i?`<div class="linha">${s.h[i].map(r=>cartaGolpe(r)).join("")}</div>`:""}</div>`).join("")}<button class="pri" data-todos>Ninguém reage, segue</button></div>`;
    else if(minha) ui=`<div class="linha centro duelo">${respostas(s,me)}${bt("Deixar passar",{t:"ok"},"pri")}</div>`; else ui=`<p class="nota">Esperando ${lista(pd.map(nm))} reagir.</p>` }
  else if (s.ph==="perde") { h=minha?"Você perdeu uma carta. Qual vai embora?":`${nm(s.quem)} escolhe a carta que perde`; if(minha) ui=`<div class="linha centro">${s.h[me].map((r,j)=>`<button class="nu" ${J({c:j})}>${cartaGolpe(r)}</button>`).join("")}</div>` }
  else if (s.ph==="troca") { const n=minha?s.h[me].length-2:0, c=L.tr||[]; h=minha?`Fique com ${n} ${n>1?"cartas":"carta"}`:`${nm(s.a.by)} está trocando cartas`; if(minha) ui=`<div class="linha centro">${s.h[me].map((r,j)=>`<button class="nu ${c.includes(j)?"on":""}" aria-pressed="${c.includes(j)}" data-tr="${j}">${cartaGolpe(r)}</button>`).join("")}</div><p class="nota">${bt("Ficar com estas",{c},"pri",c.length===n?"":"disabled")}</p>` }
  const fl=s.fl?`${nm(s.fl.dono)} ${s.fl.tem?"mostrou":"não tinha"} ${PAPEIS[s.fl.r].n}.`:"";
  return tit(h,fl)+(tem3d?(s.x.flat().length?`<p class="nota">Já caíram: ${s.x.flatMap((l,i)=>l.map(r=>`<b>${PAPEIS[r].n}</b> de ${nm(i)}`)).join(", ")}.</p>`:""):`<div class="predio">${ALL.map(i=>`<div class="ap ${s.h[i].length?"":"fora"} ${pd.includes(i)?"vez":""}">${selo(i)}<div class="linha">${s.h[i].map(()=>cartaGolpe(-1,"p")).join("")}${s.x[i].map(r=>cartaGolpe(r,"p morta")).join("")}</div><span class="moedas"><b>${s.c[i]}</b> ${s.c[i]===1?"moeda":"moedas"}</span></div>`).join("")}</div>`)+ui+
  (me>=0&&s.h[me].length&&s.ph!=="troca"&&!(s.ph==="perde"&&minha)?`<div class="minhas"><small>Suas cartas</small><div class="linha centro">${s.h[me].map(r=>cartaGolpe(r)).join("")}</div></div>`:"")+
  (s.log.length?`<ol class="log">${s.log.slice(-5).map(p=>`<li>${diz(p)}</li>`).join("")}</ol>`:"")+
  `<details class="cola"><summary>Quem faz o quê</summary><ul>${PAPEIS.map(p=>`<li><b>${p.n}:</b> ${p.d}</li>`).join("")}</ul></details>`;
};

const ficha = (k,D,s,me) => bt(`<b>${D.nome}</b><small>${D.d}</small>`,{d:k},"dado-op",s.mo[me]<(D.custo||0)?"disabled":"");
V.role = (s, me) => { const minha=pendentes("role",s).includes(me), ord=ALL.slice().sort((a,b)=>s.ca[b]-s.ca[a]||s.mo[b]-s.mo[a]), f=me>=0?G.role.falta(s,me):0;
  const placar=`<ol class="ranque">${ord.map((i,n)=>`<li>${selo(i)}<span><i class="caneco"></i><b>${s.ca[i]}</b></span><span><i class="moeda"></i><b>${s.mo[i]}</b></span></li>`).join("")}</ol>`, rod=`Rodada ${s.r+1} de ${s.tot}`;
  if (s.ph==="anda") return tit("Todo mundo andou",rod)+`<ul class="fatos">${s.ev.map(e=>`<li>${selo(e.i)}<b class="tirou">${e.d}</b><span>${e.t.length?e.t.map(diz).join(". "):e.g>0?`+${e.g} moedas`:e.g<0?`${e.g} moedas`:"nada demais"}</span></li>`).join("")}</ul><p class="nota">Já vem minigame.</p>`;
  if (s.ph==="premio") return tit(`${lista(ALL.filter(i=>s.g[i]===10).map(nm))} ${s.g.filter(x=>x===10).length>1?"venceram":"venceu"} ${G[s.mini.g].nome}`,rod)+ganho(s.g)+placar;
  if (minha) return tit("Escolha o seu dado",`${rod}. O garçom está a ${f} ${f===1?"casa":"casas"} de você.`)+`<div class="tres-dados">${Object.entries(DADOS).map(([k,D])=>ficha(k,D,s,me)).join("")}</div>`+(s.mo[me]>=PRECO?`<p class="nota">Você tem moedas para um caneco. Passe pelo garçom!</p>`:`<p class="nota">O caneco custa ${PRECO} moedas. Você tem ${s.mo[me]}.</p>`)+placar;
  return tit(me<0?"Escolhendo os dados":"Dado escolhido",rod)+`<p class="nota">Falta ${lista(pendentes("role",s).map(nm))}.</p>`+placar;
};
