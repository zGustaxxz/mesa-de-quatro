// Arena: minigames em tempo real. Sem DOM aqui; o desenho está em arena3d.js e os controles em palco.js.
// Cada aparelho simula os PRÓPRIOS bonecos (o controle responde na hora, mesmo com rede lenta) e avalia os perigos
// do cenário, que são função do relógio da partida. O dono da sala simula robôs, objetos, pontos e trombadas (w.h).
const TA = {passo:1/60, raio:.42, vel:4.7, grav:21, pulo:7.6, contagem:7};
const hip = Math.hypot, limita = (v,a,b) => Math.max(a,Math.min(b,v)), entre = (a,b) => a+Math.random()*(b-a);
const sorte = s => { let a=s>>>0; return () => { a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296 } }; // sorteio igual em todos os aparelhos
const VAZIO = -99;

const novoP = (x,z,a=0) => ({x,y:0,z,vx:0,vy:0,vz:0,a,vivo:true,chao:true,corre:0,cd:0,tonto:0,imune:0,dn:0,tn:0,vd:3,hc:0,hx:0,hz:0,hv:0,sg:0});
// roda de largada, de frente para o centro
const roda = (n,r) => Array.from({length:n},(_,i)=>{ const t=i/n*Math.PI*2+Math.PI/2; return [Math.cos(t)*r,Math.sin(t)*r] });
const nasceEm = (w,l) => { w.P=l.map(([x,z])=>novoP(x,z,Math.atan2(-x,-z))) };
const vivos = w => w.P.map((_,i)=>i).filter(i=>w.P[i].vivo);
const perto = (w,i,f=()=>true) => { let m=-1,d=1e9; w.P.forEach((q,j)=>{ if(j!==i&&q.vivo&&f(j)){ const e=hip(q.x-w.P[i].x,q.z-w.P[i].z); if(e<d){d=e;m=j} } }); return [m,d] };
const rumo = (p,x,z,f=1) => { const d=hip(x-p.x,z-p.z)||1; return {x:(x-p.x)/d*f,z:(z-p.z)/d*f} };
const caixote = (w,L) => { for(const p of w.P){ p.x=limita(p.x,-L[0],L[0]); p.z=limita(p.z,-L[1],L[1]) } };

/* ---------- movimento de um boneco (só quem é dono dele chama) ---------- */
function mexe(w, i, k, dt) { const J=MINI[w.g], p=w.P[i]; if(!p.vivo) return; k=k||{x:0,z:0};
  let mx=k.x||0, mz=k.z||0; const f=hip(mx,mz); if(f>1){ mx/=f; mz/=f }
  p.cd-=dt; p.corre-=dt; p.tonto-=dt; p.imune-=dt; p.sg-=dt; if(k.a) p.sg=.13; // pulo apertado um tiquinho antes de tocar o chão ainda vale
  if(p.tonto>0||w.t<0||J.parado){ mx=mz=0 }
  const V=vs(w), gig=V==="gigante"?1.45:1, v=(J.vel?J.vel(w,i):1)*TA.vel*(V==="turbo"?1.3:1);
  if(J.anda) J.anda(w,i,k,dt,mx,mz,Math.min(1,f)); else if(p.corre>0){ p.vx=Math.sin(p.a)*10.5; p.vz=Math.cos(p.a)*10.5 } else { const g=(p.tonto>0?1.6:p.chao?13:5)*(V==="gelo"&&p.chao?J.gelo||.17:1); p.vx+=(mx*v-p.vx)*Math.min(1,g*dt); p.vz+=(mz*v-p.vz)*Math.min(1,g*dt) }
  if(!J.anda&&f>.15&&p.tonto<=0&&w.t>=0){ let d=Math.atan2(mx,mz)-p.a; d=Math.atan2(Math.sin(d),Math.cos(d)); p.a+=d*Math.min(1,16*dt) } if(k.mira!==undefined&&!J.anda&&p.tonto<=0&&w.t>=0&&p.corre<=0) p.a=k.mira;
  if(w.t>=0&&p.tonto<=0){ if(p.sg>0&&p.chao&&!J.semPulo&&!(p.pj>w.t)){ p.pj=w.t+(J.cdPulo||0); p.vy=TA.pulo; p.chao=false; p.sg=0; w.ev.push(["pulo",i]) }
    if(k.b&&p.cd<=0){ if(J.modoB?J.modoB(w,i)==="joga":J.joga){ p.cd=J.joga; p.tn++; w.ev.push(["joga",i]) } else if(!J.parado){ p.corre=J.arranco||.17; p.cd=J.cd||.95; p.dn++; w.ev.push(["corre",i]) } } if(J.parado&&(k.b||k.a&&!J.a)) { p.tn++; w.ev.push(["puxa",i]) } }
  p.vy-=TA.grav*(V==="lua"&&p.y>-.5?.42:1)*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt;
  w.P.forEach((q,j)=>{ if(j===i||!q.vivo||J.fantasma||Math.abs(q.y-p.y)>1.1) return; const dx=p.x-q.x, dz=p.z-q.z, d=hip(dx,dz), m=(J.raio||TA.raio)*2*gig; if(d<m){ const s=(m-d)*.5, a=d>.001?1/d:0; p.x+=(a?dx*a:.7)*s; p.z+=(a?dz*a:.7)*s } });
  for(const o of J.obs?J.obs(w):[]){ const dx=p.x-o[0], dz=p.z-o[1], d=hip(dx,dz), m=o[2]+(J.raio||TA.raio)*(gig>1?1.25:1); if(d<m){ p.x=o[0]+dx/(d||1)*m; p.z=o[1]+dz/(d||1)*m } }
  if(J.cerca){ const [L,M]=J.cerca(w), x=p.x, z=p.z; p.x=limita(p.x,-L,L); p.z=limita(p.z,-M,M); if(p.v&&(x!==p.x||z!==p.z)){ p.v*=Math.max(0,1-4*dt); if(x!==p.x) p.vx*=-.3; else p.vz*=-.3 } }
  const h=J.chao?J.chao(w,p.x,p.z,p.y):0; if(p.y<=h&&p.y>h-.6&&p.vy<=0){ p.y=h; p.vy=0; p.chao=true } else p.chao=false;
  if(p.hv!==p.hc){ p.hv=p.hc; if(p.imune<=0){ p.vx=p.hx; p.vz=p.hz; p.vy=J.leve?2.5:3.6; p.chao=false; p.corre=0; p.tonto=J.tonto||.42; p.imune=J.imu||(J.leve?1.1:.25); if(p.v) p.v*=.25; w.ev.push(["baque",i]); if(J.vidas&&--p.vd<=0) cai(w,i) } }
  J.perigo&&w.t>=0&&J.perigo(w,i,dt);
  if(p.y<-7){ if(J.volta){ const [x,z]=J.volta(w,i); Object.assign(p,novoP(x,z,p.a),{y:3,chao:false,dn:p.dn,tn:p.tn,hc:p.hc,hv:p.hc,imune:1}) } else p.vivo=false; w.ev.push(["caiu",i]) } }
