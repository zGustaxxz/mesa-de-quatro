// Motores dos jogos de mesa (os de arena estão em arena.js). Sem DOM aqui: cada jogo é
//   start(draw) -> estado | pend(s) -> cadeiras que devem agir | act(s, i, a) -> string de erro ou nada
//   next(s) -> avança telas de resultado (s.res) | bot(s, i) -> ação do robô
//   priv(s) -> a tela atual tem segredo? | s.pts define o ranking | s.over encerra
const ALL = [0,1,2,3]; // cadeiras da mesa atual, de 2 a 10; mesa(n) ajusta
const mesa = n => { ALL.length=0; for(let i=0;i<n;i++) ALL.push(i) };
const N = () => ALL.length, volta = i => ((i%N())+N())%N();
const R = n => Math.floor(Math.random()*n);
const pick = a => a[R(a.length)];
const shuf = a => { a = a.slice(); for (let i=a.length-1;i>0;i--){const j=R(i+1);[a[i],a[j]]=[a[j],a[i]]} return a };
const norm = t => String(t??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const stem = t => norm(t).replace(/ /g,"").replace(/(oes|aes)$/,"ao").replace(/s$/,"");
const phase = (s, nome, res) => { s.ph = nome; s.k = (s.k||0)+1; s.res = !!res; };
const falta = (s, quem=ALL) => quem.filter(i => !(i in s.in));
const txt = (v, max) => String(v??"").replace(/\s+/g," ").trim().slice(0,max);
const int = (v, a, b) => Number.isInteger(v) && v>=a && v<=b;
const guarda = (loja, k, v) => { try { v===null?loja().removeItem(k):loja().setItem(k, JSON.stringify(v)) } catch {} };
const pega = (loja, k) => { try { return JSON.parse(loja().getItem(k)) } catch { return null } };
const ses = () => sessionStorage, loc = () => localStorage;
const dist = (a,b) => { const d=[...Array(b.length+1).keys()]; for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!==b[j-1]));p=t}} return d[b.length] };
const igual = (a,b) => { a=stem(a); b=stem(b); return !!a && (a===b || (b.length>4 && dist(a,b)<=1)) };
const TODAS = Object.entries(TEMAS).flatMap(([t,l]) => l.map(([w,c]) => ({t,w,c})));
const zero = () => ALL.map(()=>0);

const G = {};

/* ---------- Telefone Rabiscado ---------- */
G.rabisco = {
  nome:"Telefone Rabiscado", n:[3,10], cor:"#FF7DB0", tinta:"#221C1A", tipo:"Desenho", min:15, humanos:true, ref:"Telestrations, Gartic Phone",
  regra:["Cada um escolhe uma frase secreta.","Alguém desenha, o seguinte adivinha pelo desenho, o outro desenha o palpite, e assim vai.","No fim, o álbum abre e a mesa vê onde tudo desandou.","O dono da frase dá um coração (+2) para quem mais brilhou. Se a frase chegou inteira, ele e o último a adivinhar ganham +1."],
  start(draw){ const f=draw("frases",FRASES,N()*3); const s={np:N()===3?2:4,sh:N()===4?0:1,in:{},opt:ALL.map(i=>f.slice(i*3,i*3+3)),ch:ALL.map(()=>({w:"",st:[]})),step:0,pts:zero()}; phase(s,"frase"); return s },
  dono:(s,i)=>volta(i-s.step+1-s.sh), // com 4 na mesa, cada um desenha a própria frase, senão a volta terminaria no dono
  pend:s=>s.ph==="album"?[s.c]:falta(s),
  priv:s=>s.ph!=="album",
  act(s,i,a){
    if(s.ph==="frase"){ const v=txt(a.v,60); if(v.length<3) return "Escreva uma frase com pelo menos 3 letras."; s.ch[i].w=v; s.in[i]=1; }
    else if(s.ph==="desenha"){ if(typeof a.v!=="string"||!/^[A-Za-z0-9\-_.]{0,3600}$/.test(a.v)) return "Esse desenho não coube. Apague um pouco."; s.ch[this.dono(s,i)].st.push({p:i,d:a.v}); s.in[i]=1; }
    else if(s.ph==="chuta"){ const v=txt(a.v,60); if(!v) return "Escreva o que você viu, mesmo que seja absurdo."; s.ch[this.dono(s,i)].st.push({p:i,v}); s.in[i]=1; }
    else { if(!int(a.p,0,N()-1)||a.p===i) return "Escolha outra pessoa."; s.pts[a.p]+=2; if(a.ok){s.pts[i]++; s.pts[s.ch[i].st[s.np-1].p]++} s.c++; if(s.c===N()) s.over=true; else phase(s,"album"); return; }
    if(!falta(s).length){ s.in={}; s.step++; if(s.step>s.np){ s.c=0; phase(s,"album") } else phase(s, s.step%2?"desenha":"chuta"); }
  },
  bot(s,i){ if(s.ph==="frase") return {v:s.opt[i][0]}; if(s.ph==="desenha") return {v:""}; if(s.ph==="chuta") return {v:pick(["Não faço ideia","Uma batata","Meu ex"])}; return {p:pick(ALL.filter(x=>x!==i)),ok:false} },
};

