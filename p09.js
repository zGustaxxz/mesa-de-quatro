// Abas dos jogos para dois: Protocolo 09, Ala 13 e A Casa que Responde. Cada um mora na sua pasta, numa página própria; daqui saem os dois, já na mesma partida.
// Quem toca em jogar comanda a partida (é dele a lanterna escolhida e o que estava salvo). O outro segue sozinho.
const DUPLAS = {
  p09:{dir:"protocolo09/",nome:"Protocolo 09",sub:"A Casa das Memórias",d:"Uma casa, duas lanternas. Cada um vê metade da resposta, e só conversando vocês saem.",f:"2 pessoas, uns 40 min",fins:5,abre:"Abrindo a casa...",eco:"o Eco",rot:"Sua lanterna",mem:"m7:luz",luz:{A:["Âmbar","Vê o que foi amado"],B:["Azul","Vê o que foi perdido"]}},
  a13:{dir:"ala13/",nome:"Ala 13",sub:"Sanatório Santa Aurélia",d:"Terror. Um leva a lanterna, o outro leva a câmera. Ela só anda quando ninguém está olhando.",f:"2 pessoas, uns 45 min, fones de ouvido",fins:4,abre:"Abrindo o sanatório...",eco:"o Outro",rot:"O que você leva",mem:"m8:luz",luz:{A:["Lanterna","Ilumina e lê o que desbotou"],B:["Câmera","Vê no escuro, e vê o que não está lá"]}},
  cqr:{dir:"casa/",nome:"A Casa que Responde",sub:"Santa Bruma, 2026",d:"Terror psicológico. Dois irmãos voltam a uma casa que aprende a falar com a voz deles.",f:"2 pessoas, umas 2 horas, fones de ouvido",fins:3,abre:"Abrindo a porta...",rot:"Quem você é",mem:"m9:papel",luz:{A:["Helena","Vê a casa como ela é hoje"],B:["Tomás","Vê o que a casa lembra"]}} };