const cai = (w,i) => { w.P[i].vivo=false; w.ev.push(["caiu",i]) };

/* ---------- trombadas: quem decide é o dono da sala ---------- */
function bate(w, v, x, z, f) { const q=w.P[v]; if(vs(w)==="bruta") f=Math.min(13.5,f*1.6); q.hc++; const d=hip(x,z)||1; q.hx=x/d*f; q.hz=z/d*f; w.ev.push(["bateu",v]) }
function trombadas(w) { const J=MINI[w.g]; if(J.joga&&!J.modoB||J.parado||J.semTromba) return; w.P.forEach((p,i)=>{ if(!p.vivo) return; if((w.vd[i]||0)!==p.dn){ w.vd[i]=p.dn; w.ja[i]=[]; w.ult[i]=w.t } if(!(w.t-(w.ult[i]??-9)<(J.arranco||.17)+.07)) return; // conta pelo número da investida: funciona mesmo se o pacote do meio se perder
  w.P.forEach((q,j)=>{ if(j===i||!q.vivo||(w.ja[i]||[]).includes(j)||Math.abs(q.y-p.y)>1) return; const dx=q.x-p.x, dz=q.z-p.z, d=hip(dx,dz); if(d<(J.alcance||1.18)*(vs(w)==="gigante"?1.4:1)&&dx*Math.sin(p.a)+dz*Math.cos(p.a)>-.15){ (w.ja[i]=w.ja[i]||[]).push(j); bate(w,j,Math.sin(p.a)*1.3+dx,Math.cos(p.a)*1.3+dz,J.forca||11); J.trombou&&J.trombou(w,i,j) } }) }) }

/* ---------- os minigames ---------- */
// tam(n): meia largura e meia profundidade que a câmera mostra | começa(w,sorte): dados do dono em w.h
// chao(w,x,z) | perigo(w,i,dt): roda no aparelho do boneco | regra(w,dt): roda no dono | robo(w,i): direção | acabou(w) | pts(w)
const sobrou = w => { const m=w.m.map((x,i)=>w.P[i].vivo?1e9:x); return m.map(x=>m.filter(y=>y<x-.12).length) }; // caiu junto, empata
const foge = (p,w,R) => { const d=hip(p.x,p.z); return d>R-1.3?rumo(p,0,0):null };
const vaga2 = (w,i,f) => { const b=w.bot[i]=w.bot[i]||{}; if(!(b.ate>w.t)){ b.ate=w.t+entre(.5,1.4); [b.x,b.z]=f() } return rumo(w.P[i],b.x,b.z,hip(b.x-w.P[i].x,b.z-w.P[i].z)<.4?0:1) };
const grade = (w,x,z,q,L) => { const a=Math.floor(x/q+L/2), b=Math.floor(z/q+L/2); return a<0||b<0||a>=L||b>=L?-1:b*L+a };
const celula = (j,q,L) => [(j%L-L/2+.5)*q,((j/L|0)-L/2+.5)*q];