/* ---------- Balela ---------- */
G.balela = {
  nome:"Balela", n:[2,10], cor:"#1F5BE0", tinta:"#fff", tipo:"Blefe", min:12, ref:"Fibbage, Academia",
  regra:["Aparece um fato real e absurdo com um pedaço faltando.","Todos inventam uma mentira convincente para completar.","As mentiras se misturam com a verdade e cada um vota.","Achar a verdade vale 2. Cada pessoa enganada pela sua mentira vale 1. A última rodada vale o dobro."],
  start(draw){ const s={r:0,qs:draw("balelas",BALELAS,6),pts:zero(),in:{}}; phase(s,"mente"); return s },
  pend:s=>s.res?[]:falta(s), priv:s=>!s.res,
  act(s,i,a){
    const [,v,f,al]=s.qs[s.r];
    if(s.ph==="mente"){ const m=txt(a.v,50); if(!m) return "Escreva uma mentira."; if([v,...al].some(x=>igual(m,x))) return "Opa, essa é a verdade! Invente outra."; s.in[i]=m;
      if(!falta(s).length){ const o=[{v,by:[],ok:true}]; ALL.forEach(p=>{const e=o.find(x=>!x.ok&&stem(x.v)===stem(s.in[p])); e?e.by.push(p):o.push({v:s.in[p],by:[p]})}); shuf(f).forEach(x=>{ if(o.length<Math.max(5,N()+2)&&!o.some(y=>stem(y.v)===stem(x))) o.push({v:x,by:[]}) }); s.o=shuf(o); s.in={}; phase(s,"vota"); } }
    else { const o=s.o[a.i]; if(!o) return "Escolha uma opção."; if(o.by.includes(i)) return "Essa é a sua. Vote em outra."; s.in[i]=a.i;
      if(!falta(s).length){ const x=s.r===5?2:1; s.g=zero(); ALL.forEach(p=>{const e=s.o[s.in[p]]; if(e.ok) s.g[p]+=2*x; e.by.forEach(q=>s.g[q]+=x)}); s.g.forEach((g,p)=>s.pts[p]+=g); phase(s,"res",true); } }
  },
  next(s){ if(++s.r===6) return s.over=true; s.in={}; phase(s,"mente") },
  bot(s,i){ if(s.ph==="mente") return {v:s.qs[s.r][2][i%3]}; const o=s.o.map((_,j)=>j).filter(j=>!s.o[j].by.includes(i)); return {i:Math.random()<.3?s.o.findIndex(x=>x.ok):pick(o)} },
};

/* ---------- Manda a Boa ---------- */
G.boa = {
  nome:"Manda a Boa", n:[3,10], cor:"#221C1A", tinta:"#fff", tipo:"Humor", min:10, ref:"Quiplash, Cartas Contra a Humanidade",
  regra:["A mesa recebe uma frase para completar.","Cada um manda a resposta mais engraçada que conseguir.","As respostas aparecem sem nome e todos votam (menos na própria).","Cada voto vale 1. Levar todos os votos possíveis dá +2 de bônus."],
  start(draw){ const s={r:0,qs:draw("boas",BOAS,5),pts:zero(),in:{}}; phase(s,"escreve"); return s },
  pend:s=>s.res?[]:falta(s), priv:s=>!s.res,
  act(s,i,a){
    if(s.ph==="escreve"){ const v=txt(a.v,90); if(!v) return "Manda qualquer coisa, mas manda."; s.in[i]=v; if(!falta(s).length){ s.a=shuf(ALL).map(p=>({p,v:s.in[p]})); s.in={}; phase(s,"vota") } }
    else { const o=s.a[a.i]; if(!o) return "Escolha uma resposta."; if(o.p===i) return "Votar em si mesmo não vale."; s.in[i]=a.i;
      if(!falta(s).length){ s.g=zero(); ALL.forEach(p=>s.g[s.a[s.in[p]].p]++); s.g=s.g.map(v=>v===N()-1?v+2:v); s.g.forEach((g,p)=>s.pts[p]+=g); phase(s,"res",true) } }
  },
  next(s){ if(++s.r===5) return s.over=true; s.in={}; phase(s,"escreve") },
  bot(s,i){ if(s.ph==="escreve"){ s.u=s.u||[]; const v=pick(TIRADAS); return {v} } return {i:pick(s.a.map((_,j)=>j).filter(j=>s.a[j].p!==i))} },
};

/* ---------- O Infiltrado ---------- */
G.infiltrado = {
  nome:"O Infiltrado", n:[3,10], cor:"#0B8A50", tinta:"#fff", tipo:"Dedução", min:12, ref:"The Chameleon, Spyfall, Undercover",
  regra:["Todos sabem a palavra secreta, menos um: o infiltrado.","Na sua vez, dê uma pista de uma palavra. São duas voltas, ou uma só em mesa grande ou cheia de robôs.","Se a pista for óbvia, o infiltrado descobre. Se for vaga, desconfiam de você.","Todos votam. Pego no voto, o infiltrado ainda pode chutar a palavra. Escapar vale 3. Pegar vale 2, ou 1 se ele acertar o chute (e ele leva 2)."],
  start(draw,gente=4){ const nr=N()>6?3:4, s={r:0,ts:draw("temas",Object.keys(TEMAS),nr),pts:zero(),tot:N()*(gente>2&&N()<7?2:1)}; this.roda(s); return s },
  roda(s){ s.w=R(10); s.inf=R(N()); const f=R(N()); s.ord=ALL.map(i=>volta(f+i)); s.t=0; s.cl=[]; s.in={}; phase(s,"pista") },
  pend:s=>s.res?[]:s.ph==="pista"?[s.ord[volta(s.t)]]:s.ph==="voto"?falta(s):[s.inf], priv:s=>!s.res,
  act(s,i,a){ const T=TEMAS[s.ts[s.r]];
    if(s.ph==="pista"){ const v=txt(a.v,20); if(!v||/\s/.test(v)) return "A pista tem que ser uma palavra só."; if(i!==s.inf&&igual(v,T[s.w][0])) return "Aí você entrega a palavra!"; if(s.cl.some(c=>stem(c.v)===stem(v))) return "Já deram essa pista."; s.cl.push({p:i,v}); if(++s.t===s.tot) phase(s,"voto"); else phase(s,"pista"); }
    else if(s.ph==="voto"){ if(!int(a.p,0,N()-1)||a.p===i) return "Vote em outra pessoa."; s.in[i]=a.p; if(!falta(s).length){ const c=zero(); ALL.forEach(p=>c[s.in[p]]++); const m=Math.max(...c); s.pego=c[s.inf]===m&&c.filter(x=>x===m).length===1; if(s.pego) phase(s,"caca"); else { s.g=zero(); s.g[s.inf]=3; this.fim(s) } } }
    else { if(!int(a.i,0,9)) return "Escolha uma palavra."; s.ch=a.i; const ok=a.i===s.w; s.g=ALL.map(p=>p===s.inf?(ok?2:0):(ok?1:2)); this.fim(s) }
  },
  fim(s){ s.g.forEach((g,p)=>s.pts[p]+=g); phase(s,"res",true) },
  next(s){ if(++s.r===s.ts.length) return s.over=true; delete s.ch; this.roda(s) },
  bot(s,i){ const T=TEMAS[s.ts[s.r]], usadas=s.cl.map(c=>stem(c.v));
    if(s.ph==="pista"){ const livres=l=>l.filter(c=>!usadas.includes(stem(c))); let l=[]; if(i!==s.inf) l=livres(T[s.w][1]); else { const alvo=T.filter(t=>t[1].some(c=>usadas.includes(stem(c)))); l=livres((alvo.length?pick(alvo):pick(T))[1]) } return {v:l.length?pick(l):pick(["clássico","comum","grande","popular","antigo","curioso","famoso","brasileiro","simples","forte"].filter(x=>!usadas.includes(x)))} }
    if(s.ph==="voto"){ const bons=T[s.w][1].map(stem), sus=ALL.filter(p=>p!==i).map(p=>({p,x:Math.random()*1.5+(i===s.inf?0:s.cl.filter(c=>c.p===p&&!bons.includes(stem(c.v))).length)})); return {p:sus.sort((a,b)=>b.x-a.x)[0].p} }
    const n=T.map(t=>t[1].filter(c=>usadas.includes(stem(c))).length); return {i:n.indexOf(Math.max(...n))} },
};

