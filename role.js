// Rolê: tabuleiro com moedas e canecos, e um minigame da Arena a cada rodada. E os módulos prontos por tamanho de mesa.
const CASAS = "Saatavpataavtapavaat"; // 20 casas em volta do quarteirão: S largada, a +3, v -3, t treta, p presente
const PRECO = 10, QC = CASAS.length;
const DADOS = { n:{nome:"Normal",d:"1 a 6",f:()=>1+R(6)}, d:{nome:"Devagar",d:"1 a 3",f:()=>1+R(3)}, t:{nome:"Turbo",d:"4 a 8, custa 3",f:()=>4+R(5),custo:3} };
const TRETAS_ROLE = [
  (s,i,o)=>{ const r=ALL.filter(x=>x!==i).sort((a,b)=>s.mo[b]-s.mo[a])[0], q=Math.min(4,s.mo[r]); s.mo[r]-=q; s.mo[i]+=q; return [[i],` passou a mão em ${q} moedas de `,[r]] },
  (s,i,o)=>{ [s.pos[i],s.pos[o]]=[s.pos[o],s.pos[i]]; return [[i]," trocou de lugar com ",[o]] },
  (s,i)=>{ let q=0; for(const x of ALL) if(x!==i&&s.mo[i]>0&&q<5){ s.mo[i]--; s.mo[x]++; q++ } return [[i],` pagou a rodada: ${q} moedas para a mesa`] },
  (s,i)=>{ let q=0; for(const x of ALL) if(x!==i){ const m=Math.min(N()>5?1:2,s.mo[x]); s.mo[x]-=m; q+=m } s.mo[i]+=q; return [[i],` fez aniversário e ganhou ${q} moedas`] },
  (s,i)=>{ const q=Math.min(6,s.mo[i]); s.mo[i]-=q; return [[i],` levou multa de ${q} moedas`] },
  (s,i)=>{ s.mo[i]+=8; return [[i]," achou uma carteira: +8"] },
  (s,i)=>{ s.pos[i]=(s.pos[i]+QC-3)%QC; return [[i]," esqueceu a chave e voltou 3 casas"] },
  (s,i)=>{ G.role.muda(s); return [[i]," espantou o garçom: o caneco mudou de lugar"] },
];
G.role = {
  nome:"Rolê", cor:"#0B7A75", tinta:"#fff", tipo:"Tabuleiro e Arena", n:[2,10], min:8, ref:"Mario Party, Pummel Party",
  regra:["Todo mundo escolhe um dado e anda ao mesmo tempo pelo quarteirão.","Casa azul dá 3 moedas, vermelha tira 3, amarela é presente, roxa é treta.",`Passe pelo garçom com ${PRECO} moedas e o caneco de ouro é seu. Depois ele muda de lugar.`,"Toda rodada termina num minigame da Arena que paga moedas. Vence quem tiver mais canecos; moedas desempatam."],
  start(){ const s={r:0,tot:N()>6?4:5,pos:zero(),de:zero(),mo:ALL.map(()=>10),ca:zero(),vit:zero(),pts:zero(),in:{},ev:[],ja:[]}; s.cx=0; this.muda(s); phase(s,"dado"); return s },
  muda(s){ const v=s.cx; do s.cx=R(QC); while(CASAS[s.cx]==="S"||Math.min((s.cx-v+QC)%QC,(v-s.cx+QC)%QC)<5) },
  pend:s=>s.ph==="dado"?falta(s):[], priv:()=>false,
  falta(s,i){ return (s.cx-s.pos[i]+QC)%QC||QC },
  act(s,i,a){ const D=DADOS[a.d]; if(s.ph!=="dado"||!Object.hasOwn(DADOS,String(a.d))) return "Escolha um dado."; if(s.mo[i]<(D.custo||0)) return "Faltam moedas para o turbo."; s.in[i]=a.d; if(falta(s).length) return;
    s.ev=[]; s.d=zero(); s.de=[...s.pos]; s.via=[]; for(const p of shuf(ALL)){ const T=DADOS[s.in[p]], antes=s.mo[p]; s.mo[p]-=T.custo||0; const d=s.d[p]=T.f(), e={i:p,d,t:[]};
      for(let n=0;n<d;n++){ s.pos[p]=(s.pos[p]+1)%QC; if(s.pos[p]===0){ s.mo[p]+=5; e.t.push([[p]," passou pela largada: +5"]) } if(s.pos[p]===s.cx&&s.mo[p]>=PRECO){ s.mo[p]-=PRECO; s.ca[p]++; e.c=1; e.t.push([[p]," levou um caneco de ouro!"]); this.muda(s) } }
      s.via[p]=s.pos[p]; const c=CASAS[s.pos[p]]; if(c==="a") s.mo[p]+=3; if(c==="v") s.mo[p]=Math.max(0,s.mo[p]-3); if(c==="p"){ s.mo[p]+=6; e.t.push([[p]," ganhou um presente: +6"]) } if(c==="t") e.t.push(pick(TRETAS_ROLE)(s,p,pick(ALL.filter(x=>x!==p)))); e.g=s.mo[p]-antes; s.ev.push(e) }
    s.in={}; s.auto=5200+Math.max(...s.d)*230; phase(s,"anda",true) },
  next(s){ if(s.ph==="anda"){ delete s.auto; const l=ARENAS.filter(g=>G[g].n[1]>=N()&&!s.ja.includes(g)&&!(g==="cabo"&&N()>8)), g=pick(l); s.ja.push(g); s.mini={g,sem:R(1e9),q:g==="vala"?shuf(VFS).slice(0,8):undefined,vs:R(5)<2&&(VERSAO_DE[g]||[]).length?pick(VERSAO_DE[g]):""}; return phase(s,"mini") }
    if(s.ph==="premio"){ delete s.auto; s.de=[...s.pos]; if(++s.r===s.tot){ s.pts=ALL.map(i=>s.ca[i]*1000+s.mo[i]); return s.over=true } phase(s,"dado") } },
  fimMini(s,pts){ s.g=pts.map(x=>[10,6,4][pts.filter(y=>y>x).length]??2); s.g.forEach((x,i)=>{ s.mo[i]+=x; if(x===10) s.vit[i]++ }); s.auto=6500; phase(s,"premio",true) },
  bot(s,i){ const f=this.falta(s,i); if(s.mo[i]>=PRECO+3&&f>=4&&f<=8) return {d:"t"}; if(s.mo[i]>=PRECO&&f<=3) return {d:Math.random()<.5?"n":"d"}; return {d:Math.random()<.75?"n":Math.random()<.5||s.mo[i]<6?"d":"t"} },
  mostra:v=>`${Math.floor(v/1000)} ${Math.floor(v/1000)===1?"caneco":"canecos"} e ${v%1000}`, un:"moedas", un1:"moeda",
};
ORDEM.splice(0,ORDEM.length,"role","corrida","empurra","rabisco","volei","golpe","caramelo","kartbol","balela","coxinha","golfe","saideira","panela","rastro","quarteirao","cesta","vala","boa","derby","queimada","infiltrado","cadeira","golzinho","dado","cor","tomate","uma","barreira","piso","fila","pinta","mangueira","termo","batatinha","coco","dupla","cabo");