const MINI = {
empurra:{ nome:"Sai da Laje", b:"Trombar", a:"Pular", tam:n=>[4+n*.2,4+n*.2], dur:80, un:"", forca:7.5,
  R:w=>{ const r=4+w.n*.2, t=Math.max(0,w.t-6), e=Math.floor(t/9), k=Math.min(1,(t%9)); return Math.max(0,r*(1-.13*(e?e-1+k:0))) }, vaiCair:w=>w.t>6&&(w.t-6)%9>7,
  comeca(w){ nasceEm(w,roda(w.n,2.6+w.n*.17)) }, chao(w,x,z){ return hip(x,z)<=this.R(w)+.1?0:VAZIO },
  robo(w,i){ const p=w.P[i], R=this.R(w), [j,d]=perto(w,i), q=w.P[j], s=foge(p,w,R); if(s) return {...s,b:hip(p.x,p.z)>R&&Math.random()<.2}; if(!q) return rumo(p,0,0,.5); const alvo=d<1.7&&p.cd<=0&&Math.random()<.045; return {...rumo(p,q.x,q.z,d<1.2?.4:.9),b:alvo,a:q.corre>0&&d<2&&Math.random()<.12} },
  acabou:w=>vivos(w).length<=1, pts:sobrou },

panela:{ nome:"Panela de Pressão", b:"Arrancar", a:"Pular", tam:n=>[4+n*.22,4.6+n*.24], dur:200, un:"", cerca:w=>w.L, forca:5, tonto:.2,
  obs:w=>w.o||(w.o=(()=>{ const r=sorte(w.sem), l=[]; for(let i=0;i<3+(w.n>5);i++){ const a=i/(3+(w.n>5))*6.283+r(); l.push([Math.cos(a)*w.L[0]*.52,Math.sin(a)*w.L[1]*.52,.6]) } return l })()),
  comeca(w){ nasceEm(w,roda(w.n,2.4+w.n*.17)); w.h={q:[],p:0}; w.te=0 },
  vel:(w,i)=>w.h.q.includes(i)?1.16:1,
  arma(w){ const l=vivos(w).sort(()=>Math.random()-.5); w.h.q=l.slice(0,l.length>6?2:1); w.dur1=entre(6.5,11); w.te=w.t+w.dur1; w.pega=w.t },
  regra(w){ if(w.t<.3) return; if(!w.te) return this.arma(w); if(w.te>0){ w.h.q=w.h.q.map(i=>{ if(!w.P[i].vivo) return perto(w,i)[0]; if(w.t-w.pega<.55) return i; const [j,d]=perto(w,i,j=>!w.h.q.includes(j)); if(j>=0&&d<1.12&&Math.abs(w.P[j].y-w.P[i].y)<.9){ w.pega=w.t; w.ev.push(["passa",j]); return j } return i }); w.h.p=limita(1-(w.te-w.t)/w.dur1,0,1); if(w.t>=w.te){ w.h.x=[...(w.h.x||[]),...w.h.q]; w.h.q.forEach(i=>w.ev.push(["estoura",i])); w.h.q=[]; w.te=-(w.t+1.9) } } else if(w.t>-w.te&&vivos(w).length>1) this.arma(w) },
  perigo(w,i){ if((w.h.x||[]).includes(i)) cai(w,i) },
  robo(w,i){ const p=w.P[i], L=w.L; if(w.h.q.includes(i)){ const [j,d]=perto(w,i,j=>!w.h.q.includes(j)); return j<0?{x:0,z:0}:{...rumo(p,w.P[j].x+w.P[j].vx*.2,w.P[j].z+w.P[j].vz*.2),b:d>1.5&&d<3&&Math.random()<.05} } let x=0,z=0; for(const q of w.h.q){ const o=w.P[q], d=hip(p.x-o.x,p.z-o.z)||1; if(d<4.5){ x+=(p.x-o.x)/d/d*4; z+=(p.z-o.z)/d/d*4 } } if(!x&&!z) return vaga2(w,i,()=>[entre(-L[0],L[0])*.8,entre(-L[1],L[1])*.8]); x-=Math.sign(p.x)*Math.max(0,Math.abs(p.x)-L[0]+1.4)*1.5; z-=Math.sign(p.z)*Math.max(0,Math.abs(p.z)-L[1]+1.4)*1.5; const f=hip(x,z)||1; return {x:x/f*.93,z:z/f*.93,a:Math.random()<.006} },
  acabou:w=>vivos(w).length<=1, pts:sobrou },

piso:{ nome:"Piso Solto", b:"Trombar", a:"Pular", Q:1.16, B:-3, vel:()=>.86, lado:n=>n<4?7:n<8?8:9, tam(n){ const l=this.lado(n)*this.Q/2; return [l,l] }, dur:90, un:"", forca:8,
  // h.q: andar de cima e depois o de baixo; 0 inteiro, 1 rachado, 2 caindo, 3 buraco
  comeca(w){ const L=this.lado(w.n); nasceEm(w,roda(w.n,L*this.Q*.36)); w.h={q:"0".repeat(L*L*2)}; w.tr={}; w.sob={} },
  chao(w,x,z,y=0){ const L=this.lado(w.n), Q=this.Q; for(const [h,o] of [[0,0],[this.B,L*L]]) if(y>h-.6) for(const [a,b] of [[0,0],[.2,0],[-.2,0],[0,.2],[0,-.2]]){ const j=grade(w,x+a,z+b,Q,L); if(j>=0&&w.h.q[o+j]!=="3") return h } return VAZIO },
  regra(w){ if(w.t<.8) return; const L=this.lado(w.n), q=[...w.h.q], cai=j=>{ if(q[j]<"2"){ q[j]="2"; w.tr[j]=w.t } }; w.P.forEach((p,i)=>{ const o=p.y>-.3&&p.y<.12?0:Math.abs(p.y-this.B)<.2?L*L:-1; if(!p.vivo||o<0) return; let j=grade(w,p.x,p.z,this.Q,L); if(j<0) return; j+=o; const s=w.sob[i]; if(!s||s[0]!==j){ w.sob[i]=[j,w.t]; if(q[j]==="0") q[j]="1"; else cai(j) } else if(w.t-s[1]>1) cai(j) });
    if(w.t>30&&Math.random()<.02+w.t*.0008) cai(Math.floor(Math.random()*q.length)); for(const j in w.tr) if(q[j]==="2"&&w.t-w.tr[j]>.5) q[j]="3"; w.h.q=q.join("") },
  robo(w,i){ const L=this.lado(w.n), p=w.P[i], b=w.bot[i]=w.bot[i]||{}, eu=grade(w,p.x,p.z,this.Q,L), o=p.y<-1.5?L*L:0, q=j=>w.h.q[o+j]; if(!(b.ate>w.t)||b.j===eu||q(b.j)>"1"){ let m=-1e9; b.ate=w.t+.45; for(let j=0;j<L*L;j++){ if(q(j)>"1"||j===eu) continue; const [x,z]=celula(j,this.Q,L), d=hip(x-p.x,z-p.z); if(d>4) continue; let viz=0; for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){ const e=grade(w,x+a*this.Q,z+c*this.Q,this.Q,L); if(e>=0) viz+=q(e)==="0"?1:q(e)==="1"?.4:0 } const s=viz+(q(j)==="0"?1.2:0)-d*1.5+Math.random()*1.2; if(s>m){ m=s; b.j=j } } } if(b.j===undefined) return {x:0,z:0}; const [x,z]=celula(b.j,this.Q,L), r=rumo(p,x,z), g=this.chao(w,p.x+r.x*.55,p.z+r.z*.55,p.y); return {...r,a:g<p.y-1&&Math.random()<.7} },
  acabou:w=>vivos(w).length<=1, pts:sobrou },