/* ---------- Uma Só ---------- */
G.uma = {
  nome:"Uma Só", n:[3,10], cor:"#D7261E", tinta:"#fff", tipo:"Cooperativo", min:12, coop:true, ref:"Just One",
  regra:["Todos jogam juntos. Uma pessoa tenta adivinhar a palavra.","Os outros escrevem, sem combinar, uma pista de uma palavra.","Pistas iguais se anulam e somem antes de o adivinhador ver.","São 8 palavras (ou uma por pessoa, se houver mais gente). Fujam do óbvio, mas não tanto."],
  start(draw){ const s={r:0,qs:draw("umas",TODAS,Math.max(8,N())),pts:zero(),ok:0,in:{},hist:[]}; phase(s,"dica"); return s },
  quem:s=>volta(s.r), dicas:s=>ALL.filter(i=>i!==volta(s.r)),
  pend(s){ return s.res?[]:s.ph==="dica"?falta(s,this.dicas(s)):[this.quem(s)] }, priv:s=>!s.res,
  act(s,i,a){ const w=s.qs[s.r].w;
    if(s.ph==="dica"){ const v=txt(a.v,20); if(!v||/\s/.test(v)) return "Uma palavra só."; if(igual(v,w)||(stem(v).length>3&&stem(w).includes(stem(v)))||stem(v).includes(stem(w))) return "Não vale usar a própria palavra."; s.in[i]=v;
      if(!falta(s,this.dicas(s)).length){ s.cl=this.dicas(s).map(p=>({p,v:s.in[p],x:this.dicas(s).some(q=>q!==p&&stem(s.in[q])===stem(s.in[p]))})); phase(s,"chute") } }
    else if(s.ph==="chute"){ const v=txt(a.v,30); s.v=a.passa?"":v; if(!a.passa&&!v) return "Escreva um chute ou passe."; s.hit=!a.passa&&igual(v,w); if(s.hit)s.ok++; phase(s,"res",true) }
    else if(a.t==="aceita"&&!s.hit&&s.v){ s.hit=true; s.ok++; s.k++ }
  },
  extra:["aceita"],
  next(s){ s.hist.push({w:s.qs[s.r].w,ok:s.hit}); if(++s.r===s.qs.length){ s.pts=s.pts.map(()=>s.ok); return s.over=true } s.in={}; phase(s,"dica") },
  bot(s,i){ const q=s.qs[s.r]; if(s.ph==="dica") return {v:pick(q.c)}; const n=s.cl.filter(c=>!c.x).length; return Math.random()<([.1,.45,.7,.85][n]??.92)?{v:q.w}:n?{v:pick(TODAS.filter(x=>x.t===q.t)).w}:{passa:1} },
  final:s=>s.ok===s.qs.length?"Vocês dividem um cérebro.":s.ok>=6?"Mesa afinadíssima.":s.ok>=4?"Deu para o gasto.":"Vocês se conhecem mesmo?",
};

/* ---------- Termômetro ---------- */
G.termo = {
  nome:"Termômetro", n:[2,10], cor:"#FFFFFF", tinta:"#221C1A", tipo:"Sintonia", min:12, ref:"Wavelength, ito",
  regra:["Um jogador vê um ponto secreto numa escala, tipo Barato até Caro.","Ele dá uma pista que caiba naquele ponto exato.","Os outros marcam, cada um por si, onde acham que está.","Quanto mais perto, mais pontos (até 4). Quem deu a pista ganha a média da mesa."],
  start(draw){ const s={r:0,qs:draw("escalas",ESCALAS,N()<4?6:Math.max(8,N())),pts:zero(),in:{}}; this.roda(s); return s },
  roda(s){ s.alvo=4+R(93); s.in={}; s.pista=""; phase(s,"dica") },
  med:s=>volta(s.r),
  pend(s){ return s.res?[]:s.ph==="dica"?[this.med(s)]:falta(s,ALL.filter(i=>i!==volta(s.r))) }, priv:s=>!s.res,
  act(s,i,a){
    if(s.ph==="dica"){ const v=txt(a.v,50); if(!v) return "Escreva uma pista."; if(/\d/.test(v)) return "Sem números na pista."; s.pista=v; phase(s,"mira") }
    else { if(!int(a.v,0,100)) return "Marque um ponto na escala."; s.in[i]=a.v; const o=ALL.filter(x=>x!==this.med(s));
      if(!falta(s,o).length){ s.g=zero(); let t=0; o.forEach(p=>{const d=Math.abs(s.in[p]-s.alvo); t+=s.g[p]=d<=4?4:d<=10?3:d<=17?2:d<=25?1:0}); s.g[this.med(s)]=Math.round(t/(N()-1)); s.g.forEach((g,p)=>s.pts[p]+=g); phase(s,"res",true) } }
  },
  next(s){ if(++s.r===s.qs.length) return s.over=true; this.roda(s) },
  bot(s,i){ const ex=s.qs[s.r][2]; if(s.ph==="dica") return {v:ex.slice().sort((a,b)=>Math.abs(a[1]-s.alvo)-Math.abs(b[1]-s.alvo))[0][0]}; const e=ex.find(x=>x[0]===s.pista), v=(e?e[1]:s.alvo)+(R(e?21:45)-(e?10:22)); return {v:Math.max(0,Math.min(100,v))} },
};

