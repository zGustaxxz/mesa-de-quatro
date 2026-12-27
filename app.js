// Casca do hub: mesa, cadeiras, passa-o-celular, robôs, placar da noite e modo online.
// Quem abre a mesa é o "dono": roda os motores e transmite o estado. Visitas mandam só as ações delas.
const $ = s => document.querySelector(s);
const limpa = v => typeof v === "string" ? v.replace(/[<>&"'`\u0000-\u0008\u200b-\u200f\u202a-\u202e]/g, c => ({"<":"‹",">":"›","&":"＆",'"':"”","'":"’","`":"’"})[c]||"") : Array.isArray(v) ? v.map(limpa) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k,x])=>[limpa(k),limpa(x)])) : v;

const NOME = "Mesa Cheia", MAX = 10;
const NOMES = ["Você","Neide","Juarez","Capitu","Dirceu","Ivone","Tião","Marlene","Genésio","Zuleica"];
const novoBot = i => { const n=S?S.seats.map(x=>x.name):[]; return {kind:"bot",name:[NOMES[i],...NOMES.slice(1)].find(x=>!n.includes(x))||NOMES[i],av:i%7} };
const nova = () => ({seats:[0,1,2,3].map(i=>({kind:i?"bot":"local",name:NOMES[i],av:i})), g:null, s:null, night:[0,0,0,0], mod:null, jogos:0, used:{}, rev:1, ack:{}, code:"", aberta:false});
let eu = pega(ses,"m4:eu") || {pid:Math.random().toString(36).slice(2,10), n:Date.now()};
aba = ["coroa","p09","a13","cqr"].includes(pega(ses,"m6:aba"))?pega(ses,"m6:aba"):"mesa"; // aba aberta: a mesa de jogos, o salão de Coroa e Caos ou o Protocolo 09
let perfil = pega(loc,"m4:perfil") || {name:"",av:0};
let S = pega(ses,"m5:S"), J_ = pega(ses,"m5:J"); // J_ = mesa de outra pessoa onde estou sentado
const antiga = !S && !J_ ? pega(loc,"m5:S") : null;
if (!S) { S = nova(); if (perfil.name) { S.seats[0].name = perfil.name; S.seats[0].av = perfil.av } }
const usa = s => { S=s; if(!Array.isArray(S.seats)||S.seats.length<2||S.seats.length>MAX||(S.s&&!G[S.g])||(S.night||[]).length!==S.seats.length) S=nova(); mesa(S.seats.length) }; // toda troca de mesa passa por aqui, para ALL acompanhar
usa(S); delete S.p9; // p9: chamado para o Protocolo 09, vale uma vez só
let tem3d = (()=>{ try{ const c=document.createElement("canvas"); return !!(window.WebGL2RenderingContext&&c.getContext("webgl2")) }catch{ return false } })(), vitr = 0, cat = "tudo", vista = {me:-1,cortina:false,pend:[]};
let L = {}, Lk = "", foco = -1, visto = "", ultimo = "", riscando = null, room = null, som = pega(loc,"m4:som") ?? true, btm = 0, fila = [], sumiu = 0;

const nm = i => S.seats[i] ? S.seats[i].name : "Alguém";
const mee = i => boneco(CORES[i], S.seats[i].kind==="bot"||S.seats[i].auto ? 7 : S.seats[i].av);
const visita = () => !!J_;
const robo = i => S.seats[i].kind==="bot" || S.seats[i].auto;
const minhas = () => ALL.filter(i => visita() ? S.seats[i].pid===eu.pid : S.seats[i].kind==="local");
const gente = () => ALL.filter(i => S.seats[i].kind!=="bot").length;

const svgI = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO = {mais:svgI('<path d="M12 5v14M5 12h14"/>'),menos:svgI('<path d="M5 12h14"/>'),esq:svgI('<path d="M15 4l-8 8 8 8"/>'),dir:svgI('<path d="M9 4l8 8-8 8"/>'),som:svgI('<path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M17 9c1.500 2 1.500 4 0 6"/>'),mudo:svgI('<path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M17 9l5 6M22 9l-5 6"/>')};
const ICO_TELA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>', ICO_VOLTA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
function pintaTela() { const b=$("#tela"), m=Cheia.modo(); b.hidden=!m||m==="app"; b.innerHTML=Cheia.ativa()?ICO_VOLTA:ICO_TELA; b.setAttribute("aria-label",Cheia.rotulo()) }
document.addEventListener("fullscreenchange",pintaTela);
function pintaSom() { const b=$("#som"); b.innerHTML=som?ICO.som:ICO.mudo; b.setAttribute("aria-label",som?"Desligar som":"Ligar som") }
function toast(t) { const e=$("#toast"); e.textContent=t; try{ e.popover="manual"; if(e.matches(":popover-open")) e.hidePopover(); e.showPopover() }catch{} e.classList.add("on"); clearTimeout(toast.t); toast.t=setTimeout(()=>e.classList.remove("on"),2800) }
let ac=null; function toca(...ns) { if(!som||!ac) return; ns.forEach((f,i)=>{ const o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime+i*.09; o.type="triangle"; o.frequency.value=f; g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+.16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+.17) }) }

function ruido(dur, freq, vol=.25, at=0, q=1) { if(!som||!ac) return; const n=Math.ceil(ac.sampleRate*dur), b=ac.createBuffer(1,n,ac.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.500); const s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(); s.buffer=b; f.type="bandpass"; f.frequency.value=freq; f.Q.value=q; g.gain.value=vol; s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime+at) }
Cena.som = k => { if(k==="dado") for(let i=0;i<9;i++) ruido(.05,1800+Math.random()*1600,.5,.25+i*.085+Math.random()*.04,3); if(k==="carta") ruido(.14,3200,.3,.05,.7); if(k==="tijolo") for(let i=0;i<4;i++) ruido(.08,420+i*130,.9,i*.07,2); if(k==="baque") ruido(.4,120,1.400,0,.8) };

/* ---------- cadeiras: a mesa vai de 2 a 10 ---------- */
function poe(x) { S.seats.push(x||novoBot(S.seats.length)); S.night.push(0); if(S.mod) S.mod.pts.push(0); mesa(S.seats.length) }
function tiraCadeira(i) { S.seats.splice(i,1); S.night.splice(i,1); if(S.mod) S.mod.pts.splice(i,1); mesa(S.seats.length) }
function cadeiras(n) { while(S.seats.length<n) poe(); while(S.seats.length>n){ const i=S.seats.findLastIndex(x=>x.kind==="bot"); if(i<0) return; tiraCadeira(i) } }
const tiraRobos = () => { for(let i=S.seats.length-1;i>=0;i--) if(S.seats[i].kind==="bot") tiraCadeira(i) };
const cabe = g => { const J=G[g], q=gente(); return q<=J.n[1]&&(!J.humanos||q>=J.n[0]) };
const faixa = n => n[0]===n[1]?`${n[0]}`:`${n[0]} a ${n[1]}`;
const catDe = g => g==="role"?"arena":G[g].cat||"mesa";
const lista3 = () => { const l=ORDEM.filter(g=>(cat==="tudo"||catDe(g)===cat)&&ALL.length>=G[g].n[0]&&ALL.length<=G[g].n[1]); if(!l.includes(ORDEM[vitr])) vitr=ORDEM.indexOf(l[0]); return l };

/* ---------- regras da mesa (só o dono executa) ---------- */
function mudou() { S.rev++; guarda(ses,"m5:S",S); guarda(loc,"m5:S",S); transmite(); render(); robos() }
function sorteia(k, a, n) { const u=S.used[k]||[]; let l=a.map((_,i)=>i).filter(i=>!u.includes(i)); if(l.length<n){ S.used[k]=[]; l=a.map((_,i)=>i) } l=shuf(l).slice(0,n); S.used[k]=[...(S.used[k]||[]),...l]; return l.map(i=>a[i]) }
function comeca(g, v="") { const J=G[g]; if(!J) return; acolhe(); let fm=""; if(g==="coroa"){ const m=/^(d2|j\d)?\.?(.*)$/.exec(v); fm=m[1]||""; v=m[2]; if(fm[0]==="j"&&(gente()>1||+fm[1]>Jornada.aberto())) fm="" } const q=gente(), [a_,b]=J.n, a=fm==="d2"?4:a_; if(q>b) return toast(`${J.nome} vai até ${b} pessoas.`); if(J.humanos&&q<a) return toast(`${J.nome} precisa de pelo menos ${a} pessoas de verdade.`); if(J.humanos) tiraRobos(); else cadeiras(Math.max(a,Math.min(b,ALL.length))); S.g=g; S.premio=null; S.s=G[g].start(sorteia,gente()); v=versaoOk(g,v); if(v){ S.s.vs=v; ajustaMesa(g,S.s,v) } if(g==="coroa"){ const ja=S.duelou||(S.duelou={}); S.s.du=fm==="d2"?quarteto(S.seats,ja):duelistas(S.seats,ja); if(S.s.du.length===4) S.s.fm=fm; if(fm[0]==="j"){ const e=S.seats.findIndex(x=>x.kind!=="bot"); S.s.fm=fm; S.s.ch=+fm[1]; S.s.du=[e,S.seats.findIndex((x,i)=>i!==e)]; delete S.s.vs } S.s.nv=Fama.le().nv; const mp=Fama.le().mp; if(mp) S.s.mp=mp } foco=-1; visto=""; toca(392,523,659); mudou() }
function premia() { const p=S.s.pts; const f=S.g==="role"?3:1; S.premio = G[S.g].coop ? p.map(()=>S.s.ok>=6?4:S.s.ok>=4?3:1) : p.map(x=>([5,3,2][p.filter(y=>y>x).length]??1)*f); if(S.s.du) S.premio=S.premio.map((x,i)=>S.s.du.includes(i)?x:0); S.premio.forEach((x,i)=>{ S.night[i]+=x; if(S.mod) S.mod.pts[i]+=x }); S.jogos++; toca(523,659,784,1047) }
function executa(i, a) { if(!S.s) return ""; const r=aplica(S.g,S.s,i,a); if(typeof r==="string") return r; S.s=r; if(r.over) premia(); mudou(); return "" }
function comando(i, a) { // ações que chegam das visitas
  if (a.t==="_ini") { if(!S.s||S.s.over){ S.mod=null; comeca(String(a.g),String(a.v||"")) } } else if (a.t==="_p9") P09.chama(S.seats[i].pid,a.j); else if (a.t==="_mod") { if(!S.s||S.s.over) modulo(String(a.m)) } else if (a.t==="_prox") { if(S.s&&S.s.over) proximo() } else if (a.t==="_casa") { if(S.s&&S.s.over){ S.s=null; S.g=null; S.mod=null; mudou() } } else executa(i, a) }
function robos() { clearTimeout(btm); if(visita()||!S.s||S.s.over) return; if(S.s.res&&S.s.auto){ const k=S.s.k; btm=setTimeout(()=>executa(0,{t:"go",k}),S.s.auto); return } const p=pendentes(S.g,S.s), b=p.filter(robo); if(!b.length) return; const i=pick(b), calma=p.length===1?1300:S.g==="golpe"?900:350;
  btm=setTimeout(()=>{ let e="x"; for(let n=0;n<30&&e;n++) e=executa(i,{...G[S.g].bot(S.s,i),k:S.s.k}) }, matchMedia("(prefers-reduced-motion: reduce)").matches?Math.max(calma,1300):calma) }

function envia(a, i) { if(!S.s) return; a=limpa({...a,k:S.s.k}); const r=aplica(S.g,S.s,i,a); if(typeof r==="string"){ if(r) toast(r); return } toca(440); if(visita()) return pede(a); executa(i,a) }
function pede(a) { eu.n++; guarda(ses,"m4:eu",eu); fila.push({i:eu.n,a}); document.body.classList.add("indo"); setTimeout(()=>document.body.classList.remove("indo"),2500); anuncia() }

function modulo(id) { const m=MODULOS.find(m=>m.id===id); if(!m) return; acolhe(); const q=gente(); if(q>m.n[1]) return toast(`Esse módulo vai até ${m.n[1]} pessoas.`); S.mod=null; cadeiras(Math.max(m.n[0],Math.min(m.n[1],ALL.length))); S.mod={id,i:0,pts:zero()}; comeca(m.l[0]) }
const modAtual = () => S.mod&&MODULOS.find(m=>m.id===S.mod.id);
function proximo() { const m=modAtual(); if(!m||S.mod.i>=m.l.length-1) return; S.mod.i++; const g=m.l[S.mod.i]; if(cabe(g)) return comeca(g); toast(`${G[g].nome} não cabe nesta mesa. Pulando.`); if(S.mod.i<m.l.length-1) proximo(); else { S.s=null; S.g=null; S.mod=null; mudou() } }

/* ---------- online ---------- */
const meuEstado = () => ({pid:eu.pid, name:visita()?perfil.name:nm(0), av:perfil.av, at:J_?J_.code:null, q:fila.slice(0,4), rv:J_?S.rev:0, mesa:!J_&&S.aberta?{c:S.code,n:nm(minhas()[0]??0),v:S.seats.filter(x=>x.kind==="bot").length}:null});
function anuncia() { if(room) room.presence(meuEstado()).catch(()=>{}) }
const mesas = () => room ? room.peers().filter(p=>!p.sameTab&&p.presence.mesa&&p.presence.mesa.c).map(p=>limpa(p.presence.mesa)) : [];
let tx=0, ultimoTx=0;
function transmite() { if(!room||!S.aberta||visita()) return; clearTimeout(tx); tx=setTimeout(manda,60) }
async function manda() { ultimoTx=Date.now(); const {used,...pub}=S, bytes=new TextEncoder().encode(JSON.stringify(pub)); let b=""; for(const x of bytes) b+=String.fromCharCode(x); b=btoa(b); const T=3600, n=Math.ceil(b.length/T), r=S.rev;
  try { for(let i=0;i<n;i++) await room.emit("st",{c:S.code,r,i,n,d:b.slice(i*T,i*T+T)}) } catch(e) { if(e&&e.code==="not_permitted"){ S.aberta=false; anuncia(); render(); toast("Sua conta só pode entrar numa sala. Quem criou o jogo é que abre a sala.") } } }
let buf={r:0};
function recebe(m) { const d=m.data; if(!J_||m.sameTab||!d||d.c!==J_.code||!int(d.n,1,60)||!int(d.i,0,d.n-1)) return; if(d.r<buf.r&&buf.r-d.r<20&&Date.now()-buf.t<4000) return; /* pedaço atrasado de um estado velho */ if(buf.r!==d.r||buf.n!==d.n) buf={r:d.r,n:d.n,p:[]}; buf.t=Date.now(); buf.p[d.i]=String(d.d); if(buf.p.filter(x=>x!==undefined).length<d.n) return;
  try { const s=limpa(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(buf.p.join("")),c=>c.charCodeAt(0))))); if(!Array.isArray(s.seats)||s.seats.length<2||s.seats.length>MAX||(s.g&&!Object.hasOwn(G,s.g))) return; const antes=S.s&&S.s.k; usa(s); J_.ok=true; fila=fila.filter(x=>x.i>(S.ack[eu.pid]||0)); guarda(ses,"m5:S",S); guarda(ses,"m5:J",J_); if(!S.s||S.s.k!==antes||!fila.length) document.body.classList.remove("indo"); anuncia(); render(); P09.segue() } catch {} }
function sincroniza() { if(!room) return; const ps=room.peers().filter(p=>!p.sameTab);
  if (visita()) { const dn=ps.find(p=>p.presence.mesa&&p.presence.mesa.c===J_.code); if(dn&&room.direto) room.direto(dn.peer); const v=mesas().some(m=>m.c===J_.code); if(v) sumiu=0; else if(!sumiu) sumiu=Date.now(); render(); return }
  if (S.aberta) { let mud=false; const aqui=new Set();
    for (const p of ps) { const e=limpa(p.presence); if(e.at!==S.code||typeof e.pid!=="string"||!e.pid) continue; aqui.add(e.pid); const nome=txt(e.name,12)||"Visita", av=int(e.av,0,6)?e.av:0;
      let i=S.seats.findIndex(x=>x.pid===e.pid); if(i<0) i=S.seats.findIndex(x=>x.kind==="net"&&x.off&&norm(x.name)===norm(nome)); if(i<0&&!(S.fora||[]).includes(e.pid)){ i=S.seats.findIndex(x=>x.kind==="bot"); if(i<0&&!S.s&&S.seats.length<MAX){ poe(); i=S.seats.length-1 } } if(i<0) continue;
      const x=S.seats[i]; if(x.pid!==e.pid||x.name!==nome||x.av!==av||x.off||x.auto){ if(x.kind!=="net") toast(`${nome} entrou na sala`); S.seats[i]={kind:"net",name:nome,av,pid:e.pid}; mud=true }
      for (const q of Array.isArray(e.q)?e.q:[]) if(q&&Number.isFinite(q.i)&&q.i>(S.ack[e.pid]||0)&&q.a){ S.ack[e.pid]=q.i; mud=true; try{ comando(i,q.a) }catch{} } }
    S.seats.forEach(x=>{ if(x.kind==="net"&&!x.off&&!aqui.has(x.pid)&&room.connected()){ x.off=true; mud=true } });
    if (mud) { anuncia(); mudou() } else if (Date.now()-ultimoTx>(WEB?1200:1500)&&ps.some(p=>p.presence.at===S.code&&p.presence.rv!==S.rev)) manda(); }
  render() }
// quem chegou no meio de uma partida ganha cadeira antes da próxima
function acolhe() { if(!room||!S.aberta||visita()) return; for(const p of room.peers()){ if(p.sameTab) continue; const e=limpa(p.presence); if(e.at!==S.code||typeof e.pid!=="string"||!e.pid||(S.fora||[]).includes(e.pid)||S.seats.some(x=>x.pid===e.pid)||S.seats.length>=MAX) continue; poe({kind:"net",name:txt(e.name,12)||"Visita",av:int(e.av,0,6)?e.av:0,pid:e.pid}) } }
function engata(r) { room=r; const morre=()=>{ if(room===r){ room=null; render() } }; r.on("st",m=>{ if(room===r) recebe(m) },morre); for(const k of ["as","ap"]) r.on(k,m=>{ if(room===r) Palco.recebe(m) },morre); r.onPeers(()=>{ if(room===r) sincroniza() },morre); if(!ritmo) ritmo=setInterval(()=>{ if(fila.length) anuncia(); room?sincroniza():render() },900); anuncia(); transmite(); render() }
let trava=null; async function acesa() { try{ if(WEB&&onde&&document.visibilityState==="visible"&&(!trava||trava.released)) trava=await navigator.wakeLock.request("screen") }catch{} } // tela apagada derruba a conexão do celular
async function conecta(c) { if(onde===c) return; if(room){ room.sai(); room=null } onde=c; procuro=Date.now(); buf={r:0}; history.replaceState(null,"","#"+c.toUpperCase()); render(); acesa(); const r=await Rede.entra(c); if(onde!==c) return r.sai(); engata(r) }
function desconecta() { if(!WEB) return; if(room) room.sai(); room=null; onde=""; try{ trava?.release() }catch{} history.replaceState(null,"",location.pathname+location.search); render() }
async function ligaWeb() { ligou=true; const c=Rede.limpo(location.hash.slice(1)), vale=c.length===Rede.TAM; document.addEventListener("visibilitychange",acesa);
  addEventListener("hashchange",()=>{ const c=Rede.limpo(location.hash.slice(1)); if(c.length!==Rede.TAM||c===onde) return; if(S.aberta) return toast("Feche a sua sala antes de entrar em outra."); if(J_) levanta(); delete recusou[c]; conecta(c) });
  if(J_&&vale&&J_.code!==c) levanta(); if(S.aberta&&vale&&S.code!==c){ S.aberta=false; mudou() }
  if(J_) return conecta(J_.code); if(S.aberta) return conecta(S.code); if(!vale) return render(); await conecta(c);
  if(antiga&&antiga.aberta&&antiga.code===c) setTimeout(()=>{ if(onde===c&&!J_&&!S.aberta&&room&&room.connected()&&!mesas().length){ usa({...antiga,p9:null}); S.seats=S.seats.map(x=>x.kind==="net"?{...x,off:true}:x); mudou(); toast("Sua sala voltou.") } },7000) } // dono que fechou a aba e abriu o link de novo
async function liga() { if(WEB) return ligaWeb(); try { room = await window.claude?.use?.("room") || null } catch { room=null } ligou=true; if(!room) return render(); const morre=()=>{ room=null; render() }; room.on("st",recebe,morre); room.onPeers(sincroniza,morre); setInterval(sincroniza,2000); anuncia(); transmite(); render() }
function abre() { if(!room&&!WEB) return; if(nm(minhas()[0]??0)==="Você") return dlgPerfil(""); S.code=WEB?(Rede.limpo(S.code).length===Rede.TAM?S.code:Rede.novo()):S.code||Math.random().toString(36).slice(2,8); S.aberta=true; if(WEB) conecta(S.code); anuncia(); mudou(); dlgSala() }
function senta(c) { const n=perfil.name||""; if(!n) return dlgPerfil(c); J_={code:c}; sumiu=0; fila=[]; guarda(ses,"m5:minha",S); guarda(ses,"m5:J",J_); buf={r:0}; usa({...nova(),rev:0}); anuncia(); render() }
function levanta() { J_=null; fila=[]; guarda(ses,"m5:J",null); usa(pega(ses,"m5:minha")||nova()); S.aberta=false; guarda(ses,"m5:S",S); anuncia(); desconecta(); render() }

/* ---------- telas do hub ---------- */
const cadeira = i => { const x=S.seats[i], meu=visita()?x.pid===eu.pid:true; return `<button class="cad ${x.off?"off":""}" data-h="cad:${i}" ${meu?"":"disabled"}>${mee(i)}<span class="placa"><b>${x.name}</b><small>${x.kind==="bot"?"robô":x.off?"caiu":x.kind==="net"?"online":visita()?"dono":"aqui"}</small></span></button>` };
const WEB = typeof Rede!=="undefined"; // versão com link e código, sem login (rede.js)
let onde = "", procuro = 0, ritmo = 0;
const LINK = "https://claude.ai/artifact/2ShDbyeRJethd9Kvp9K21s", linkSala = () => location.origin+location.pathname+"#"+S.code.toUpperCase();
const convite = () => WEB ? `Bora jogar ${NOME}? Entra aqui: ${linkSala()}` : `Bora jogar Mesa de Quatro? Abre aqui, entra no Claude com o e-mail que eu convidei e toca em Entrar na sala: ${LINK}`;
const pessoas = () => S.seats.filter(x=>x.kind!=="bot"&&!x.off).length;
function online() { const ms=mesas();
  if (visita()&&sumiu&&Date.now()-sumiu>5000) return `<p><b>A sala fechou ou o dono saiu.</b> Se ele voltar, você entra de novo sozinho.</p><button class="pri" data-h="levanta">Sair da sala</button>`;
  if (visita()) return `<p><b>${J_.ok?`Você está na sala de ${nm(S.seats.findIndex(x=>x.kind==="local"))}.`:"Entrando na sala..."}</b> ${J_.ok&&!minhas().length?"Tem partida rolando. Você entra na próxima.":"Qualquer um pode escolher o jogo e tocar em Jogar."}</p><button data-h="levanta">Sair da sala</button>`;
  if (S.aberta) return `<p><b>Sala aberta, ${pessoas()} ${pessoas()===1?"pessoa":"pessoas"} aqui.</b> Cabem até ${MAX}. Robôs completam a mesa.</p><button class="pri" data-h="sala">Ver a sala</button>`;
  if (ms.length) return ms.map(m=>`<p><b>${txt(m.n,12)||"Alguém"} abriu uma sala.</b></p><button class="pri" data-h="senta:${codigo(m)}">Entrar na sala</button>`).join("")+`<button data-h="sala">Criar outra</button>`;
  if (WEB&&onde) return Date.now()-procuro<12000?`<p><b>Procurando a sala ${onde.toUpperCase()}...</b></p><button data-h="desiste">Cancelar</button>`:`<p><b>${room&&room.connected()?`Não achei a sala ${onde.toUpperCase()}.`:"Sem conexão com a sala."}</b> ${room&&room.connected()?"Quem criou precisa estar com a página aberta. Continuo procurando.":"Confira a internet deste aparelho. Continuo tentando."}</p><button data-h="digita">Digitar outro código</button><button data-h="desiste">Cancelar</button>`;
  return `<p><b>Cada um no seu aparelho?</b> Crie a sala e chame até nove amigos.</p><button class="pri" data-h="sala">Criar sala com amigos</button>${WEB?'<button data-h="digita">Tenho um código</button>':""}` }
const codigo = m => txt(m.c,8).replace(/[^a-z0-9]/g,"");
const viaDe = pid => { const p=room&&room.via&&room.peers().find(p=>p.presence.pid===pid); if(!p) return "chegou"; const [v,ms]=room.via(p.peer); return `${v==="direto"?"conexão direta":"pelo servidor"}${ms?`, ${ms} ms`:""}` };
const lugares = () => S.seats.map((x,i)=>`<li class="${x.kind==="bot"||x.off?"vago":""}">${mee(i)}<b>${x.kind==="bot"?"Vaga":x.name}</b><small>${x.kind==="bot"?"robô por enquanto":x.off?"caiu":x.kind==="net"?viaDe(x.pid):i===minhas()[0]?"você":"no seu aparelho"}</small></li>`).join("");
function qr(t) { const q=qrcode(0,"M"); q.addData(t); q.make(); const n=q.getModuleCount(); let d=""; for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(q.isDark(y,x)) d+=`M${x} ${y}h1v1h-1z`; return `<svg class="qr" viewBox="-2 -2 ${n+4} ${n+4}" role="img" aria-label="QR code da sala"><path fill="#fff" d="M-2-2h${n+4}v${n+4}h-${n+4}z"/><path fill="#221C1A" d="${d}"/></svg>` }
const sinal = () => room&&room.connected()?"":Date.now()-procuro<9000?"Ligando a sala...":"Sem conexão com a sala. Confira a internet deste aparelho.";
function dlgSala() { if(WEB){ if(!S.aberta) return abre(); return mostra(`<h2>Sala de ${nm(minhas()[0]??0)}</h2><p id="sinal" class="nota">${sinal()}</p><ul class="lugares" id="lugares">${lugares()}</ul>
  <div class="entrada"><div><small>Código da sala</small><strong class="senha">${S.code.toUpperCase()}</strong><a class="bt pri" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(convite())}">Mandar no WhatsApp</a><button data-h="copia">Copiar o convite</button></div>${qr(linkSala())}</div>
  <p class="nota">O amigo toca no link ou aponta a câmera para o QR. Sem login. A mesa cresce sozinha até ${MAX} pessoas. Deixe esta página aberta: é ela que comanda a sala.</p><div class="linha"><button class="pri" data-h="x">Escolher o jogo</button><button data-h="fecha">Fechar a sala</button></div>`,"sala") }
  if(!room) return mostra(`<h2>Jogar com amigos</h2><p><b>${ligou?"A sala online não está disponível nesta aba.":"Conectando a sala online..."}</b></p><p>${ligou?"Abra o jogo pelo link abaixo, com o seu login do Claude.":"Leva alguns segundos."}</p><p class="link">${LINK}</p><button data-h="copia">Copiar o link</button>`,"espera");
  if(!S.aberta) return abre();
  mostra(`<h2>Sala de ${nm(minhas()[0]??0)}</h2><ul class="lugares" id="lugares">${lugares()}</ul>
  <ol class="passos"><li><p><b>Libere a entrada.</b> Adicione o e-mail de cada amigo.</p><claude-share hidden><button type="button" class="pri">Convidar por e-mail</button></claude-share><small class="semshare">Use o Compartilhar do Claude, no topo deste artefato.</small></li>
  <li><p><b>Mande o convite.</b> Cole no grupo da galera.</p><button data-h="copia">Copiar convite</button></li>
  <li><p><b>Espere aqui.</b> O amigo abre o link, entra no Claude (a conta gratuita serve) e toca em Entrar na sala.</p></li></ol>
  <p class="nota">Deixe esta página aberta durante o jogo. É ela que comanda a sala.</p><div class="linha"><button class="pri" data-h="x">Escolher o jogo</button><button data-h="fecha">Fechar a sala</button></div>`,"sala") }
const recusou = {}; let ligou = false;
function atualizaSala() { const d=dlg(), t=d.open?d.dataset.tipo:""; if(t==="sala"){ if(WEB) $("#sinal").textContent=sinal(); const u=$("#lugares"), h=lugares(); if(u&&u.dataset.h!==h){ if(u.dataset.h) toca(523,784); u.innerHTML=h; u.dataset.h=h } return } if(t==="espera"&&(room||ligou!==d.ligou)){ d.ligou=ligou; return dlgSala() }
  if(d.open||S.s||S.aberta||visita()) return; const m=mesas().find(m=>m.v>0&&!recusou[codigo(m)]); if(m){ recusou[codigo(m)]=1; toca(523,659,784); dlgPerfil(codigo(m),txt(m.n,12)) } }
const pilula = () => `<div class="pilula"><button data-h="lugar:-1" aria-label="Tirar uma cadeira" ${visita()||ALL.length<=Math.max(2,gente())?"disabled":""}>${ICO.menos}</button><b>${ALL.length} na mesa</b><button data-h="lugar:1" aria-label="Pôr uma cadeira" ${visita()||ALL.length>=MAX?"disabled":""}>${ICO.mais}</button></div>`;
const abas = l => `<div class="abas" role="group" aria-label="Tipo de jogo">${[["tudo","Todos"],["kart","Kart"],["esporte","Esporte"],["arena","Arena"],["mesa","Mesa"]].map(([k,n])=>`<button data-h="cat:${k}" class="${cat===k?"on":""}" aria-pressed="${cat===k}">${n}</button>`).join("")}</div>`;
function casaHtml() { if(aba==="coroa") return salaoHtml(); if(DUPLAS[aba]) return P09.html(aba); const ord=ALL.slice().sort((a,b)=>S.night[b]-S.night[a]), l=lista3(), g=ORDEM[vitr], J=G[g];
  if (tem3d) { const urgente=visita()||S.aberta||mesas().length||onde, ret=antiga&&antiga.s&&!antiga.s.over&&!visita()&&!S.jogos&&G[antiga.g]; return `<section class="hero">${troca()}<div class="hero-t"><h1>${NOME}</h1>${pilula()}${ret?`<div class="aviso"><p><b>Partida de ${G[antiga.g].nome} pela metade.</b></p><button class="pri" data-h="retoma">Retomar</button></div>`:urgente?`<div class="aviso">${online()}</div>`:`<button class="convida" data-h="sala">Criar sala com amigos</button>${WEB?'<button class="tenho" data-h="digita">Tenho um código</button>':""}`}</div>
  <div class="vitrine">${abas()}<button class="seta" data-h="passa:-1" aria-label="Jogo anterior">${ICO.esq}</button><div class="rotulo" aria-live="polite"><h2>${J.nome}</h2><p>${J.tipo}, ${J.min} min, ${faixa(J.n)} pessoas</p></div><button class="seta" data-h="passa:1" aria-label="Próximo jogo">${ICO.dir}</button><div class="acao"><button data-h="caixa:${g}">${VERSAO_DE[g]?"Versões":"Regras"}</button><button class="pri gigante" data-h="${cabe(g)?"jogar":"caixa"}:${g}">Jogar</button><button data-h="desce">Módulos</button></div></div></section>${tampoHtml(ord,urgente||ret)}` }
  return `<section class="parede">${troca()}<div class="topo"><h1>${NOME}</h1><p>${ORDEM.length} jogos de galera, de 2 a ${MAX} pessoas.</p>${pilula()}</div><div class="cadeiras">${ALL.map(cadeira).join("")}</div></section>${tampoHtml(ord)}` }
const cartaoMod = m => { const ok=ALL.length>=m.n[0]&&ALL.length<=m.n[1]; return `<li class="modulo ${ok?"":"outra"}" style="--c:${m.cor};--t:${m.t}"><div><h3>${m.nome}</h3><span>${faixa(m.n)} pessoas</span></div><p>${m.d}</p><p class="seq">${m.l.map(g=>G[g].nome).join(", ")}</p><button data-h="modulo:${m.id}">Jogar os ${m.l.length}</button></li>` };
const prateleira = (h,l) => `<div class="cab"><h2>${h}</h2></div><div class="caixas">${l.map(g=>`<div class="item ${ALL.length<G[g].n[0]||ALL.length>G[g].n[1]?"outra":""}">${capa(g,"button",`data-h="caixa:${g}"`)}<p><b>${G[g].tipo}</b><span>${faixa(G[g].n)} pessoas, ${G[g].min} min</span></p></div>`).join("")}</div>`;
function tampoHtml(ord, semAviso) { return `<section class="tampo" id="estante">${semAviso?"":`<div class="faixa">${!tem3d&&antiga&&antiga.s&&!antiga.s.over&&!visita()&&!S.jogos?`<div class="aviso"><p><b>Tem uma partida de ${G[antiga.g].nome} pela metade.</b></p><button class="pri" data-h="retoma">Retomar</button></div>`:""}<div class="aviso">${online()}</div></div>`}
  <div class="estante"><div class="cab"><h2>Módulos prontos</h2><button data-h="sorteio">Sortear um jogo</button></div><ul class="modulos">${MODULOS.slice().sort((a,b)=>(ALL.length>=b.n[0]&&ALL.length<=b.n[1])-(ALL.length>=a.n[0]&&ALL.length<=a.n[1])).map(cartaoMod).join("")}</ul>
  <button class="cx-chama" data-h="aba:coroa">${figura("infernal")}${figura("rainha")}${figura("trovao")}<span><b>Coroa e Caos</b>Cartas em tempo real: 1 contra 1, 2 contra 2 e dez chefes</span></button><button class="cx-chama p9-chama" data-h="aba:p09"><span><b>Protocolo 09</b>Escape room em 3D para duas pessoas, com cinco finais</span></button><button class="cx-chama p9-chama a13-chama" data-h="aba:a13"><span><b>Ala 13</b>Terror em 3D para duas pessoas. De fones, no escuro</span></button><button class="cx-chama p9-chama cqr-chama" data-h="aba:cqr"><span><b>A Casa que Responde</b>Terror psicológico para dois, em seis capítulos</span></button>${prateleira("Kart",ORDEM.filter(g=>catDe(g)==="kart"))}${prateleira("Esporte",ORDEM.filter(g=>catDe(g)==="esporte"))}${prateleira("Arena, pura bagunça",ORDEM.filter(g=>catDe(g)==="arena"))}${prateleira("Jogos de mesa",ORDEM.filter(g=>catDe(g)==="mesa"))}</div>
  ${S.jogos?`<div class="noite"><div class="cab"><h2>Placar da noite</h2>${visita()?"":'<button data-h="zera">Zerar</button>'}</div><ol>${ord.map(i=>`<li>${selo(i)}<span class="barra"><i style="width:${S.night[i]/Math.max(1,S.night[ord[0]])*100}%;background:${CORES[i]}"></i></span><b>${S.night[i]}</b></li>`).join("")}</ol></div>`:""}</section>` }
function fimHtml() { if(S.g==="coroa") return fimCoroa(); const p=S.s.pts, J=G[S.g], ord=(S.s.du||ALL).slice().sort((a,b)=>p[b]-p[a]), v=(S.s.du||ALL).filter(i=>p[i]===p[ord[0]]), mo=J.mostra||(x=>x);
  const md=modAtual(), ult=md&&S.mod.i===md.l.length-1, mp=S.mod?S.mod.pts:[], cam=ult?ALL.filter(i=>mp[i]===Math.max(...mp)):[], unid=x=>J.arena&&!J.un?(x?`passou ${x}`:""):`${mo(x)} ${mo(x)===1?(J.un1||"ponto"):(J.un||"pontos")}`;
  const botoes=md&&!ult?`<button class="pri gigante" data-h="prox">Próximo: ${G[md.l[S.mod.i+1]].nome}</button><button data-h="casa">Parar por aqui</button>`:md?`<button class="pri gigante" data-h="modulo:${md.id}">Revanche do módulo</button><button data-h="casa">Voltar para o início</button>`:`<button class="pri gigante" data-h="de-novo">Jogar de novo</button><button data-h="sorteio">Sortear o próximo</button><button data-h="casa">Voltar para o início</button>`;
  const linhaMod=md?`<p>${ult?`Módulo ${md.nome}: ${lista(cam.map(nm))} ${cam.length>1?"levaram":"levou"} com ${Math.max(...mp)}`:`${md.nome}, ${S.mod.i+1} de ${md.l.length}`}</p>`:"";
  const h=J.coop?`${S.s.ok} de ${S.s.qs.length} palavras`:v.length===ord.length?S.s.du?"Empate":"Empate geral":`${lista(v.map(nm))} ${v.length>1?"venceram":"venceu"}`;
  const tabela=`<ol class="placar-fim ${ALL.length>5?"duas":""}">${ord.map(i=>`<li><b>${p.filter(y=>y>p[i]).length+1}º</b>${selo(i)}<span>${J.coop?"":unid(p[i])}</span><em>+${S.premio?S.premio[i]:0}</em></li>`).join("")}</ol>`;
  if (tem3d) return `<section class="hero fim3"><div class="hero-t"><h1>${h}</h1>${J.coop?`<p>${J.final(S.s)}</p>`:`<p>${J.nome}${S.s.vs?`, ${VERSOES[S.s.vs].nome}`:""}</p>`}${linhaMod}</div><div class="fim-b"><div class="linha centro">${botoes}</div><details class="ver"><summary>Ver a classificação</summary>${tabela}</details></div></section>`;
  return `<section class="parede fim">${'<i class="conf"></i>'.repeat(18)}<h1>${h}</h1>${J.coop?`<p>${J.final(S.s)}</p>`:""}${linhaMod}${tabela}<div class="linha centro">${botoes}</div></section>` }
function jogoHtml() { const s=S.s, g=S.g, J=G[g], meus=minhas(), pd=pendentes(g,s), meuP=pd.filter(i=>meus.includes(i)), varios=meus.length>1; let me=-1, corpo="", grupo=null;
  if (varios&&(J.grupo||[]).includes(s.ph)&&meuP.length) grupo=meuP;
  else if (s.res&&varios) me=-1;
  else if (meuP.length) me=foco=meuP.includes(foco)?foco:meuP[0];
  else if (meus.length===1) me=meus[0];
  if(arenaDe(g,s)) return ""; const ch=`${g}|${s.k}|${me}`; if(ch!==Lk){ const {cor,esp}=L; L={cor,esp}; Lk=ch; if(meuP.length&&!robo(meuP[0])) toca(587,784) }
  const cortina = varios&&!grupo&&me>=0&&meuP.length&&J.priv(s)&&visto!==me+"|"+(s.ph==="vez"||s.ph==="lance"?s.k:s.ph+(s.r??s.n??s.h??"")+(s.step??""));
  vista={me,cortina:!!cortina,pend:pd};
  if (cortina) corpo=`<div class="cortina">${mee(me)}<h2>Passe para ${nm(me)}</h2><p>Os outros, olhem para o teto.</p><button class="pri" data-h="revela">Sou ${nm(me)}, pode mostrar</button></div>`;
  else corpo=V[g](s,me,grupo);
  const outros=pd.filter(i=>!meus.includes(i)), caidos=visita()?[]:outros.filter(i=>S.seats[i].off&&!S.seats[i].auto), mo=J.mostra||(x=>x);
  return `${tem3d?`<div class="espaco ${["quarteirao","fila","dupla","role"].includes(g)?"alto":""}"></div>`:""}<section class="mesa-jogo">${tem3d?"":`<ul class="placar">${ALL.map(i=>`<li class="${pd.includes(i)?"vez":""} ${S.seats[i].off?"off":""}">${mee(i)}<b>${nm(i)}</b>${["golpe","dado","uma"].includes(g)?"":`<span>${g==="role"?s.mo[i]:mo(s.pts[i])}</span>`}</li>`).join("")}</ul>`}
  <div class="painel j-${g}" style="--jc:${J.cor}">${corpo}${s.res&&!s.auto?`<div class="segue"><button class="pri" data-a='{"t":"go"}'>Continuar</button></div>`:""}</div>
  ${caidos.map(i=>`<div class="aviso"><p><b>${nm(i)} caiu.</b> Se voltar com o mesmo nome, recupera a cadeira.</p><button data-h="auto:${i}">Robô joga no lugar</button></div>`).join("")}
  ${visita()&&sumiu&&Date.now()-sumiu>6000?`<div class="aviso"><p><b>O dono da mesa caiu.</b> O jogo continua quando ele voltar.</p><button data-h="levanta">Levantar</button></div>`:""}</section>` }
const colocacao = () => S.s.pts.map(x=>S.s.pts.filter(y=>y>x).length);
function etiqueta(i) { const x=S.seats[i], s=S.s, st=`style="--c:${CORES[i]};--t:${TEXTO[i]}"`; if(!s) return `<button ${st} data-h="cad:${i}" ${visita()&&x.pid!==eu.pid?"disabled":""}><b>${x.name}</b><small>${x.kind==="bot"?"robô":x.off?"caiu":x.kind==="net"?"online":visita()?"dono":"aqui"}</small></button>`;
  const g=S.g, mo=G[g].mostra||(v=>v), v=vista.pend.includes(i)&&!s.over; if(s.over) return `<div ${st}><b>${x.name}</b><small>${S.premio?`+${S.premio[i]}`:""}</small></div>`; const sub=x.off?"caiu":g==="golpe"?`${s.c[i]} ${s.c[i]===1?"moeda":"moedas"}`:g==="dado"?(s.n[i]?`${s.n[i]} ${s.n[i]===1?"dado":"dados"}`:"fora"):g==="uma"?(i===G.uma.quem(s)?"adivinha":"pista"):g==="role"?`<i class="caneco"></i>${s.ca[i]}<i class="moeda"></i>${s.mo[i]}`:g==="fila"?`${mo(s.pts[i])} queim.`:`${s.pts[i]} ${s.pts[i]===1?"ponto":"pontos"}`; return `<div ${st} class="${v?"vez":""} ${x.off?"off":""}"><b>${x.name}</b><small>${sub}</small></div>` }
let ultTags="";
function encena() { atualizaSala(); const ar=arenaDe(S.g,S.s); if(S.s) { const a=S.g==="coroa"&&!S.mod?"coroa":"mesa"; if(a!==aba){ aba=a; guarda(ses,"m6:aba",aba) } } const cx=S.s?S.g==="coroa"&&S.s.over:aba==="coroa", p9=!S.s&&!!DUPLAS[aba]; document.body.dataset.dupla=p9?aba:""; document.body.dataset.modo=p9?"p09":cx?"coroa":!S.s?"casa":S.s.over?"fim":ar?"arena":"jogo"; document.body.dataset.jogo=S.g||""; document.body.classList.toggle("cheia",ALL.length>5); if(ar) Salao.fecha(true); P09.cena(p9); Palco.sync(ar); const J=S.g&&S.s?G[S.g]:null; $("#onde").textContent=J&&!S.s.over?J.nome:""; $("#bR").hidden=$("#bS").hidden=!J||S.s.over; if(!tem3d||p9) return; if(ar) return; if(cx){ if(ultTags) $("#tags").innerHTML=ultTags=""; const [k,l]=S.s?heroiFim():cxPalco(); if(Cena.ok) Salao.abre(k,S.s?"fim":"salao",l); return } Salao.fecha(); if(!S.s||S.s.over) vista={me:-1,cortina:false,pend:[]}; const t=ALL.map(etiqueta).join(""); if(t!==ultTags) $("#tags").innerHTML=ultTags=t;
  if(ar) return; Cena.sync({modo:document.body.dataset.modo,lista:S.s?null:lista3().map(g=>ORDEM.indexOf(g)),g:S.g,s:S.s,seats:S.seats,sel:vitr,me:vista.me,cortina:vista.cortina,pend:vista.pend,fant:L.fant,v:L.v,lugar:S.s?colocacao():null}) }
function render() { if(riscando) return; const h=!S.s?casaHtml():S.s.over?fimHtml():jogoHtml(); if(h===ultimo) return encena(); const a=document.activeElement, id=a&&a.id, ini=a&&a.selectionStart, y=scrollY, tela=S.s?S.g+S.s.k+S.s.ph:"casa", novaT=render.t!==tela, subiu=!!S.s!==!!render.j; ultimo=h; $("#app").innerHTML=h; $("#app").classList.toggle("entra",novaT); render.t=tela; render.j=S.s;
  if(id&&!novaT){ const e=document.getElementById(id); if(e){ e.focus({preventScroll:true}); try{ if(ini!=null) e.setSelectionRange(ini,ini) }catch{} } } scrollTo(0,subiu?0:y); encena() }

/* ---------- diálogos ---------- */
const dlg = () => $("#dlg");
function mostra(h, tipo="") { dlg().dataset.tipo=tipo; dlg().innerHTML=h+'<button class="x" data-h="x" aria-label="Fechar">×</button>'; if(!dlg().open) dlg().showModal() }
const regras = g => `<ol class="regras">${G[g].regra.map(r=>`<li>${r}</li>`).join("")}</ol><p class="ref">Na linha de ${G[g].ref}</p>`;
const versoesHtml = (g,ja) => { const l=VERSAO_DE[g]; if(!l||ja) return ""; return `<h3 class="vh">Versão</h3><div class="versoes"><button data-h="versao:" aria-pressed="true">Clássica</button>${l.map(v=>`<button data-h="versao:${v}" aria-pressed="false">${VERSOES[v].nome}</button>`).join("")}</div><p id="ver-d" class="nota">As regras de sempre.</p>` };
function dlgCaixa(g) { const J=G[g], falta4=!cabe(g), ja=S.s&&!S.s.over; mostra(`<div class="abre">${capa(g)}<div><h2>${G[g].nome}</h2><p>${G[g].tipo}, uns ${J.min} minutos, ${faixa(J.n)} pessoas</p>${ja?"":falta4?`<p>${gente()>J.n[1]?`<b>Vai até ${J.n[1]} pessoas</b>, e vocês são ${gente()}.`:`<b>Precisa de pelo menos ${J.n[0]} pessoas de verdade.</b> Crie uma sala com amigos, ou toque nas cadeiras e troque robôs por gente.`}</p>`:`<button class="pri" data-jogo="${g}" data-h="jogar:${g}">Jogar</button>`}</div></div>${versoesHtml(g,ja)}${regras(g)}`) }
const avatares = n => `<div class="linha avs">${[0,1,2,3,4,5,6].map(a=>`<label><input type="radio" name="av" value="${a}" ${a===n?"checked":""}>${boneco("#D7261E",a)}<span class="so">rosto ${a+1}</span></label>`).join("")}</div>`;
function dlgCadeira(i) { const x=S.seats[i], v=visita(); if(!v&&x.kind==="net") return mostra(`<h2>${x.name}</h2><p>Está jogando de outro aparelho.</p><button data-h="tira:${i}">Tirar da mesa</button>`);
  mostra(`<form data-cad="${i}"><h2>Cadeira ${i+1}</h2>${v?"":`<fieldset><legend>Quem senta aqui</legend><div class="linha"><label class="opt"><input type="radio" name="kind" value="local" ${x.kind==="local"?"checked":""}> Pessoa, neste aparelho</label><label class="opt"><input type="radio" name="kind" value="bot" ${x.kind==="bot"?"checked":""}> Robô</label></div></fieldset>`}<label for="nome">Nome</label><input id="nome" name="nome" maxlength="12" autocomplete="off" value="${x.name}"><p>Rosto</p>${avatares(x.kind==="bot"?i:x.av)}<div class="linha"><button class="pri">Pronto</button>${!v&&ALL.length>2&&x.kind!=="net"&&i!==minhas()[0]?`<button type="button" data-h="some:${i}">Tirar a cadeira</button>`:""}</div></form>`) }
function dlgPerfil(c, dono) { mostra(`<form data-perfil="${c}"><h2>${dono?`${dono} está te chamando para jogar`:c?"Quem está chegando?":"Criar sala"}</h2><label for="nome">Seu nome</label><input id="nome" name="nome" maxlength="12" autocomplete="off" required value="${perfil.name&&perfil.name!=="Você"?perfil.name:""}"><p>Rosto</p>${avatares(int(perfil.av,0,6)&&perfil.name?perfil.av:R(7))}<button class="pri">${c?"Entrar na sala":"Criar sala"}</button></form>`) }

const H = { ...HCX,
  x(){ dlg().close() }, montar(n){ Montador.abre(n) }, "bar-ok"(){ Montador.salva() }, cad(i){ dlgCadeira(+i) }, caixa:dlgCaixa, regras(g){ g=g||S.g; mostra(`<h2>${G[g].nome}</h2>${regras(g)}`) }, sala(){ dlgSala() }, digita(){ mostra(`<form data-codigo="1"><h2>Entrar com código</h2><label for="cod">Código da sala</label><input id="cod" name="cod" class="cod" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" required><button class="pri">Procurar a sala</button></form>`) }, desiste(){ desconecta() }, copia(){ const t=convite(); navigator.clipboard.writeText(t).then(()=>toast("Convite copiado. Cole no grupo."),()=>{ const b=document.querySelector("dialog [data-h=copia]"); if(b&&!dlg().querySelector(".link")) b.insertAdjacentHTML("afterend",`<p class="link">${WEB?linkSala():LINK}</p>`); toast("Copie o link que apareceu.") }) },
  passa(n){ const l=lista3(), k=l.indexOf(ORDEM[vitr]); vitr=ORDEM.indexOf(l[(k+ +n+l.length)%l.length]); toca(330+vitr*22); render() }, desce(){ $("#estante").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}) },
  cat(k){ cat=k; toca(392); render() }, lugar(n){ if(visita()||S.s) return; cadeiras(Math.max(2,gente(),Math.min(MAX,ALL.length+ +n))); toca(+n>0?523:392); mudou() },
  some(i){ dlg().close(); if(S.s||ALL.length<3) return; tiraCadeira(+i); mudou() },
  modulo(id){ if(dlg().open) dlg().close(); if(visita()) pede({t:"_mod",m:id}); else modulo(id) }, prox(){ if(visita()) pede({t:"_prox"}); else proximo() },
  jogar(g){ const [j,v=""]=String(g).split("~"); dlg().close(); vitr=Math.max(0,ORDEM.indexOf(j)); if(visita()) pede({t:"_ini",g:j,v}); else { S.mod=null; comeca(j,v) } }, versao(v){ const b=dlg().querySelector("[data-jogo]"); if(!b) return; dlg().querySelectorAll(".versoes button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.h==="versao:"+v)); b.dataset.h=`jogar:${b.dataset.jogo}${v?"~"+v:""}`; dlg().querySelector("#ver-d").textContent=v?VERSOES[v].d:"As regras de sempre."; toca(v?523:392) },
  "de-novo"(){ const x=S.s?[S.s.fm,S.s.vs].filter(Boolean).join("."):""; H.jogar(S.g+(x?"~"+x:"")) }, sorteio(){ const l=ORDEM.filter(g=>g!==S.g&&cabe(g)&&ALL.length>=G[g].n[0]&&ALL.length<=G[g].n[1]); const g=pick(l); if(S.s) H.jogar(g); else dlgCaixa(g) },
  casa(){ if(visita()) return pede({t:"_casa"}); S.s=null; S.g=null; S.mod=null; mudou() },
  sai(){ mostra(visita()?`<h2>Sair da sala?</h2><p>Um robô pode assumir a sua cadeira.</p><button class="pri" data-h="levanta">Sair</button>`:`<h2>Encerrar esta partida?</h2><p>Ela não conta para o placar da noite.</p><button class="pri" data-h="encerra">Encerrar</button>`) },
  encerra(){ dlg().close(); S.s=null; S.g=null; S.mod=null; mudou() }, abre, fecha(){ if(dlg().open) dlg().close(); S.aberta=false; S.seats=S.seats.map((x,i)=>x.kind==="net"?{kind:"bot",name:NOMES[i],av:i%7}:x); anuncia(); mudou(); desconecta() },
  senta, levanta(){ if(dlg().open) dlg().close(); levanta() }, tira(i){ dlg().close(); (S.fora=S.fora||[]).push(S.seats[i].pid); S.seats[i]={kind:"bot",name:NOMES[i],av:+i%7}; if(!S.s&&ALL.length>4) tiraCadeira(+i); mudou() },
  auto(i){ S.seats[i].auto=true; mudou() }, zera(){ S.night=zero(); S.jogos=0; mudou() },
  retoma(){ usa({...antiga,aberta:false,p9:null}); S.seats=S.seats.map(x=>x.kind==="net"?{...x,off:true}:x); mudou() },
  revela(){ const s=S.s; visto=foco+"|"+(s.ph==="vez"||s.ph==="lance"?s.k:s.ph+(s.r??s.n??s.h??"")+(s.step??"")); render() },
  tela(){ Cheia.alterna() },
  som(){ som=!som; guarda(loc,"m4:som",som); pintaSom(); toca(660) },
};

/* ---------- eventos ---------- */
addEventListener("pointerdown",()=>{ try{ ac=ac||new AudioContext(); ac.resume() }catch{} },{capture:true});
document.addEventListener("click",e=>{ if(e.target===dlg()) return dlg().close(); const b=e.target.closest("[data-a],[data-l],[data-u],[data-h],[data-tr],[data-todos]"); if(!b||b.disabled) return; const d=b.dataset;
  if(d.h!==undefined){ const [k,...r]=d.h.split(":"); return H[k](r.join(":")) }
  if(d.l){ const [k,v]=JSON.parse(d.l); L[k]=v===null?undefined:v; if(k==="p"&&S.g==="quarteirao") L.o=0; return render() }
  if(d.tr!==undefined){ const j=+d.tr, c=L.tr||[], n=S.s.h[S.s.a.by].length-2; L.tr=c.includes(j)?c.filter(x=>x!==j):[...c,j].slice(-n); return render() }
  const me=d.s!==undefined?+d.s:foco>=0&&pendentes(S.g,S.s).includes(foco)&&minhas().includes(foco)?foco:minhas()[0];
  if(d.todos!==undefined){ const l=pendentes(S.g,S.s).filter(i=>minhas().includes(i)); for(const i of l) envia({t:"ok"},i); return }
  if(d.a){ if(me===undefined) return toast("Você está assistindo."); return envia(JSON.parse(d.a),me) }
  if(d.u==="mira") return envia({v:L.v??50},me);
  if(d.u==="gira"||d.u==="vira"){ const os=ORI[L.p], c=os[(L.o||0)%os.length], g=c.map(([x,y])=>d.u==="gira"?[-y,x]:[-x,y]), mx=Math.min(...g.map(p=>p[0])), my=Math.min(...g.map(p=>p[1])), k=JSON.stringify(g.map(([x,y])=>[x-mx,y-my]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])); L.o=os.findIndex(o=>JSON.stringify(o)===k); return render() }
  if(d.u==="volta"){ L.d=(L.d||"").split(".").slice(0,-1).join("."); return render() } if(d.u==="limpa"){ L.d=""; return render() }
  if(d.u==="manda"){ if(!L.d) return toast("Rabisque alguma coisa antes."); return envia({v:L.d},me) } });