coxinha:{ nome:"Caça-Coxinha", b:"Trombar", a:"Pular", tam:n=>[4+n*.2,4.6+n*.24], dur:55, un:"coxinhas", un1:"coxinha", cerca:w=>w.L, forca:9,
  obs:w=>MINI.panela.obs(w), comeca(w){ nasceEm(w,roda(w.n,2.4+w.n*.17)); w.h={c:[],s:Array(w.n).fill(0)}; w.id=1; w.prox=.2 },
  solta(w,x,z,o=0){ w.h.c.push([w.id++%999,+limita(x,-w.L[0],w.L[0]).toFixed(1),+limita(z,-w.L[1],w.L[1]).toFixed(1),o]) },
  regra(w){ const h=w.h, o=this.obs(w); if(w.t>w.prox&&h.c.length<6+w.n*2){ w.prox=w.t+1.5/(w.n+1.5); let x,z,k=0; do{ x=entre(-w.L[0],w.L[0])*.93; z=entre(-w.L[1],w.L[1])*.93 }while(o.some(b=>hip(b[0]-x,b[1]-z)<b[2]+.4)&&k++<9); this.solta(w,x,z,Math.random()<.09?1:0) }
    h.c=h.c.filter(c=>{ const i=w.P.findIndex(p=>p.vivo&&p.tonto<=0&&p.y<1.1&&hip(p.x-c[1],p.z-c[2])<.85); if(i<0) return true; h.s[i]+=c[3]?3:1; w.ev.push([c[3]?"ouro":"pega",i]); return false }) },
  trombou(w,i,j){ const n=Math.min(3,w.h.s[j]); w.h.s[j]-=n; for(let k=0;k<n;k++){ const a=entre(0,6.283), d=entre(1.3,2.2); this.solta(w,w.P[j].x+Math.cos(a)*d,w.P[j].z+Math.sin(a)*d) } },
  robo(w,i){ const p=w.P[i]; let m=null,s=1e9; for(const c of w.h.c){ const d=hip(c[1]-p.x,c[2]-p.z)/(c[3]?2.4:1)+Math.random()*.3; if(d<s){s=d;m=c} } const [j,d]=perto(w,i); if(j>=0&&d<1.8&&w.h.s[j]>2&&p.cd<=0&&Math.random()<.03) return {...rumo(p,w.P[j].x,w.P[j].z),b:true}; return m?rumo(p,m[1],m[2],.88):{x:0,z:0} },
  acabou:()=>false, pts:w=>w.h.s.slice() },

pinta:{ nome:"Demão de Tinta", b:"Trombar", a:"Pular", Q:.82, lado:n=>n<5?11:n<8?13:14, tam(n){ const l=this.lado(n)*this.Q/2; return [l,l] }, dur:45, un:"azulejos", un1:"azulejo", forca:9, cerca(w){ const l=this.lado(w.n)*this.Q/2-.2; return [l,l] },
  comeca(w){ const L=this.lado(w.n); nasceEm(w,roda(w.n,L*this.Q*.38)); w.h={q:".".repeat(L*L),c:[],b:Array(w.n).fill(0)}; w.prox=6 },
  regra(w){ const L=this.lado(w.n), q=[...w.h.q], h=w.h; w.P.forEach((p,i)=>{ if(p.y>.35||p.tonto>0) return; const g=h.b[i]>w.t; for(const [a,b] of g?[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]:[[0,0]]){ const j=grade(w,p.x+a*this.Q,p.z+b*this.Q,this.Q,L); if(j>=0) q[j]=String(i) } }); h.q=q.join(""); if(w.t>w.prox){ w.prox=w.t+(w.n>5?5:8); const l=L*this.Q*.42; h.c.push([Math.round(w.t*10),+entre(-l,l).toFixed(1),+entre(-l,l).toFixed(1),0]) } h.c=h.c.filter(c=>{ const i=w.P.findIndex(p=>hip(p.x-c[1],p.z-c[2])<.9); if(i<0) return true; h.b[i]=+(w.t+5).toFixed(1); w.ev.push(["ouro",i]); return false }) },
  robo(w,i){ const L=this.lado(w.n), p=w.P[i], h=w.h, eu=String(i); if(h.c.length&&hip(h.c[0][1]-p.x,h.c[0][2]-p.z)<4) return rumo(p,h.c[0][1],h.c[0][2]); const b=w.bot[i]=w.bot[i]||{}; if(!(b.ate>w.t)||h.q[b.j]===eu){ b.ate=w.t+1.2; let m=-1e9; for(let k=0;k<26;k++){ const j=Math.floor(Math.random()*L*L); if(h.q[j]===eu) continue; const [x,z]=celula(j,this.Q,L), s=-hip(x-p.x,z-p.z)+(h.q[j]==="."?0:.6); if(s>m){m=s;b.j=j} } } if(b.j===undefined) return {x:0,z:0}; const [x,z]=celula(b.j,this.Q,L); return rumo(p,x,z,.9) },
  acabou:()=>false, pts:w=>w.P.map((_,i)=>[...w.h.q].filter(c=>c===String(i)).length) },

mangueira:{ nome:"Mangueira Doida", b:"Trombar", a:"Pular", tam:n=>[3.9+n*.13,3.9+n*.13], dur:100, un:"", forca:7, R:w=>3.9+w.n*.13,
  ang:(t,k)=>k?-(Math.max(0,t-22)*1.15+Math.max(0,t-22)**2*.008):Math.max(0,t)*1.35+Math.max(0,t)**2*.0135, barras:t=>t>22?[0,1]:[0],
  comeca(w){ nasceEm(w,roda(w.n,2.5+w.n*.1)) }, obs:()=>[[0,0,.55]], chao(w,x,z){ return hip(x,z)<=this.R(w)+.1?0:VAZIO },
  perigo(w,i){ const p=w.P[i]; if(p.imune>0||p.y>.5||p.y<-.3) return; const a=Math.atan2(p.x,p.z), r=hip(p.x,p.z); for(const k of this.barras(w.t)){ if(k&&w.t<23.5) continue; if(w.t<1.4) break; let d=(a-this.ang(w.t,k))%Math.PI; if(d>Math.PI/2) d-=Math.PI; if(d<-Math.PI/2) d+=Math.PI; if(Math.abs(d)*r<.36&&r>.5){ const s=k?-1:1; p.vx=Math.cos(a)*s*8+p.x/r*7; p.vz=-Math.sin(a)*s*8+p.z/r*7; p.vy=7; p.chao=false; p.tonto=1.4; p.imune=.6; w.ev.push(["baque",i]) } } },
  robo(w,i){ const p=w.P[i], r=hip(p.x,p.z), a=Math.atan2(p.x,p.z); let pula=false; for(const k of this.barras(w.t)){ const s=k?-1:1, v=k?1.15+Math.max(0,w.t-22)*.016:1.35+w.t*.027; let d=((a-this.ang(w.t,k))*s)%Math.PI; if(d<0) d+=Math.PI; const falta=d/v; if(falta<.32&&falta>.17) pula=Math.random()<.3-w.t*.003 } const s=foge(p,w,this.R(w)+.2); if(s) return {...s,a:pula}; const alvo=2.3+(i%3)*.4; return {...(Math.abs(r-alvo)>.5?rumo(p,p.x/r*alvo,p.z/r*alvo,.6):{x:0,z:0}),a:pula} },
  acabou:w=>vivos(w).length<=1, pts:sobrou },