/* ---------- Dupla Secreta ---------- */
G.dupla = {
  nome:"Dupla Secreta", n:[4,10], cor:"#0E9AA0", tinta:"#fff", tipo:"Dois times", min:15, humanos:true, ref:"Codenames, Decrypto",
  regra:["Dois times: cadeiras ímpares contra pares.","Um de cada time vê quais palavras são de quem e dá uma pista com um número: \u201cmar, 3\u201d.","O resto do time toca nas palavras que combinam. Errou, passa a vez.","Tocou na bomba, o time perde na hora. São duas partidas, trocando quem dá a pista."],
  start(draw){ const s={r:0,pts:zero(),win:[0,0]}; s.pal=draw("palavras",PALAVRAS,40); this.roda(s); return s },
  roda(s){ s.w=s.pal.slice(s.r*20,s.r*20+20); const a=s.r; s.first=a; s.key=shuf([...Array(7).fill(a),...Array(6).fill(1-a),...Array(6).fill(2),3]); s.op=Array(20).fill(0); s.tm=a; s.log=[]; s.d=null; phase(s,"dica") },
  time:t=>ALL.filter(i=>i%2===t), mestre(s,t){ const l=this.time(t); return l[s.r%l.length] }, agentes(s,t){ return this.time(t).filter(i=>i!==this.mestre(s,t)) },
  resta:(s,t)=>s.key.filter((k,i)=>k===t&&!s.op[i]).length,
  pend(s){ return s.res?[]:s.ph==="dica"?[this.mestre(s,s.tm)]:this.agentes(s,s.tm) }, priv:s=>s.ph==="dica",
  act(s,i,a){
    if(s.ph==="dica"){ const v=txt(a.v,22); if(!v||/\s/.test(v)) return "A pista é uma palavra só."; if(!int(a.n,1,7)) return "Escolha um número de 1 a 7."; if(s.w.some((w,j)=>!s.op[j]&&igual(v,w))) return "Essa palavra está na mesa."; s.d={v,n:a.n,left:a.n+1,hit:0}; s.log.push({t:s.tm,v,n:a.n}); phase(s,"chuta"); return }
    if(a.para){ if(!s.d.hit) return "Toque em pelo menos uma palavra."; return this.troca(s) }
    if(!int(a.i,0,19)||s.op[a.i]) return "Escolha uma palavra fechada."; s.op[a.i]=1; const k=s.key[a.i];
    if(k===3) return this.fim(s,1-s.tm,true); for(const t of [0,1]) if(!this.resta(s,t)) return this.fim(s,t);
    if(k!==s.tm) return this.troca(s); s.d.hit++; if(--s.d.left===0) return this.troca(s); phase(s,"chuta");
  },
  troca(s){ s.tm=1-s.tm; s.d=null; phase(s,"dica") },
  fim(s,t,bomba){ s.v=t; s.bomba=!!bomba; s.win[t]++; ALL.forEach(i=>s.pts[i]+=(s.key.filter((k,j)=>k===i%2&&s.op[j]).length)+(i%2===t?5:0)); phase(s,"res",true) },
  next(s){ if(++s.r===2) return s.over=true; this.roda(s) },
  bot(s,i){ return s.ph==="dica"?{v:pick(["Coisa","Mistério","Sei-lá","Confia"]),n:1}:s.d.hit?{para:1}:{i:pick(s.key.map((k,j)=>j).filter(j=>!s.op[j]&&s.key[j]!==3))} },
};

/* ---------- Dado Mentiroso ---------- */
G.dado = {
  nome:"Dado Mentiroso", n:[2,10], cor:"#F2F0EA", tinta:"#221C1A", tipo:"Blefe", min:12, ref:"Perudo, Bluff, Dudo",
  regra:["Todos rolam 4 dados escondidos no copo (menos, em mesa grande).","Na sua vez, diga quantos dados de um número existem na mesa inteira. Cada aposta tem que subir.","O 1 é coringa e conta como qualquer número.","Desconfiou? Duvide. Quem estiver errado perde um dado. Fica o último de pé."],
  start(){ const s={n:ALL.map(()=>N()>6?2:N()>4?3:4),out:[],cur:R(N()),pts:zero(),r:0}; this.rola(s); return s },
  rola(s){ s.d=s.n.map(n=>Array.from({length:n},()=>1+R(6)).sort()); s.bid=null; s.r++; s.hist=[]; phase(s,"lance") },
  pend:s=>s.res?[]:[s.cur], priv:s=>!s.res,
  total:s=>s.n.reduce((a,b)=>a+b), conta:(l,f)=>l.filter(x=>x===f||x===1).length,
  vale(s,q,f){ return int(q,1,this.total(s))&&int(f,2,6)&&(!s.bid||q>s.bid.q||(q===s.bid.q&&f>s.bid.f)) },
  vivo(s,i){ do i=volta(i+1); while(!s.n[i]); return i },
  act(s,i,a){
    if(a.t==="lance"){ if(!this.vale(s,a.q,a.f)) return "A aposta tem que subir: mais dados, ou a mesma quantidade de um número maior."; s.bid={q:a.q,f:a.f,by:i}; s.hist.push(s.bid); s.cur=this.vivo(s,i); phase(s,"lance"); return }
    if(!s.bid) return "Ainda não há aposta para duvidar."; const c=this.conta(s.d.flat(),s.bid.f); s.real=c; s.quem=i; s.lose=c>=s.bid.q?i:s.bid.by; phase(s,"res",true);
  },
  next(s){ const l=s.lose; if(--s.n[l]===0){ s.pts[l]=s.out.length; s.out.push(l) } const v=ALL.filter(i=>s.n[i]); if(v.length===1){ s.pts[v[0]]=N()-1; return s.over=true } s.cur=s.n[l]?l:this.vivo(s,l); this.rola(s) },
  bot(s,i){ const m=s.d[i], T=this.total(s), esp=f=>this.conta(m,f)+(T-m.length)/3, b=s.bid; if(b&&b.q>esp(b.f)+.5+Math.random()*.9) return {t:"duvido"};
    const l=[]; for(let q=b?b.q:1;q<=(b?b.q+1:Math.max(1,Math.round(T/3)));q++) for(let f=2;f<=6;f++) if(this.vale(s,q,f)) l.push({t:"lance",q,f,x:esp(f)-q+Math.random()*.8-(b?0:Math.abs(esp(f)-q-.7))}); if(!l.length) return {t:"duvido"}; l.sort((a,c)=>c.x-a.x); if(b&&l[0].x<-1.2) return {t:"duvido"}; return {t:"lance",q:l[0].q,f:l[0].f} },
};