document.addEventListener("input",e=>{ const t=e.target; if(t.dataset.m==="txt") L.txt=limpa(t.value); if(t.dataset.m==="v"){ L.v=+t.value; document.querySelector("[data-live]")?.style.setProperty("--v",L.v); Cena.agulha(L.v) } if(t.dataset.c){ L[t.dataset.c]=t.checked } });
document.addEventListener("submit",e=>{ e.preventDefault(); const f=e.target, d=f.dataset, av=+(f.elements.av?.value||0), nome=limpa(txt(f.elements.nome?.value,12));
  if(d.f){ const me=foco>=0&&minhas().includes(foco)&&pendentes(S.g,S.s).includes(foco)?foco:minhas()[0]; return envia({...JSON.parse(d.f),v:f.elements.txt.value},me) }
  if(d.codigo){ const c=Rede.limpo(f.elements.cod.value); if(c.length!==Rede.TAM) return toast(`O código tem ${Rede.TAM} letras e números.`); dlg().close(); delete recusou[c]; if(onde===c) desconecta(); return conecta(c) }
  if(d.perfil!==undefined){ perfil={name:nome||"Visita",av}; guarda(loc,"m4:perfil",perfil); dlg().close(); if(d.perfil) return senta(d.perfil); Object.assign(S.seats[minhas()[0]??0],{name:perfil.name==="Você"?"Dono":perfil.name,av}); return abre() }
  if(d.cad){ const i=+d.cad; dlg().close(); if(visita()){ perfil={name:nome||perfil.name,av}; guarda(loc,"m4:perfil",perfil); anuncia(); return } const k=f.elements.kind.value; S.seats[i]={kind:k,name:nome||NOMES[i],av}; if(k==="local"&&minhas()[0]===i){ perfil={name:nome,av}; guarda(loc,"m4:perfil",perfil) } anuncia(); mudou() } });