vala:{ nome:"Verdade ou Vala", b:"Trombar", a:"Pular", tam:n=>[4.2+n*.12,3.6+n*.2], dur:500, un:"acertos", un1:"acerto", forca:9, V:7.5, T:10.2, total:8,
  comeca(w){ nasceEm(w,roda(w.n,1.8+w.n*.14)); w.h={s:Array(w.n).fill(0),r:-1} }, rod(w){ return limita(Math.floor(w.t/this.T),0,this.total-1) }, fase(w){ return w.t<0?0:(w.t%this.T) },
  aberta(w){ if(w.t<0||w.t>=this.T*this.total) return 0; const f=this.fase(w); return f>this.V&&f<this.V+1.7?(w.cfg.q[this.rod(w)][1]?1:-1):0 }, // lado que abriu: 1 direita (mentira), -1 esquerda (verdade)
  chao(w,x,z){ const [L,M]=w.L; if(Math.abs(x)>L||Math.abs(z)>M) return VAZIO; const a=this.aberta(w); return a&&Math.sign(x)===a?VAZIO:0 }, cerca:w=>w.L,
  volta:(w,i)=>roda(w.n,1.8+w.n*.14)[i],
  regra(w){ const r=this.rod(w); if(this.fase(w)>this.V&&w.h.r<r){ w.h.r=r; const c=w.cfg.q[r][1]?-1:1; w.P.forEach((p,i)=>{ if(Math.sign(p.x)===c&&p.y>-2){ w.h.s[i]++; w.ev.push(["ouro",i]) } }) } },
  robo(w,i){ const p=w.P[i], r=this.rod(w), b=w.bot[i]=w.bot[i]||{}; if(b.r!==r){ b.r=r; b.c=(Math.random()<.66)===w.cfg.q[r][1]?-1:1; b.em=entre(1,5); b.x=entre(1,w.L[0]-.6); b.z=entre(-1,1)*(w.L[1]-.7) } const f=this.fase(w); if(f<b.em) return vaga2(w,i,()=>[entre(-1,1)*w.L[0]*.7,entre(-1,1)*w.L[1]*.7]); const x=b.c*b.x; return {...rumo(p,x,b.z,hip(x-p.x,b.z-p.z)<.4?0:.95),b:f>this.V-1.6&&Math.random()<.008} },
  acabou(w){ return w.t>this.T*this.total-1.2 }, pts:w=>w.h.s.slice() },

batatinha:{ nome:"Batatinha Frita", gelo:.5, b:"Arrancar", a:"", semPulo:true, tam:n=>[3.4+n*.16,7.2], dur:75, un:"", forca:9, cd:2.6, vel:()=>.42, Z0:6.3, Z1:-5.6,
  ciclos(w){ return w.cy||(w.cy=(()=>{ const r=sorte(w.sem), l=[]; let t=.4; while(t<90){ const v=1.5+r()*2.6, p=1.5+r()*1.2; l.push([t,t+v,t+v+p]); t+=v+p } return l })()) }, // [verde, vermelho, fim]
  luz(w){ const c=this.ciclos(w).find(c=>w.t<c[2])||[0,0,1e9]; return w.t<c[0]?0:w.t<c[1]?1:-(w.t-c[1]) }, // 1 pode andar; negativo: há quanto tempo está parado
  comeca(w){ const l=w.L[0]; nasceEm(w,Array.from({length:w.n},(_,i)=>[(i-(w.n-1)/2)*Math.min(1.1,2*l/w.n),this.Z0])); w.P.forEach(p=>p.a=Math.PI); w.h={f:[]} }, cerca:w=>[w.L[0],7],
  perigo(w,i){ const p=w.P[i]; if(p.z<this.Z1) return; const l=this.luz(w); if(l<-.38&&hip(p.vx,p.vz)>.75&&p.z<this.Z0-.3&&p.imune<=0){ p.imune=1.2; p.z=this.Z0; p.y=2.2; p.vx=p.vz=0; p.corre=0; p.tonto=.7; p.chao=false; w.ev.push(["pego",i]) } },
  regra(w){ w.P.forEach((p,i)=>{ if(p.z<this.Z1&&!w.h.f.includes(i)){ w.h.f.push(i); w.ev.push(["ouro",i]) } }) },
  robo(w,i){ const p=w.P[i], l=this.luz(w), b=w.bot[i]=w.bot[i]||{re:entre(.16,.42),f:entre(.72,.98)}; if(p.z<this.Z1-.4) return {x:0,z:0}; if(l===1){ b.re=entre(.12,.46); const c=this.ciclos(w).find(c=>w.t<c[2]); return {x:Math.sin(w.t+i)*.15,z:-b.f,b:c[1]-w.t>1.2&&Math.random()<.01} } return -l<b.re&&l<0?{x:0,z:-b.f}:{x:0,z:0} },
  acabou:w=>w.h.f.length>=w.n, pts(w){ return w.P.map((p,i)=>{ const f=w.h.f.indexOf(i); return f>=0?w.n-f:0 }) } },

coco:{ nome:"Chuva de Coco", b:"Arrancar", a:"Pular", tam:n=>[3.9+n*.17,4.3+n*.2], dur:80, un:"", forca:6, cerca:w=>w.L,
  cocos(w){ return w.cc||(w.cc=(()=>{ const r=sorte(w.sem), l=[], k=(w.L[0]*w.L[1])/20; let t=1.2; while(t<95){ l.push([t,(r()*2-1)*w.L[0],(r()*2-1)*w.L[1],l.length]); t+=(1/(1.8+t*.2))/k*(.6+r()*.8) } return l })()) }, // [quando bate no chão, x, z, id]
  comeca(w){ nasceEm(w,roda(w.n,2.4+w.n*.15)) },
  perigo(w,i,dt){ const p=w.P[i]; if(p.imune>0) return; for(const c of this.cocos(w)){ if(c[0]>w.t) break; if(c[0]>w.t-dt*1.01&&hip(p.x-c[1],p.z-c[2])<1.02){ p.vd--; p.tonto=.55; p.imune=1.5; p.vy=4; p.chao=false; w.ev.push(["baque",i]); if(p.vd<=0) cai(w,i); break } } },
  robo(w,i){ const p=w.P[i]; let x=0,z=0; const f=(i%4)*.06; for(const c of this.cocos(w)){ if(c[0]<w.t) continue; if(c[0]>w.t+.85-f*2) break; if((c[3]*7+i*3)%6===0) continue; const d=hip(p.x-c[1],p.z-c[2]); if(d<1.45){ x+=(p.x-c[1])/(d+.05); z+=(p.z-c[2])/(d+.05) } } if(x||z){ x-=Math.sign(p.x)*(Math.abs(p.x)>w.L[0]-.7?1.2:0); z-=Math.sign(p.z)*(Math.abs(p.z)>w.L[1]-.7?1.2:0); const g=hip(x,z)||1; return {x:x/g,z:z/g} } return vaga2(w,i,()=>[entre(-1,1)*w.L[0]*.7,entre(-1,1)*w.L[1]*.7]) },
  acabou:w=>vivos(w).length<=1, pts:sobrou },

