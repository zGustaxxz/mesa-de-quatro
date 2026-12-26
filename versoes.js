// Versões (a mesma prova com uma regra trocada) e vistas (de onde a câmera olha). Só tabelas e contas; sem DOM.
const VERSOES = {
  turbo:{nome:"Turbo",d:"Todo mundo corre 30% mais."},
  lua:{nome:"Lua",d:"Pouca gravidade: o pulo vai longe e demora a descer."},
  gelo:{nome:"Gelo",d:"O chão escorrega. Freie antes."},
  gigante:{nome:"Gigantes",d:"Todo mundo enorme na mesma laje."},
  bruta:{nome:"Trombada bruta",d:"Cada encostão joga muito mais longe."},
  noite:{nome:"Apagão",d:"Acabou a luz. Você só enxerga em volta de você."},
  rapida:{nome:"Rápida",d:"Metade das rodadas."},
  longa:{nome:"Maratona",d:"O dobro de rodadas."},
  cafe2:{nome:"Mana em dobro",d:"A mana enche duas vezes mais rápido desde o começo."},
  sorteado:{nome:"Baralho surpresa",d:"Cada um recebe oito cartas sorteadas."},
  vidro:{nome:"Torre de vidro",d:"As torres têm um terço da vida. Piscou, perdeu."},
};
const PE = ["turbo","lua","gelo","gigante","bruta","noite"], tiraV = (...x) => PE.filter(v=>!x.includes(v));
const VERSAO_DE = {
  empurra:tiraV("bruta","lua"), panela:tiraV("bruta"), piso:tiraV("bruta"), coxinha:PE, pinta:tiraV("gigante"), mangueira:tiraV("lua","turbo"), vala:tiraV("turbo"), batatinha:["gelo","bruta","noite"], coco:tiraV("bruta","noite"), golzinho:["turbo","lua","gelo","gigante"], tomate:tiraV("bruta"),
  corrida:["turbo","gelo","noite"], derby:["turbo","gelo","bruta","noite"], kartbol:["turbo","gelo"], rastro:["turbo"], queimada:["turbo","lua","gelo","gigante"], volei:["turbo","gelo"], cesta:["turbo","gelo","bruta"], barreira:["lua","noite"], golfe:["gelo","noite"], cadeira:PE, cor:tiraV("noite"), caramelo:tiraV("bruta"),
  balela:["rapida"], boa:["rapida"], uma:["rapida"], termo:["rapida"], role:["rapida","longa"], coroa:["cafe2","sorteado","vidro"],
};
const versaoOk = (g,v) => (VERSAO_DE[g]||[]).includes(v) ? v : "";
// multiplicadores que o motor usa
const vs = w => w.cfg&&w.cfg.vs||"";
// jogos de mesa: a versão mexe no estado logo depois da largada
function ajustaMesa(g, s, v) { if(g==="role"){ if(v==="rapida") s.tot=3; if(v==="longa") s.tot*=2 } else if(v==="rapida"&&Array.isArray(s.qs)) s.qs=s.qs.slice(0,Math.ceil(s.qs.length/2)) }

/* ---------- vistas: a primeira da lista é a que o jogo abre ---------- */
// cima: a laje inteira | tras: 3ª pessoa | olhos: 1ª pessoa | frente: 2ª pessoa, você visto por quem te persegue
const NOME_VISTA = {cima:["Vista de cima","De cima"],tras:["Terceira pessoa","3ª pessoa"],olhos:["Primeira pessoa","1ª pessoa"],frente:["Segunda pessoa","2ª pessoa"]};
const VISTAS = {
  corrida:["tras","olhos","cima"], derby:["tras","olhos","cima"], kartbol:["tras","cima","olhos"], rastro:["tras","cima","olhos"],
  tomate:["olhos","tras","cima"], queimada:["tras","olhos","cima"], barreira:["tras","olhos","cima"], batatinha:["frente","tras","olhos","cima"], caramelo:["tras","frente","cima"],
  panela:["cima","tras","olhos"], empurra:["cima","tras"], piso:["cima","tras","olhos"], mangueira:["cima","olhos","tras"], cadeira:["cima","tras","olhos"], coxinha:["cima","tras"], pinta:["cima","tras"], golzinho:["cima","tras"], volei:["cima","tras"], cesta:["cima","tras","olhos"], cor:["cima","tras"], golfe:["cima","tras"],
};
const vistasDe = g => VISTAS[g]||["cima"];
// para onde a câmera olha quando o jogo tem lado certo; null: gira com o jogador
const rumoFixo = (w,i) => { const g=w.g, p=w.P[i]; if(g==="queimada"||g==="volei") return i%2?0:Math.PI; if(g==="barreira") return Math.PI; if(g==="batatinha") return Vista.m==="frente"?0:Math.PI; if(g==="cesta"){ const [x,z]=MINI.cesta.aro(w); return Math.atan2(x-p.x,z-p.z) } if(g==="caramelo"&&Vista.m==="frente") return Vista.yc??0; return null };
const Vista = { m:"cima", y:0, yc:null, olhar:0,
  abre(w, i, modo) { this.m=modo; this.y=i===undefined?0:w.P[i].a; this.yc=null; this.olhar=0; if(i!==undefined&&modo!=="cima"){ const f=rumoFixo(w,i); if(f!==null) this.y=f } },
  // traduz o direcional da tela para o rumo no chão, conforme a câmera
  comando(w, i, c, dt) { const k={x:c.x,z:c.z,a:c.a,b:c.b}, J=MINI[w.g], p=w.P[i], m=this.m; if(m==="cima") return k; const olhar=this.olhar; this.olhar=0;
    if(J.kart||w.g==="rastro"){ const a=p.a-c.x*(w.g==="rastro"?.3:1.05)+olhar*6, solto=Math.hypot(c.x,c.z)<.15, auto=w.g==="corrida"||w.g==="rastro"; k.re=!!J.kart&&c.z>.6&&Math.abs(c.x)<.75; const f=solto&&!auto?0:1; k.x=Math.sin(a)*f; k.z=Math.cos(a)*f; return k }
    if(w.g==="golfe"){ const f=Math.max(0,-c.z,Math.abs(c.x)>.15?.2:0); if(Math.hypot(c.x,c.z)<.15&&!olhar){ k.x=k.z=0; return k } p.a+=-c.x*1.5*dt+olhar; p.fo=limita((p.fo||.4)-c.z*.9*dt,.12,1); k.x=k.z=0; return k }
    const fixo=rumoFixo(w,i); if(fixo===null) this.y+=-c.x*(m==="olhos"?2.5:1.9)*dt+olhar; else this.y+=giraPara(this.y,fixo)*Math.min(1,dt*(w.g==="caramelo"?3:6));
    const lado=fixo!==null?1:m==="olhos"?.4:.75, fr=-c.z, s=Math.sin(this.y), q=Math.cos(this.y); k.x=s*fr-q*c.x*lado; k.z=q*fr+s*c.x*lado;
    if(J.joga&&!J.kart) k.mira=w.g==="queimada"?this.y-c.x*.55:this.y; else if(m==="olhos"&&fr>-.3) k.mira=this.y; return k } };
if (typeof module !== "undefined") Object.assign(module.exports,{VERSOES,VERSAO_DE,VISTAS});