document.addEventListener("change",e=>{ if(e.target.name==="kind"&&e.target.value==="local"){ const n=$("#nome"); if(NOMES.includes(n.value)){ n.value=""; n.focus() } } });
const noPad = (e,p) => { const r=p.getBoundingClientRect(), c=v=>Math.max(0,Math.min(511,Math.round(v))); return [c((e.clientX-r.left)/r.width*512),c((e.clientY-r.top)/r.height*512)] };
document.addEventListener("pointerdown",e=>{ const p=e.target.closest?.("#pad"), l=e.target.closest?.("#lote");
  if(p){ e.preventDefault(); if((L.d||"").length>TINTA_MAX-20) return toast("Acabou a tinta. Desfaça um traço ou mande assim."); const c=noPad(e,p); p.setPointerCapture(e.pointerId); riscando={p,u:c,t:(L.cor===7?"HC":B64[L.cor||0]+B64[L.esp||0])+ponto(...c)}; p.querySelector("g").insertAdjacentHTML("beforeend",traco(riscando.t)) }
  if(l&&minhas().includes(S.s.cur)){ const r=l.getBoundingClientRect(), f=v=>Math.max(0,Math.min(13,Math.floor(v))); L.cx=f(((e.clientX-r.left)/r.width*142-1)/10); L.cy=f(((e.clientY-r.top)/r.height*142-1)/10); if(L.p===undefined) toast("Escolha um prédio primeiro."); render() } });