golzinho:{ nome:"Golzinho", b:"Chutar", a:"Pular", tam:n=>[3.7+n*.16,5.4+n*.16], dur:90, un:"gols", un1:"gol", times:true, cerca:w=>w.L, G:1.35, meta:5, tonto:.25, forca:7,
  lugar(w,i){ const t=i%2, k=i>>1, m=Math.ceil(w.n/2); return [(k-(m-1)/2)*1.5,(t?-1:1)*(2.2+(k%2)*1.3)] },
  comeca(w){ nasceEm(w,w.P0=Array.from({length:w.n},(_,i)=>this.lugar(w,i))); w.P.forEach((p,i)=>p.a=i%2?0:Math.PI); w.h={b:[0,0,0,0],s:[0,0],r:0,g:0}; w.rs=0 },
  regra(w,dt){ const h=w.h, b=w.bo=w.bo||{x:0,z:0,vx:0,vz:0}, [L,M]=w.L, R=this.Rb||.34, rp=this.raio||TA.raio; if(h.g){ if(w.t>h.g){ h.g=0; h.r++; Object.assign(b,{x:0,z:0,vx:0,vz:0}) } } else { w.P.forEach((p,i)=>{ if(p.y>.8) return; const dx=b.x-p.x, dz=b.z-p.z, d=hip(dx,dz)||.01, m=R+rp+(p.corre>0?.25:0); if(d<m){ const nx=dx/d, nz=dz/d; b.x=p.x+nx*m; b.z=p.z+nz*m; const f=p.corre>0?this.chute||11.5:Math.max(2.2,hip(p.vx,p.vz)*1.12); const ax=p.corre>0?nx*.45+Math.sin(p.a)*.75:nx, az=p.corre>0?nz*.45+Math.cos(p.a)*.75:nz; b.vx=ax*f; b.vz=az*f; if(p.corre>0&&w.chu!==i+"|"+p.dn){ w.chu=i+"|"+p.dn; w.ev.push(["chuta",i]) } } });
      b.x+=b.vx*dt; b.z+=b.vz*dt; const a=Math.exp(-.75*dt); b.vx*=a; b.vz*=a; if(Math.abs(b.x)>L-R+.3){ b.x=Math.sign(b.x)*(L-R+.3); b.vx*=-.8 }
      if(Math.abs(b.z)>M-R+.3){ if(Math.abs(b.x)<this.G){ if(Math.abs(b.z)>M+.45){ const t=b.z<0?0:1; h.s[t]++; h.u=t; h.g=+(w.t+2.2).toFixed(2); w.ev.push(["gol",t]) } } else { b.z=Math.sign(b.z)*(M-R+.3); b.vz*=-.8 } } }
    h.b=[b.x,b.z,b.vx,b.vz].map(v=>+v.toFixed(2)) },
  perigo(w,i){ if(w.rsp===undefined) w.rsp={}; if((w.rsp[i]||0)!==w.h.r){ w.rsp[i]=w.h.r; const [x,z]=this.lugar(w,i), p=w.P[i]; Object.assign(p,{x,z,y:1.5,v:0,vx:0,vz:0,vy:0,corre:0,tonto:0,a:i%2?0:Math.PI}) } },
  robo(w,i){ const p=w.P[i], [bx,bz,vx,vz]=w.h.b, t=i%2, alvo=(t?1:-1)*(w.L[1]+.6), time=w.P.map((_,j)=>j).filter(j=>j%2===t), meu=time.slice().sort((a,b)=>hip(w.P[a].x-bx,w.P[a].z-bz)-hip(w.P[b].x-bx,w.P[b].z-bz)).indexOf(i); if(meu===0||time.length<2){ const g=rumo({x:bx,z:bz},0,alvo), tx=bx+vx*.15-g.x*.7, tz=bz+vz*.15-g.z*.7, atras=(bz-p.z)*Math.sign(alvo)>.15, d=hip(bx-p.x,bz-p.z); if(d<1.25&&atras) return {...rumo(p,bx,bz),b:p.cd<=0&&Math.random()<.12}; if(!atras&&d<1.5) return rumo(p,bx+(p.x>bx?1.3:-1.3),bz-Math.sign(alvo)*1.4); return rumo(p,tx,tz,.93) } const def=meu===time.length-1&&time.length>1; return def?rumo(p,limita(bx,-1.1,1.1),-alvo*.8,.8):rumo(p,-bx*.6+(meu%2?1:-1),bz+Math.sign(alvo)*-1.6,.8) },
  acabou(w){ return Math.max(...w.h.s)>=this.meta&&!w.h.g }, pts:w=>w.P.map((_,i)=>w.h.s[i%2]) },