// sequências prontas: jogam-se em ordem, somando pontos
const MODULOS = [
  {id:"dois",n:[2,2],nome:"A Dois",d:"Duelo sem ninguém para culpar.",cor:"#FF7DB0",t:"#221C1A",l:["empurra","quarteirao","tomate","golpe","mangueira"]},
  {id:"quarteto",n:[3,4],nome:"Quarteto",d:"O clássico: blefe, bobeira e uma laje perigosa.",cor:"#1F5BE0",t:"#fff",l:["balela","coxinha","golpe","empurra","saideira"]},
  {id:"turma",n:[5,7],nome:"Turma",d:"Mesa cheia, times e acusação sem prova.",cor:"#0B8A50",t:"#fff",l:["panela","boa","golzinho","infiltrado","pinta"]},
  {id:"festao",n:[8,10],nome:"Festão",d:"Todo mundo joga ao mesmo tempo, ninguém fica esperando.",cor:"#D7261E",t:"#fff",l:["vala","balela","piso","saideira","batatinha"]},
  {id:"arena",n:[2,10],nome:"Só Pancadaria",d:"Seis minigames seguidos, sem respirar.",cor:"#F28A1E",t:"#221C1A",l:["coxinha","empurra","tomate","panela","mangueira","golzinho"]},
  {id:"gp",n:[2,10],nome:"Grande Prêmio",d:"Quatro provas de motor ligado.",cor:"#1F5BE0",t:"#fff",l:["corrida","derby","kartbol","rastro"]},
  {id:"olimpiada",n:[2,10],nome:"Olimpíada do Bairro",d:"Seis esportes, uma medalha, zero preparo físico.",cor:"#0B8A50",t:"#fff",l:["barreira","volei","cesta","golfe","queimada","golzinho"]},
  {id:"zoeira",n:[2,10],nome:"Pura Bagunça",d:"Cachorro, cadeira e chão que some.",cor:"#FF7DB0",t:"#221C1A",l:["cadeira","caramelo","cor","coxinha","rastro","tomate"]},
  {id:"papo",n:[3,10],nome:"Só no Papo",d:"Sem correria: mentira, pista e resposta torta.",cor:"#7C3AED",t:"#fff",l:["boa","balela","infiltrado","termo","uma"]},
];
// que minigame está rolando agora, se houver
const arenaDe = (g,s) => !s||s.over||!g?null:G[g].arena?{g,cfg:s,k:s.k}:g==="role"&&s.ph==="mini"?{g:s.mini.g,cfg:s.mini,k:s.k}:null;
if (typeof module !== "undefined") Object.assign(module.exports,{MODULOS,arenaDe,CASAS});