document.addEventListener("pointermove",e=>{ if(!riscando) return; const c=noPad(e,riscando.p), u=riscando.u; if(Math.hypot(c[0]-u[0],c[1]-u[1])<7||(L.d||"").length+riscando.t.length>TINTA_MAX) return; riscando.u=c; riscando.t+=ponto(...c); const g=riscando.p.querySelector("g"); g.lastElementChild.outerHTML=traco(riscando.t); $("#nivel").style.width=100-100*((L.d||"").length+riscando.t.length)/TINTA_MAX+"%" });
for(const ev of ["pointerup","pointercancel"]) document.addEventListener(ev,()=>{ if(!riscando) return; L.d=(L.d?L.d+".":"")+riscando.t; riscando=null; ultimo=""; render() });
document.addEventListener("keydown",e=>{ const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]; if(["arena","p09"].includes(document.body.dataset.modo)) return; if(!S.s&&(tem3d||aba==="coroa")&&v&&v[0]&&!dlg().open&&!e.target.closest("input")) return aba==="coroa"?H["cx-anda"](v[0]):H.passa(v[0]); if(!v||!S.s||S.g!=="quarteirao"||L.p===undefined||dlg().open) return; e.preventDefault(); L.cx=Math.max(0,Math.min(13,(L.cx??6)+v[0])); L.cy=Math.max(0,Math.min(13,(L.cy??6)+v[1])); render() });