tomate:{ nome:"Guerra de Tomate", b:"Jogar", a:"Pular", joga:.42, leve:true, tonto:.3, tam:n=>[4.1+n*.2,4.8+n*.24], dur:60, un:"tomatadas", un1:"tomatada", cerca:w=>w.L,
  obs:w=>w.o||(w.o=(()=>{ const r=sorte(w.sem), l=[[0,0,.65]], k=4+(w.n>5?2:0); for(let i=0;i<k;i++){ const a=(i+.5)/k*6.283+r()*.4; l.push([Math.cos(a)*w.L[0]*.6,Math.sin(a)*w.L[1]*.6,.55]) } return l })()),
  comeca(w){ nasceEm(w,roda(w.n,3+w.n*.17)); w.h={j:[],s:Array(w.n).fill(0)}; w.tv=Array(w.n).fill(0); w.id=1 }, V:9.5,
  onde(w,j){ const t=w.t-j[4]; return [j[1]+Math.sin(j[3])*this.V*t,j[2]+Math.cos(j[3])*this.V*t,.75+Math.sin(Math.min(1,t/1.1)*Math.PI)*.35] },
  regra(w){ const h=w.h; w.P.forEach((p,i)=>{ if(w.tv[i]===p.tn) return; w.tv[i]=p.tn; if(w.t<0) return; let a=p.a, m=.42; w.P.forEach((q,j)=>{ if(j===i) return; const dx=q.x-p.x, dz=q.z-p.z, d=hip(dx,dz), e=Math.atan2(dx+q.vx*d/this.V*.7,dz+q.vz*d/this.V*.7); let g=e-p.a; g=Math.abs(Math.atan2(Math.sin(g),Math.cos(g))); if(d<7&&g<m){ m=g; a=e } }); h.j.push([w.id++%999,+(p.x+Math.sin(a)*.5).toFixed(2),+(p.z+Math.cos(a)*.5).toFixed(2),+a.toFixed(2),+w.t.toFixed(2),i]) }); // mira ajuda um pouco
    h.j=h.j.filter(j=>{ const [x,z]=this.onde(w,j); if(w.t-j[4]>1.15||Math.abs(x)>w.L[0]+1||Math.abs(z)>w.L[1]+1||this.obs(w).some(o=>hip(o[0]-x,o[1]-z)<o[2]+.1)) { w.ev.push(["splat",-1,x,z]); return false } const v=w.P.findIndex((p,k)=>k!==j[5]&&p.y<.95&&hip(p.x-x,p.z-z)<.62); if(v<0) return true; if(!((w.im=w.im||{})[v]>w.t)){ w.im[v]=w.t+1.1; h.s[j[5]]++; bate(w,v,Math.sin(j[3]),Math.cos(j[3]),5); w.ev.push(["splat",v,x,z]) } return false }) },
  robo(w,i){ const p=w.P[i], [j,d]=perto(w,i,j=>!((w.im||{})[j]>w.t+.2)), q=w.P[j]; let desvia=false; for(const t of w.h.j){ if(t[5]===i) continue; const [x,z]=this.onde(w,t); if(hip(x-p.x,z-p.z)<1.6&&Math.random()<.05) desvia=true } if(!q) return vaga2(w,i,()=>[entre(-1,1)*w.L[0],entre(-1,1)*w.L[1]]); const g=vaga2(w,i,()=>[limita(q.x+entre(-3,3),-w.L[0],w.L[0]),limita(q.z+entre(-3,3),-w.L[1],w.L[1])]); if(p.cd<=0&&d<5.5&&Math.random()<.07) return {...rumo(p,q.x,q.z),b:true,a:desvia,vira:Math.atan2(q.x-p.x,q.z-p.z)+entre(-.35,.35)}; return {...g,a:desvia} },
  acabou:()=>false, pts:w=>w.h.s.slice() },

cabo:{ nome:"Cabo de Guerra", b:"PUXA", a:"", parado:true, tam:n=>[1.8+Math.ceil(n/2)*1.05,2.2], dur:40, un:"", times:true, M:2.6,
  comeca(w){ nasceEm(w,Array.from({length:w.n},(_,i)=>[(i%2?1:-1)*(1.35+(i>>1)*1.02),0])); w.P.forEach((p,i)=>p.a=i%2?-Math.PI/2:Math.PI/2); w.h={x:0,v:0}; w.c0=[0,0]; w.jl=0 },
  perigo(w,i){ const p=w.P[i]; p.x=(i%2?1:-1)*(1.35+(i>>1)*1.02)+w.h.x; p.z=0; p.vx=p.vz=0 },
  regra(w,dt){ const h=w.h; w.jl-=dt; if(w.jl<=0){ w.jl=.25; const c=[0,1].map(t=>{ const l=w.P.filter((_,i)=>i%2===t); return l.reduce((a,p)=>a+p.tn,0)/l.length }), g=c.map((v,t)=>Math.min(3.2,v-w.c0[t])); w.c0=c; h.v+=((g[1]-g[0])*.95-h.v)*.5 } h.x=+limita(h.x+h.v*dt,-this.M-.2,this.M+.2).toFixed(3) },
  robo(w,i){ const b=w.bot[i]=w.bot[i]||{f:entre(4.2,6.4),p:0}; if(w.t>b.p){ b.p=w.t+1/b.f*entre(.7,1.3); return {x:0,z:0,b:true} } return {x:0,z:0} },
  acabou(w){ return Math.abs(w.h.x)>=this.M }, pts:w=>w.P.map((_,i)=>Math.abs(w.h.x)<.15?0:(i%2?w.h.x>0:w.h.x<0)?1:0) },
};

/* ---------- partida ---------- */
function novaArena(g, n, cfg) { const J=MINI[g], w={g,n,cfg,sem:cfg.sem,t:-(J.contagem||TA.contagem),P:[],h:{},m:Array(n).fill(0),ev:[],bot:{},vd:[],ja:[],ult:[],fim:0}; w.L=J.tam(n); J.comeca(w); return w }
// k(i): controle de cada boneco que este aparelho comanda; dono: também roda as regras
function passoArena(w, meus, k, dt, dono) { const J=MINI[w.g]; w.t+=dt; if(w.fim) return; for(const i of meus) mexe(w,i,k(i),dt); if(J.sempre) J.sempre(w,dt); if(!dono) return; if(w.t>=0){ trombadas(w); J.regra&&J.regra(w,dt) }
  w.P.forEach((p,i)=>{ if(!p.vivo&&!w.m[i]) w.m[i]=Math.max(.01,w.t) }); if(w.t>=0&&(J.acabou(w)||w.t>J.dur)){ w.fim=w.t; w.pts=J.pts(w); w.ev.push(["fim",-1]) } }
function roboArena(w, i) { if(w.t<0) return null; const p=w.P[i]; if(!p.vivo) return null; const J=MINI[w.g], k=J.robo(w,i); if(k&&k.vira!==undefined) p.a=k.vira; return k }