/* ---------- Fila do Pão ---------- */
G.fila = {
  nome:"Fila do Pão", n:[2,10], cor:"#F28A1E", tinta:"#221C1A", tipo:"Cartas", min:12, ref:"6 nimmt! (Pega em 6)",
  regra:["Quatro filas na padaria, cartas de 1 a 104. Todos escolhem uma carta ao mesmo tempo.","Da menor para a maior, cada carta entra na fila cujo último número é o mais próximo abaixo dela.","Quem for a sexta pessoa da fila leva as cinco anteriores, com os pães queimados.","Carta menor que todas as filas? Escolha uma fila para levar. Em duas mãos, vence quem queimar menos."],
  pao:c=>c===55?7:c%11===0?5:c%10===0?3:c%5===0?2:1,
  start(){ const s={pts:zero(),h:0,q:[]}; this.da(s); return s },
  da(s){ const d=shuf([...Array(104)].map((_,i)=>i+1)); s.m=ALL.map(i=>d.slice(i*10,i*10+10).sort((a,b)=>a-b)); s.f=d.slice(N()*10,N()*10+4).sort((a,b)=>a-b).map(c=>[c]); s.last=[]; s.in={}; phase(s,"escolhe") },
  soma(l){ return l.reduce((a,c)=>a+this.pao(c),0) },
  pend:s=>s.res?[]:s.ph==="leva"?[s.q[0].p]:falta(s), priv:s=>!s.res,
  act(s,i,a){
    if(s.ph==="escolhe"){ if(!s.m[i].includes(a.c)) return "Escolha uma carta da sua mão."; s.in[i]=a.c; if(!falta(s).length){ s.q=ALL.map(p=>({p,c:s.in[p]})).sort((x,y)=>x.c-y.c); ALL.forEach(p=>s.m[p]=s.m[p].filter(c=>c!==s.in[p])); s.last=[]; this.anda(s) } }
    else { if(!int(a.f,0,3)) return "Escolha uma fila."; const {p,c}=s.q.shift(), b=this.soma(s.f[a.f]); s.pts[p]-=b; s.f[a.f]=[c]; s.last.push({p,c,f:a.f,b}); this.anda(s) }
  },
  anda(s){ while(s.q.length){ const {p,c}=s.q[0]; let m=-1; s.f.forEach((f,j)=>{const u=f[f.length-1]; if(u<c&&(m<0||u>s.f[m][s.f[m].length-1])) m=j}); if(m<0) return phase(s,"leva"); s.q.shift(); let b=0; if(s.f[m].length===5){ b=this.soma(s.f[m]); s.pts[p]-=b; s.f[m]=[c] } else s.f[m].push(c); s.last.push({p,c,f:m,b}) } s.in={}; if(s.m[0].length) phase(s,"escolhe"); else phase(s,"res",true) },
  next(s){ if(++s.h===2) return s.over=true; this.da(s) },
  bot(s,i){ if(s.ph==="leva"){ const b=s.f.map(f=>this.soma(f)); return {f:b.indexOf(Math.min(...b))} } const av=c=>{let m=-1; s.f.forEach((f,j)=>{const u=f[f.length-1]; if(u<c&&(m<0||u>s.f[m][s.f[m].length-1])) m=j}); if(m<0) return Math.min(...s.f.map(f=>this.soma(f)))+2; const g=c-s.f[m][s.f[m].length-1], l=5-s.f[m].length; return l===0?this.soma(s.f[m])+3:g>l*4?2+g*.05*this.soma(s.f[m])/l:g*.05}; return {c:s.m[i].map(c=>[av(c)+Math.random()*.6,c]).sort((a,b)=>a[0]-b[0])[0][1]} },
  mostra:v=>-v,
};