guarda(ses,"m4:eu",eu);
pintaSom(); pintaTela();
document.body.classList.toggle("tres",tem3d);
render(); robos(); liga();
function plano(){ if(!tem3d) return; tem3d=false; document.body.classList.remove("tres","pronto"); $("#tags").innerHTML=""; ultTags=ultimo=""; render() }
if (tem3d) { const t=document.createElement("script"); t.src="three.min.js"; const lim=setTimeout(plano,20000); t.onerror=()=>{ clearTimeout(lim); plano() };
  t.onload=async()=>{ if(!tem3d) return; clearTimeout(lim); try{ await Promise.race([document.fonts.load('80px "Lilita One"',"Mesa"),new Promise(r=>setTimeout(r,2500))]) }catch{}
    try{ Cena.inicia($("#cena"),{ passa:n=>H.passa(n), cadeira:i=>{ if(!visita()||S.seats[i].pid===eu.pid) dlgCadeira(i) }, caixa:i=>{ if(i===vitr) dlgCaixa(ORDEM[i]); else { vitr=i; render() } }, morreu:plano,
      celula:c=>{ if(!S.s||S.g!=="quarteirao"||S.s.cur!==vista.me||!minhas().includes(S.s.cur)) return; if(L.p===undefined){ if(!toast.q||Date.now()-toast.q>2000){ toast.q=Date.now(); toast("Escolha um prédio primeiro.") } return } if(L.cx===c[0]&&L.cy===c[1]) return; L.cx=c[0]; L.cy=c[1]; render() } }); encena(); document.body.classList.add("pronto") }catch(e){ console.warn(e); Cena.ok=false; plano() } }; document.head.append(t) }