/* ---------- pacotes de rede ---------- */
const c2 = v => Math.round(v*100)/100;
const empacota = p => [c2(p.x),c2(p.y),c2(p.z),c2(p.a),c2(p.vx),c2(p.vz),(p.vivo?1:0)|(p.corre>0?2:0)|(p.chao?4:0)|(p.tonto>0?8:0),p.dn,p.tn,p.vd];
function aplicaPacote(p, a, dt=0) { if(!Array.isArray(a)||a.length<10||a.some(v=>typeof v!=="number"||!Number.isFinite(v)||Math.abs(v)>1e5)) return false; p.ax=limita(a[0]+limita(a[4],-20,20)*dt,-120,120); p.ay=limita(a[1],-30,20); p.az=limita(a[2]+limita(a[5],-20,20)*dt,-120,120); p.aa=a[3]; p.vx=limita(a[4],-24,24); p.vz=limita(a[5],-24,24); p.vivo=!!(a[6]&1); p.corre=a[6]&2?.08:0; p.chao=!!(a[6]&4); p.tonto=a[6]&8?.1:0; p.dn=a[7]; p.tn=a[8]; p.vd=a[9]; p.novo=true; return true }
// boneco de outro aparelho: persegue a última posição recebida, seguindo a velocidade
function persegue(p, dt) { if(p.ax===undefined) return; p.ax+=p.vx*dt*.8; p.az+=p.vz*dt*.8; const s=hip(p.ax-p.x,p.az-p.z)>4?1:Math.min(1,14*dt); p.x+=(p.ax-p.x)*s; p.y+=(p.ay-p.y)*Math.min(1,20*dt); p.z+=(p.az-p.z)*s; let d=p.aa-p.a; d=Math.atan2(Math.sin(d),Math.cos(d)); p.a+=d*Math.min(1,16*dt); p.corre-=dt; p.tonto-=dt }

/* ---------- fichas para o catálogo ---------- */
const FICHA = {
empurra:["#F28A1E","#221C1A","Bumper Balls, Pummel Party",["Você está numa laje redonda que vai perdendo pedaços.","Use a trombada para jogar os outros lá embaixo.","Pule para escapar de quem vem com tudo.","Fica o último em cima da laje."]],
panela:["#D7261E","#fff","Batata quente",["Alguém começa com a panela de pressão na mão.","Encoste em outra pessoa para passar a panela adiante.","Quando ela apitar rápido, corra: vai estourar com quem estiver segurando.","Fica o último inteiro."]],
piso:["#0E9AA0","#fff","TNT Run, Hex-A-Gone",["Na primeira pisada o piso racha. Na segunda, cai.","Não pare quieto e pule os buracos.","Caiu? Ainda tem o andar de baixo. Depois dele, acabou.","Fica o último de pé."]],
coxinha:["#FFC72C","#221C1A","Mario Party, Pummel Party",["Caem coxinhas pela laje: corra e pegue.","A dourada vale três.","Trombe em alguém e a pessoa derruba até três.","Quem tiver mais em 55 segundos vence."]],
pinta:["#7C3AED","#fff","Splatoon, Mario Party",["Por onde você passa, o piso fica da sua cor.","Passar por cima da cor dos outros rouba o azulejo.","O rolo pinta uma faixa larga por 5 segundos.","Quem tiver mais azulejos em 45 segundos vence."]],
mangueira:["#0B9A5B","#fff","Fall Guys, Mario Party",["A mangueira gira solta no meio da laje.","Pule na hora certa ou ela te leva embora.","Ela acelera, e depois aparece outra no sentido contrário.","Fica o último de pé."]],
vala:["#1F5BE0","#fff","Programas de auditório",["Aparece uma frase. É verdade ou mentira?","Corra para o seu lado: verdade à esquerda, mentira à direita.","O chão do lado errado abre.","São 8 frases. Vale empurrar os outros para a vala."]],
batatinha:["#FF7DB0","#221C1A","Batatinha frita 1, 2, 3",["Corra até a batata, lá no fundo.","Quando ela virar para você, pare na hora.","Quem ela vir se mexendo volta para o começo.","Trombar em alguém parado também faz a pessoa voltar."]],
coco:["#8FD3F4","#221C1A","Mario Party",["Chove coco. A sombra no chão mostra onde cada um vai cair.","Saia de baixo.","Você aguenta três cocadas.","Fica o último de pé."]],
golzinho:["#0B8A50","#fff","Rocket League, pelada de rua",["Dois times na laje, gol de chinelo.","Corra atrás da bola para conduzir.","Use o chute para mandar longe, ou para trombar em alguém.","Vence quem fizer 5 gols, ou tiver mais em 90 segundos."]],
tomate:["#A61B14","#fff","Guerra de bola de neve",["Corra pela feira e jogue tomate nos outros.","O tomate sai para onde você está olhando.","Pule ou se esconda atrás das caixas.","Quem acertar mais em 60 segundos vence."]],
cabo:["#221C1A","#fff","Cabo de guerra",["Dois times, uma corda.","Aperte o botão o mais rápido que conseguir.","O time que arrastar o outro até a marca vence.","Conta a média do time, então ninguém pode descansar."]],
};
const ARENAS = [];
function cataloga() { for (const g in MINI) { if(G[g]) continue; ARENAS.push(g); const [cor,tinta,ref,regra]=FICHA[g], cat=MINI[g].cat||(["golzinho","cabo"].includes(g)?"esporte":"arena"); G[g]={nome:MINI[g].nome,cor,tinta,ref,regra,n:[2,10],min:2,cat,tipo:({arena:"Arena",esporte:"Esporte",kart:"Kart",cartas:"Cartas"})[cat]+(MINI[g].times?", dois times":""),arena:true,un:MINI[g].un,un1:MINI[g].un1,
  start(draw){ const s={pts:zero(),sem:R(1e9)}; if(g==="vala") s.q=draw("vfs",VFS,8); phase(s,"arena"); return s }, pend:()=>[], priv:()=>false, act(){}, next(){}, bot:()=>({}) } } }
cataloga();
if (typeof module !== "undefined") Object.assign(module.exports,{MINI,ARENAS,novaArena,passoArena,roboArena,TA,empacota,aplicaPacote,persegue});