/* ---------- A Saideira ---------- */
const TRETAS = ["O ex chegou","Abriu o karaokê","A conta caiu","Chuva sem fim","Seu chefe sentou"];
G.saideira = {
  nome:"A Saideira", n:[2,10], cor:"#14532D", tinta:"#fff", tipo:"Sorte e coragem", min:8, ref:"Diamant, Incan Gold",
  regra:["São 5 noites no bar. A cada carta, os petiscos são divididos entre quem está na mesa.","Todos decidem em segredo: ficar para mais uma ou ir para casa com o que juntou.","Quem sai divide as sobras que ficaram na mesa.","Se a mesma treta aparecer duas vezes, quem ficou perde tudo daquela noite."],
  start(){ const s={n:0,pts:zero(),fora:[]}; this.noite(s); return s },
  noite(s){ s.n++; const v=[1,2,3,4,5,5,7,7,9,11,11,13,14,15,17].map(x=>({v:N()>5?x+N()-2:x})), t=[0,1,2,3,4].flatMap(x=>Array(3-s.fora.filter(y=>y===x).length).fill().map(()=>({t:x}))); s.dk=shuf([...v,...t]); s.tb=[]; s.on=[...ALL]; s.pot=zero(); s.sobra=0; s.dec=null; s.in={}; this.vira(s) },
  vira(s){ const c=s.dk.pop(); s.tb.push(c); if(c.v){ const e=Math.floor(c.v/s.on.length); s.on.forEach(i=>s.pot[i]+=e); s.sobra+=c.v%s.on.length } else if(s.tb.filter(x=>x.t===c.t).length===2){ s.on.forEach(i=>s.pot[i]=0); s.fora.push(c.t); s.caiu=[...s.on]; s.msg=TRETAS[c.t]; return phase(s,"res",true) } phase(s,"decide") },
  pend:s=>s.res?[]:falta(s,s.on), priv:s=>!s.res,
  act(s,i,a){ if(a.v!=="fica"&&a.v!=="vaza") return "Fica ou vai?"; s.in[i]=a.v; if(falta(s,s.on).length) return; s.dec=s.in; const sai=s.on.filter(p=>s.in[p]==="vaza"); if(sai.length){ const e=Math.floor(s.sobra/sai.length); s.sobra%=sai.length; sai.forEach(p=>{s.pts[p]+=s.pot[p]+e; s.pot[p]=0}) } s.on=s.on.filter(p=>s.in[p]==="fica"); s.in={}; if(!s.on.length){ s.caiu=null; s.msg=""; return phase(s,"res",true) } this.vira(s) },
  next(s){ if(s.n===5) return s.over=true; this.noite(s) },
  risco:s=>{ const v=new Set(s.tb.filter(c=>!c.v).map(c=>c.t)); return s.dk.length?s.dk.filter(c=>!c.v&&v.has(c.t)).length/s.dk.length:1 },
  bot(s,i){ const p=this.risco(s), ganho=(1-p)*7/s.on.length; return {v:p*(s.pot[i]+2)>ganho+s.sobra*-.25+Math.random()*2.2?"vaza":"fica"} },
};

/* ---------- Quarteirão ---------- */
const LADO = 14;
const FORMAS = ["0","01","012","01a","0123","012a","012b","01ab","12ab","01234","012bB","01abA"].map(t=>[...t].map(c=>({"0":[0,0],"1":[1,0],"2":[2,0],"3":[3,0],"4":[4,0],a:[0,1],b:[1,1],A:[0,2],B:[1,2]})[c]));
FORMAS[8]=[[1,0],[2,0],[0,1],[1,1]];
const ORI = FORMAS.map(f=>{ const vis=new Set(), out=[]; let g=f; for(let m=0;m<2;m++){ for(let r=0;r<4;r++){ const mx=Math.min(...g.map(c=>c[0])), my=Math.min(...g.map(c=>c[1])), n=g.map(([x,y])=>[x-mx,y-my]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]), k=JSON.stringify(n); if(!vis.has(k)){vis.add(k);out.push(n)} g=g.map(([x,y])=>[-y,x]) } g=g.map(([x,y])=>[-x,y]) } return out });
G.quarteirao = {
  nome:"Quarteirão", n:[2,4], cor:"#8FD3F4", tinta:"#221C1A", tipo:"Tabuleiro", min:20, ref:"Blokus",
  regra:["Cada um começa no seu canto do terreno e constrói 12 prédios.","Um prédio novo tem que encostar em outro seu só pela quina, nunca pelo lado.","Com os vizinhos pode encostar à vontade. Aliás, bloqueie todos.","Quem não consegue construir para. Cada quadradinho ocupado vale 1, e usar todas as peças dá +8."],
  start(){ const s={b:".".repeat(LADO*LADO),m:ALL.map(()=>FORMAS.map((_,i)=>i)),cur:R(N()),pts:zero(),fim:[]}; phase(s,"vez"); return s },
  pend:s=>[s.cur], priv:()=>false,
  cabe(s,i,cs,x,y){ const b=s.b, me=String(i), at=(X,Y)=>X<0||Y<0||X>=LADO||Y>=LADO?"#":b[Y*LADO+X], z=LADO-1, canto=[[0,0],[z,0],[z,z],[0,z]][N()===2?i*2:i], pri=s.m[i].length===FORMAS.length; let q=false; for(const [a,c] of cs){ const X=x+a,Y=y+c; if(at(X,Y)!==".") return false; if(at(X-1,Y)===me||at(X+1,Y)===me||at(X,Y-1)===me||at(X,Y+1)===me) return false; if(pri?X===canto[0]&&Y===canto[1]:at(X-1,Y-1)===me||at(X+1,Y-1)===me||at(X-1,Y+1)===me||at(X+1,Y+1)===me) q=true } return q },
  lances(s,i,um){ const l=[]; for(const p of s.m[i]) for(let o=0;o<ORI[p].length;o++) for(let y=0;y<LADO;y++) for(let x=0;x<LADO;x++) if(this.cabe(s,i,ORI[p][o],x,y)){ if(um) return true; l.push({p,o,x,y}) } return um?false:l },
  quinas(s,i){ const l=[]; for(let y=0;y<LADO;y++) for(let x=0;x<LADO;x++) if(this.cabe(s,i,[[0,0]],x,y)) l.push([x,y]); return l },
  act(s,i,a){ if(!s.m[i].includes(a.p)||!ORI[a.p][a.o]||!int(a.x,0,13)||!int(a.y,0,13)||!this.cabe(s,i,ORI[a.p][a.o],a.x,a.y)) return "Aí não cabe: encoste só pela quina."; const b=[...s.b]; s.u=ORI[a.p][a.o].map(([x,y])=>(a.y+y)*LADO+a.x+x); s.u.forEach(j=>b[j]=String(i)); s.b=b.join(""); s.m[i]=s.m[i].filter(p=>p!==a.p); s.pts[i]+=FORMAS[a.p].length; if(!s.m[i].length){ s.pts[i]+=8; s.fim.push(i) }
    for(let n=1;n<=N();n++){ const j=volta(i+n); if(s.fim.includes(j)) continue; if(this.lances(s,j,true)){ s.cur=j; return phase(s,"vez") } s.fim.push(j) } s.over=true },
  bot(s,i){ const l=this.lances(s,i), z=6.5; const av=m=>{ const b=[...s.b]; ORI[m.p][m.o].forEach(([x,y])=>b[(m.y+y)*LADO+m.x+x]=String(i)); const t={b:b.join(""),m:s.m.map((h,j)=>j===i?h.filter(p=>p!==m.p):h)}; return FORMAS[m.p].length*3+this.quinas(t,i).length-(s.m[i].length>7?.5*(Math.abs(m.x-z)+Math.abs(m.y-z)):0)+Math.random()*2 }; const c=shuf(l).sort((a,b)=>FORMAS[b.p].length-FORMAS[a.p].length).slice(0,50); let m=null,mv=-1e9; for(const x of c){const v=av(x); if(v>mv){mv=v;m=x}} return m },
};