const P09 = (() => {
  const luz = {}; for(const j in DUPLAS) luz[j]=pega(loc,DUPLAS[j].mem)==="B"?"B":"A"; const J9 = j => DUPLAS[j]?j:"p09", meuNome = () => { const x=visita()?S.seats.find(x=>x.pid===eu.pid):S.seats.find(x=>x.kind!=="bot"&&x.kind!=="net"); return x?x.name:"" };
  let conta = false, fora = false, indo = "";
  const salvo = j => { const v=pega(loc,j+":save"); return v&&v.S&&v.S.v===1&&!(v.S.end>=0)&&v.S.rev>2&&!(v.S.step>=8)?v:null };
  const minutos = v => { const m=Math.round((+v.S.t||0)/60); return m<1?"mal começou":`${m} min de jogo` };
  const vai = (j,h) => { indo=h; guarda(loc,j+":nome",meuNome()); toast(DUPLAS[j].abre); location.href=DUPLAS[j].dir+h };
  const pares = () => S.seats.filter(x=>x.kind==="net"&&!x.off);
  // o dono avisa a visita pelo estado da sala e só sai quando ela recebeu
  function chama(pid,j) { j=J9(j); if(indo||S.s&&!S.s.over) return; const ps=pares(); if(!room||!S.aberta||ps.length!==1) return toast(ps.length>1?`${DUPLAS[j].nome} é para duas pessoas, e vocês são ${pessoas()}.`:"Falta a outra pessoa entrar na sala."); const c=Rede.novo(); indo=c; S.p9={c,d:pid,j}; mudou(); toast(DUPLAS[j].abre); const t0=Date.now(), rv=S.rev, par=ps[0].pid;
    const t=setInterval(()=>{ const p=room&&room.peers().find(p=>p.presence.pid===par); if(p&&!(p.presence.at===S.code&&p.presence.rv>=rv)&&Date.now()-t0<7000) return; clearInterval(t); parte(S.p9) },150) }
  const parte = p => vai(J9(p.j),p.d===eu.pid?`#dono-${p.c.toUpperCase()}-${luz[J9(p.j)]}${conta?"-c":""}`:`#sala-${p.c.toUpperCase()}`);
  function segue() { const p=S.p9; if(!visita()||indo||!p||typeof p.c!=="string"||Rede.limpo(p.c)!==p.c||p.c.length!==Rede.TAM||pega(ses,"m7:foi")===p.c||!minhas().length) return; guarda(ses,"m7:foi",p.c); indo=p.c; anuncia(); toast(DUPLAS[J9(p.j)].abre); setTimeout(()=>parte(p),600) } // tempo de o dono saber que chegou
  // a cena 3D da mesa descansa enquanto esta aba está aberta
  function cena(on) { if(on===fora) return on; fora=on; if(on){ Salao.fecha(true); Cena.fora=true; $("#tags").innerHTML=ultTags="" } else if(Cena.volta) Cena.volta(); else Cena.fora=false; return on }

  function html(j) { const D=DUPLAS[j], v=salvo(j), n=pessoas(), na=visita()||S.aberta, dupla=na&&n===2&&(!visita()||J_.ok&&minhas().length), outro=dupla?S.seats.find(x=>x.kind!=="bot"&&!x.off&&(visita()?x.pid!==eu.pid:x.kind==="net")):null, so=!visita()&&n<2, fins=(pega(loc,j+":ends")||[]).length, aviso=na||mesas().length||onde;
    const cont=v&&(v.solo?so:true), b=[];
    if(dupla){ if(v&&!v.solo) b.push(`<button class="pri gigante" data-h="p9:${j}.c">Continuar com ${outro.name}<small>${minutos(v)}</small></button>`,`<button data-h="p9:${j}">Começar do zero</button>`); else b.push(`<button class="pri gigante" data-h="p9:${j}">Jogar com ${outro.name}</button>`) }
    else if(!aviso) b.push(`<button class="pri gigante" data-h="sala">Jogar em dupla<small>cria a sala e chama um amigo</small></button>`,`<button data-h="digita">Tenho um código</button>`);
    if(D.eco&&so&&!aviso) b.push(cont&&v.solo?`<button data-h="p9-eco:${j}.c">Continuar com ${D.eco}</button>`:`<button data-h="p9-eco:${j}">Jogar só, com ${D.eco}</button>`);
    return `<section class="p9 ${j}">${troca()}<div class="p9-t"><h1>${D.nome}</h1><p class="p9-s">${D.sub}</p><p>${D.d}</p><p class="p9-f">${D.f}, ${fins?`${fins} de ${D.fins} finais encontrados`:`${D.fins} finais`}</p></div>
    <div class="p9-a">${aviso?`<div class="aviso">${!visita()&&S.aberta?`<p><b>Sala ${S.code.toUpperCase()} aberta.</b> ${n<2?"Esperando a outra pessoa entrar.":n===2?`${outro.name} está aqui.`:`São ${n} pessoas, e este é só para duas.`}</p><button ${n<2?'class="pri"':""} data-h="sala">${n<2?"Mandar o convite":"Ver a sala"}</button>`:online()}</div>`:""}${visita()&&n>2?`<p class="p9-n">Este é só para dois, e vocês são ${n}.</p>`:""}
    ${b.length?`<div class="p9-l" role="group" aria-label="${D.rot}">${["A","B"].map(k=>`<button class="l${k}" data-h="p9-luz:${j}.${k}" aria-pressed="${luz[j]===k}"><b>${D.luz[k][0]}</b>${D.luz[k][1]}</button>`).join("")}</div><div class="p9-b">${b.join("")}</div>`:""}</div></section>` }

  Object.assign(HCX,{
    p9(a){ if(indo) return; const [j,c]=String(a).split("."); conta=c==="c"; if(visita()){ pede({t:"_p9",j}); toast("Chamando...") } else chama(eu.pid,j) },
    "p9-eco"(a){ const [j,c]=String(a).split("."); if(!DUPLAS[J9(j)].eco) return; vai(J9(j),c==="c"?"#continuar":"#eco-"+luz[J9(j)]) },
    "p9-luz"(a){ const [j,k]=String(a).split("."); luz[J9(j)]=k==="B"?"B":"A"; guarda(loc,DUPLAS[J9(j)].mem,luz[J9(j)]); toca(k==="A"?392:523); render() } });
  addEventListener("pageshow",e=>{ if(e.persisted) location.reload() }); // voltou do jogo pelo botão do navegador: a sala precisa religar
  return { html, chama, segue, cena };
})();
