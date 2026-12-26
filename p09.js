// Aba do Protocolo 09. O jogo mora em protocolo09/, numa página própria; daqui saem os dois, já na mesma partida.
// Quem toca em jogar comanda a partida (é dele a lanterna escolhida e o que estava salvo). O outro segue sozinho.
const P09 = (() => {
  const LUZ = {A:["Âmbar","Vê o que foi amado"],B:["Azul","Vê o que foi perdido"]};
  let luz = pega(loc,"m7:luz")==="B"?"B":"A", conta = false, fora = false, indo = "";
  const salvo = () => { const v=pega(loc,"p09:save"); return v&&v.S&&v.S.v===1&&!(v.S.end>=0)&&v.S.rev>2?v:null };
  const minutos = v => { const m=Math.round((+v.S.t||0)/60); return m<1?"mal começou":`${m} min de jogo` };
  const vai = h => { indo=h; toast("Abrindo a casa..."); location.href="protocolo09/"+h };
  const pares = () => S.seats.filter(x=>x.kind==="net"&&!x.off);
  // o dono avisa a visita pelo estado da sala e só sai quando ela recebeu
  function chama(pid) { if(indo||S.s&&!S.s.over) return; const ps=pares(); if(!room||!S.aberta||ps.length!==1) return toast(ps.length>1?`Protocolo 09 é para duas pessoas, e vocês são ${pessoas()}.`:"Falta a outra pessoa entrar na sala."); const c=Rede.novo(); indo=c; S.p9={c,d:pid}; mudou(); toast("Abrindo a casa..."); const t0=Date.now(), rv=S.rev, par=ps[0].pid;
    const t=setInterval(()=>{ const p=room&&room.peers().find(p=>p.presence.pid===par); if(p&&!(p.presence.at===S.code&&p.presence.rv>=rv)&&Date.now()-t0<7000) return; clearInterval(t); parte(S.p9) },150) }
  const parte = p => vai(p.d===eu.pid?`#dono-${p.c.toUpperCase()}-${luz}${conta?"-c":""}`:`#sala-${p.c.toUpperCase()}`);
  function segue() { const p=S.p9; if(!visita()||indo||!p||typeof p.c!=="string"||Rede.limpo(p.c)!==p.c||p.c.length!==Rede.TAM||pega(ses,"m7:foi")===p.c||!minhas().length) return; guarda(ses,"m7:foi",p.c); indo=p.c; anuncia(); toast("Abrindo a casa..."); setTimeout(()=>parte(p),600) } // tempo de o dono saber que chegou
  // a cena 3D da mesa descansa enquanto esta aba está aberta
  function cena(on) { if(on===fora) return on; fora=on; if(on){ Salao.fecha(true); Cena.fora=true; $("#tags").innerHTML=ultTags="" } else if(Cena.volta) Cena.volta(); else Cena.fora=false; return on }

  function html() { const v=salvo(), n=pessoas(), na=visita()||S.aberta, dupla=na&&n===2&&(!visita()||J_.ok&&minhas().length), outro=dupla?S.seats.find(x=>x.kind!=="bot"&&!x.off&&(visita()?x.pid!==eu.pid:x.kind==="net")):null, so=!visita()&&n<2, fins=(pega(loc,"p09:ends")||[]).length, aviso=na||mesas().length||onde;
    const cont=v&&(v.solo?so:true), b=[];
    if(dupla){ if(v&&!v.solo) b.push(`<button class="pri gigante" data-h="p9:c">Continuar com ${outro.name}<small>${minutos(v)}</small></button>`,`<button data-h="p9">Começar do zero</button>`); else b.push(`<button class="pri gigante" data-h="p9">Jogar com ${outro.name}</button>`) }
    else if(!aviso) b.push(`<button class="pri gigante" data-h="sala">Jogar em dupla<small>cria a sala e chama um amigo</small></button>`,`<button data-h="digita">Tenho um código</button>`);
    if(so&&!aviso) b.push(cont&&v.solo?`<button data-h="p9-eco:c">Continuar com o Eco</button>`:`<button data-h="p9-eco">Jogar só, com o Eco</button>`);
    return `<section class="p9">${troca()}<div class="p9-t"><h1>Protocolo 09</h1><p class="p9-s">A Casa das Memórias</p><p>Uma casa, duas lanternas. Cada um vê metade da resposta, e só conversando vocês saem.</p><p class="p9-f">2 pessoas, uns 40 min, ${fins?`${fins} de 5 finais encontrados`:"5 finais"}</p></div>
    <div class="p9-a">${aviso?`<div class="aviso">${!visita()&&S.aberta?`<p><b>Sala ${S.code.toUpperCase()} aberta.</b> ${n<2?"Esperando a outra pessoa entrar.":n===2?`${outro.name} está aqui.`:`São ${n} pessoas, e este é só para duas.`}</p><button ${n<2?'class="pri"':""} data-h="sala">${n<2?"Mandar o convite":"Ver a sala"}</button>`:online()}</div>`:""}${visita()&&n>2?`<p class="p9-n">Este é só para dois, e vocês são ${n}.</p>`:""}
    ${b.length?`<div class="p9-l" role="group" aria-label="Sua lanterna">${["A","B"].map(k=>`<button class="l${k}" data-h="p9-luz:${k}" aria-pressed="${luz===k}"><b>${LUZ[k][0]}</b>${LUZ[k][1]}</button>`).join("")}</div><div class="p9-b">${b.join("")}</div>`:""}</div></section>` }

  Object.assign(HCX,{
    p9(c){ if(indo) return; conta=c==="c"; if(visita()){ pede({t:"_p9"}); toast("Chamando...") } else chama(eu.pid) },
    "p9-eco"(c){ vai(c==="c"?"#continuar":"#eco-"+luz) },
    "p9-luz"(k){ luz=k==="B"?"B":"A"; guarda(loc,"m7:luz",luz); toca(luz==="A"?392:523); render() } });
  addEventListener("pageshow",e=>{ if(e.persisted) location.reload() }); // voltou do jogo pelo botão do navegador: a sala precisa religar
  return { html, chama, segue, cena };
})();