/* ---------- Golpe no Condomínio ---------- */
// papéis: 0 Síndico, 1 Zelador, 2 Fofoqueira, 3 Porteiro, 4 Advogada
const ACOES = {
  renda:{n:"Achar moeda",d:"+1, ninguém impede"},
  vaquinha:{n:"Fazer vaquinha",d:"+2, o Síndico barra",barra:[0],geral:true},
  taxa:{n:"Cobrar taxa",d:"+3, como Síndico",role:0},
  fofoca:{n:"Espalhar fofoca",d:"arranca 2 de alguém, como Fofoqueira",role:2,alvo:true,barra:[2,3]},
  troca:{n:"Trocar cartas",d:"compra 2 e devolve 2, como Porteiro",role:3},
  despejo:{n:"Despejar",d:"paga 3 e elimina uma carta, como Zelador",role:1,alvo:true,custo:3,barra:[4]},
  golpe:{n:"Dar o golpe",d:"paga 7 e elimina uma carta, sem defesa",alvo:true,custo:7},
};
G.golpe = {
  nome:"Golpe no Condomínio", n:[2,8], cor:"#6D28D9", tinta:"#fff", tipo:"Blefe e poder", min:15, ref:"Coup",
  regra:["Você tem 2 cartas secretas de moradores e 2 moedas. Perdeu as duas cartas, está fora.","Na sua vez, use o poder de qualquer morador, tenha a carta ou não.","Alguém duvida? Se você mentiu, perde uma carta. Se era verdade, quem duvidou perde.","Com 7 moedas dá para aplicar o golpe, que não tem defesa. Com 10, é obrigatório. Fica o último."],
  start(){ const cp=N()<5?3:N()<7?4:5, d=shuf([0,1,2,3,4].flatMap(r=>Array(cp).fill(r))); const s={cp,h:ALL.map(i=>[d[i*2],d[i*2+1]]),x:ALL.map(()=>[]),c:ALL.map(()=>2),dk:d.slice(N()*2),cur:R(N()),out:[],pts:zero(),in:{},log:[]}; phase(s,"vez"); return s },
  vivo:(s,i)=>s.h[i].length>0, vivos(s){return ALL.filter(i=>s.h[i].length)},
  pend(s){ if(s.ph==="vez"||s.ph==="troca") return [s.ph==="vez"?s.cur:s.a.by]; if(s.ph==="perde") return [s.quem]; if(s.ph==="barrou") return falta(s,this.vivos(s).filter(i=>i!==s.b.by)); return falta(s,s.duv||ACOES[s.a.x].geral?this.vivos(s).filter(i=>i!==s.a.by):[s.a.tg]) },
  priv:s=>true, grupo:["reage","barrou"],
  diz(s,...p){ s.log.push(p); if(s.log.length>6) s.log.shift() }, // números de cadeira viram nomes na tela: [i]
  podeBarrar:(s,i)=>{ const A=ACOES[s.a.x]; return s.ph==="reage"&&A.barra&&(A.geral||i===s.a.tg)?A.barra:[] },
  act(s,i,a){
    if(s.ph==="vez"){ const A=ACOES[a.x]; if(!A) return "Escolha uma ação."; if(s.c[i]>=10&&a.x!=="golpe") return "Com 10 moedas o golpe é obrigatório."; if(s.c[i]<(A.custo||0)) return "Faltam moedas."; if(A.alvo&&(!int(a.tg,0,N()-1)||a.tg===i||!this.vivo(s,a.tg))) return "Escolha o alvo."; if(a.x==="fofoca"&&!s.c[a.tg]) return "Essa pessoa está sem moedas.";
      s.c[i]-=A.custo||0; s.a={x:a.x,by:i,tg:A.alvo?a.tg:null}; s.b=null; s.fl=null; this.diz(s,[i],A.alvo?`: ${A.n.toLowerCase()} em `:`: ${A.n.toLowerCase()}`,...(A.alvo?[[a.tg]]:[]));
      if(a.x==="renda"){ s.c[i]++; return this.passa(s) } if(a.x==="golpe"){ s.dep="fim"; return this.perde(s,a.tg) } s.duv=A.role!==undefined; s.in={}; return phase(s,"reage") }
    if(s.ph==="reage"){
      if(a.t==="ok"){ s.in[i]=1; if(!this.pend(s).length) return this.faz(s); return }
      if(a.t==="barra"){ if(!this.podeBarrar(s,i).includes(a.r)) return "Você não pode barrar isso."; s.b={by:i,r:a.r}; s.in={}; this.diz(s,[i]," barra como "+PAPEIS[a.r].n); return phase(s,"barrou") }
      if(a.t==="duvido"&&s.duv) return this.prova(s,s.a.by,ACOES[s.a.x].role,i,"defesa","fim",true); return "Agora não dá." }
    if(s.ph==="barrou"){ if(a.t==="ok"){ s.in[i]=1; if(!this.pend(s).length){ this.diz(s,"Barrado."); return this.passa(s) } return } if(a.t==="duvido") return this.prova(s,s.b.by,s.b.r,i,"fim","faz"); return "Agora não dá." }
    if(s.ph==="perde"){ if(!int(a.c,0,s.h[i].length-1)) return "Escolha uma carta."; this.tira(s,i,a.c); return this.segue(s) }
    if(s.ph==="troca"){ const n=s.h[i].length-2, c=[...new Set(a.c||[])]; if(c.length!==n||c.some(x=>!int(x,0,s.h[i].length-1))) return `Fique com ${n} ${n>1?"cartas":"carta"}.`; const fica=c.map(x=>s.h[i][x]); s.dk=shuf([...s.dk,...s.h[i].filter((_,x)=>!c.includes(x))]); s.h[i]=fica; return this.passa(s) }
  },
  prova(s,dono,r,quem,sim,nao,volta){ const j=s.h[dono].indexOf(r), tem=j>=0; s.fl={dono,r,tem,quem}; this.diz(s,[quem]," duvidou de ",[dono],tem?" e errou":" e acertou"); if(tem){ s.dk=shuf([...s.dk,...s.h[dono].splice(j,1)]); s.h[dono].push(s.dk.pop()); s.dep=sim; return this.perde(s,quem) } if(volta) s.c[dono]+=ACOES[s.a.x].custo||0; s.dep=nao; this.perde(s,dono) },
  perde(s,i){ if(!this.vivo(s,i)) return this.segue(s); if(s.h[i].length===1){ this.tira(s,i,0); return this.segue(s) } s.quem=i; phase(s,"perde") },
  tira(s,i,c){ const r=s.h[i].splice(c,1)[0]; s.x[i].push(r); this.diz(s,[i]," perdeu "+PAPEIS[r].n); if(!s.h[i].length){ s.pts[i]=s.out.length; s.out.push(i); s.c[i]=0 } },
  segue(s){ if(this.vivos(s).length===1) return this.passa(s); const A=ACOES[s.a.x]; if(s.dep==="fim") return this.passa(s); if(s.dep==="defesa"&&A.barra&&(A.geral||this.vivo(s,s.a.tg))){ s.duv=false; s.in={}; return phase(s,"reage") } this.faz(s) },
  faz(s){ const {x,by,tg}=s.a; if(x==="taxa") s.c[by]+=3; if(x==="vaquinha") s.c[by]+=2; if(x==="fofoca"){ const q=Math.min(2,s.c[tg]); s.c[tg]-=q; s.c[by]+=q } if(x==="despejo"){ s.dep="fim"; return this.perde(s,tg) } if(x==="troca"){ s.h[by].push(s.dk.pop(),s.dk.pop()); return phase(s,"troca") } this.passa(s) },
  passa(s){ const v=this.vivos(s); if(v.length===1){ s.pts[v[0]]=N()-1; return s.over=true } do s.cur=volta(s.cur+1); while(!this.vivo(s,s.cur)); s.in={}; phase(s,"vez") },
  bot(s,i){ const h=s.h[i], tem=r=>h.includes(r), alvos=this.vivos(s).filter(p=>p!==i), forte=alvos.slice().sort((a,b)=>s.h[b].length*4+s.c[b]-s.h[a].length*4-s.c[a]+Math.random()-.5)[0];
    if(s.ph==="vez"){ if(s.c[i]>=7) return {x:"golpe",tg:forte}; const rico=alvos.filter(p=>s.c[p]>=2).sort((a,b)=>s.c[b]-s.c[a])[0]; if(tem(1)&&s.c[i]>=3) return {x:"despejo",tg:forte}; if(tem(0)) return {x:"taxa"}; if(tem(2)&&rico!==undefined) return {x:"fofoca",tg:rico}; const z=Math.random(); if(tem(3)&&z<.4) return {x:"troca"}; if(z<.35) return {x:"taxa"}; if(z<.45&&s.c[i]>=3) return {x:"despejo",tg:forte}; return {x:z<.8?"vaquinha":"renda"} }
    if(s.ph==="perde"){ const val=[4,3,2,1,3]; return {c:h.length>1&&val[h[0]]>val[h[1]]?1:0} }
    if(s.ph==="troca"){ const val=[5,4,3,1,3], n=h.length-2; return {c:h.map((r,j)=>[val[r]-(h.indexOf(r)<j?3:0),j]).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1])} }
    const r=s.ph==="barrou"?s.b.r:ACOES[s.a.x].role, vistas=s.x.flat().concat(h).filter(x=>x===r).length;
    if(s.ph==="reage"){ const b=this.podeBarrar(s,i), bom=b.find(tem); if(bom!==undefined) return {t:"barra",r:bom}; if(b.length&&i===s.a.tg&&Math.random()<(s.a.x==="despejo"?.4:.2)) return {t:"barra",r:pick(b)}; if(s.duv&&(vistas>=s.cp||Math.random()<(.05+.13*vistas)*3/Math.max(3,N()-1)+(i===s.a.tg?.1:0))) return {t:"duvido"}; return {t:"ok"} }
    return vistas>=s.cp||(i===s.a.by&&Math.random()<.12+.15*vistas)?{t:"duvido"}:{t:"ok"} },
};

const ORDEM = ["rabisco","golpe","balela","saideira","quarteirao","boa","infiltrado","dado","uma","fila","termo","dupla"];
const pendentes = (g,s) => s.over||s.res ? [] : G[g].pend(s);
// aplica uma ação; devolve o novo estado ou uma string de erro
function aplica(g, s, i, a) {
  const J = G[g], c = JSON.parse(JSON.stringify(s));
  if (!a || typeof a !== "object" || a.k !== s.k || s.over) return "";
  if (a.t === "go") { if (!s.res) return ""; J.next(c); return c }
  if (s.res ? !(J.extra||[]).includes(a.t) : !pendentes(g,s).includes(i)) return "";
  const e = J.act(c, i, a);
  return typeof e === "string" ? e : c;
}
if (typeof module !== "undefined") module.exports = {G,ORDEM,ALL,N,volta,mesa,zero,R,pick,shuf,phase,falta,int,pendentes,aplica,ORI,FORMAS};
