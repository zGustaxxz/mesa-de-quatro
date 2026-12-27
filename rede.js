// Sala sem login. Os aparelhos trocam recados por servidores MQTT públicos, via WebSocket.
// Usa todos os servidores ao mesmo tempo: basta um funcionar. Qualquer um pode ler esses servidores,
// então cada recado vai cifrado (AES-GCM) com uma chave tirada do código da sala.
// Para os minigames há ainda um canal direto entre os aparelhos (WebRTC), combinado por esses recados cifrados.
// Se a rede de alguém não deixar abrir o canal direto, os mesmos dados seguem pelos servidores, mais espaçados.
const Rede = (() => {
  const SERVIDORES = window.REDE_SERVIDORES || ["wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt","wss://mqtt.eclipseprojects.io:443/mqtt","wss://test.mosquitto.org:8081/mqtt"];
  const ALFA = "abcdefghjkmnpqrstuvwxyz23456789", TAM = 6, BATIDA = 3000, SUMIU = 14000;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const sorte = (n, a=ALFA) => { let s=""; while(s.length<n) for(const x of crypto.getRandomValues(new Uint8Array(n*2))) if(s.length<n&&x<256-256%a.length) s+=a[x%a.length]; return s };
  const tem = (o, k) => Object.prototype.hasOwnProperty.call(o,k);
  const limpo = t => String(t||"").toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,TAM);

  /* cliente MQTT 3.1.1 mínimo, só QoS 0 */
  const texto = s => { const b=enc.encode(s); return [b.length>>8,b.length&255,...b] };
  function pacote(tipo, ...partes) { const n=partes.reduce((a,p)=>a+p.length,0), t=[]; let r=n; do { let b=r%128; r=r>>7; t.push(r?b|128:b) } while(r); const o=new Uint8Array(1+t.length+n); o[0]=tipo; o.set(t,1); let i=1+t.length; for(const p of partes){ o.set(p,i); i+=p.length } return o }
  function cliente(url, topico, aoRecado, aoEntrar) { let ws=null, pronto=false, fim=false, espera=1000, volta=0, ping=0, ouvi=0, guia=0, resto=new Uint8Array(0);
    const larga = () => { clearInterval(ping); clearTimeout(guia); pronto=false; if(ws){ ws.onopen=ws.onmessage=ws.onclose=ws.onerror=null; try{ ws.close() }catch{} ws=null } };
    const caiu = () => { larga(); if(fim) return; clearTimeout(volta); volta=setTimeout(liga,espera); espera=Math.min(15000,espera*1.8) };
    function liga() { clearTimeout(volta); larga(); if(fim) return; resto=new Uint8Array(0); ouvi=Date.now(); try{ ws=new WebSocket(url,"mqtt") }catch{ return caiu() } ws.binaryType="arraybuffer"; guia=setTimeout(caiu,9000);
      ws.onopen=()=>ws.send(pacote(0x10,texto("MQTT"),[4,2,0,60],texto("m4q"+sorte(14)))); ws.onclose=ws.onerror=caiu; ws.onmessage=e=>{ ouvi=Date.now(); const n=new Uint8Array(e.data), j=new Uint8Array(resto.length+n.length); j.set(resto); j.set(n,resto.length); resto=j; le() } }
    function le() { for(;;) { let n=0, m=1, i=1, b; do { if(i>=resto.length) return; if(i>4) return caiu(); b=resto[i++]; n+=(b&127)*m; m*=128 } while(b&128); if(n>65536) return caiu(); if(resto.length<i+n) return; const t=resto[0], c=resto.slice(i,i+n); resto=resto.slice(i+n);
      if(t>>4===2){ if(c[1]!==0) return caiu(); ws.send(pacote(0x82,[0,1],texto(topico),[0])) }
      else if(t>>4===9){ if(c[2]===128) return caiu(); clearTimeout(guia); pronto=true; espera=1000; ping=setInterval(()=>{ if(Date.now()-ouvi>50000) return caiu(); try{ ws.send(pacote(0xC0)) }catch{ caiu() } },20000); aoEntrar() }
      else if(t>>4===3){ let k=2+(c[0]<<8)+c[1]; if(t&6) k+=2; aoRecado(c.slice(k)) } } }
    liga();
    return { rtt:0, eco:0, mudo:0, manda(b,teto=400000){ if(pronto&&ws.readyState===1&&ws.bufferedAmount<teto) try{ ws.send(pacote(0x30,texto(topico),b)); if(!this.eco) this.eco=Date.now() }catch{} }, pronto:()=>pronto, acorda(ja){ if(!fim&&(ja||!pronto||!ws||ws.readyState!==1||Date.now()-ouvi>25000)){ espera=1000; liga() } }, fecha(){ fim=true; clearTimeout(volta); try{ pronto&&ws.send(pacote(0xE0)) }catch{} setTimeout(larga,300) } } }

  async function entra(codigo) { const base=await crypto.subtle.importKey("raw",enc.encode(limpo(codigo)),"PBKDF2",false,["deriveBits"]), bits=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode("mesa-de-quatro/1"),iterations:150000},base,384));
    const chave=await crypto.subtle.importKey("raw",bits.slice(0,32),"AES-GCM",false,["encrypt","decrypt"]), topico="mesadequatro/"+[...bits.slice(32)].map(b=>b.toString(16).padStart(2,"0")).join("");
    const eu=sorte(12), gente=new Map(), ouve={}, muda=[]; let meu={}, n=0, desde=Date.now(), ult=Date.now(), fora=false, saida=Promise.resolve(), chegada=Promise.resolve(), marca=0, avisa=0;
    const avisar=()=>{ if(!avisa) avisa=setTimeout(()=>{ avisa=0; if(!fora) muda.forEach(f=>f({peers:lista()})) },0) };
    const vistos=new Set(), saiu=new Map(), selo=b=>String.fromCharCode(...b.slice(0,12)); // o mesmo recado chega por vários servidores: só o primeiro é aberto
    // recado comum vai por todos os servidores e pelos canais diretos; o jato (minigames) só pelos dois servidores mais rápidos
    const manda=(t,d,x={},leve=false)=>{ if(fora) return saida; const o={p:eu,n:++n,t,d,...x}, s=JSON.stringify(o), m=enc.encode(s); if(!leve) for(const [p,c] of canais) if(vivo(c)&&c.ct?.readyState==="open") try{ c.ct.send(s) }catch{}
      return saida=saida.then(async()=>{ const iv=crypto.getRandomValues(new Uint8Array(12)), c=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},chave,m)), o=new Uint8Array(12+c.length); o.set(iv); o.set(c,12); saiu.set(selo(iv),Date.now()); if(saiu.size>200) saiu.delete(saiu.keys().next().value); (leve?rapidos():redes).forEach(r=>r.manda(o,leve?6000:400000)) }).catch(()=>{}) };
    // tudo o que mando volta para mim: servidor que não devolve nada está surdo, mesmo com a conexão aberta. Vai para o fim da fila e, se insistir, religa
    const surdo=r=>r.eco&&Date.now()-r.eco>1500?1:0, rapidos=()=>{ const l=redes.filter(r=>r.pronto()).sort((a,b)=>surdo(a)-surdo(b)||(a.rtt||700)-(b.rtt||700)); return l.slice(0,l[0]?.rtt?2:4) };
    const presenca=()=>{ clearTimeout(marca); marca=0; manda("p",meu) };
    const recebe=(b,r)=>{ if(fora||b.length<29) return; const k=selo(b), e=saiu.get(k); if(e){ const q=Date.now()-e; r.rtt=r.rtt?r.rtt*.8+q*.2:q; return } if(vistos.has(k)) return; vistos.add(k); if(vistos.size>900){ let q=300; for(const v of vistos){ vistos.delete(v); if(!--q) break } }
      chegada=chegada.then(async()=>{ let m; try{ m=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12)},chave,b.slice(12)))) }catch{ return } entrega(m) }) };
    const entrega=m=>{ if(fora||!m||typeof m.p!=="string"||m.p.length>20||m.p===eu||!Number.isFinite(m.n)) return;
      let g=gente.get(m.p); if(!g){ if(gente.size>40) return; gente.set(m.p,g={n:0,np:0,ja:new Set(),visto:0,pres:null}) } if(m.n<g.n-500||g.ja.has(m.n)) return; g.ja.add(m.n); g.n=Math.max(g.n,m.n); if(g.ja.size>800) for(const v of g.ja) if(v<g.n-500) g.ja.delete(v); g.visto=Date.now(); // fora de ordem vale; repetido, não
      if(m.t==="tchau"||m.t==="p"){ if(m.n<g.np) return; g.np=m.n } if(m.t==="tchau"){ g.pres=null; avisar() } else if(m.t==="p"&&m.d&&typeof m.d==="object"){ g.pres=m.d; avisar() } else if(m.t==="oi") presenca(); else if(m.t==="e"&&m.k==="rtc") combina(m.p,m.d).catch(()=>{}); else if(m.t==="e"&&typeof m.k==="string"&&tem(ouve,m.k)) ouve[m.k].forEach(f=>f({topic:m.k,data:m.d,peer:m.p,isMe:false,sameTab:false})) };

    /* canal direto: "j" rápido, sem repetir o que se perde; "c" confiável, para o resto. Quem entra na sala é quem chama o dono. */
    const canais=new Map(), GELO=window.REDE_ICE||[{urls:["stun:stun.l.google.com:19302","stun:stun.cloudflare.com:3478","stun:stun1.l.google.com:19302"]}]; let ultJato=0, ultPulso=Date.now();
    const vivo=c=>!!c&&c.dc?.readyState==="open"&&!["disconnected","failed","closed"].includes(c.pc.connectionState)&&Date.now()-c.visto<2500; // canal que ficou mudo não conta: o jogo segue pelos servidores
    const larga=p=>{ const c=canais.get(p); if(!c) return; canais.delete(p); try{ c.pc.close() }catch{} };
    const novoCanal=(p,id)=>{ larga(p); const pc=new RTCPeerConnection({iceServers:GELO}), c={pc,id,dc:null,ct:null,visto:0,rtt:0}; canais.set(p,c); pc.onconnectionstatechange=()=>{ if(["failed","closed"].includes(pc.connectionState)&&canais.get(p)===c) larga(p) }; return c };
    const escuta=(p,c,dc)=>{ if(dc.label==="c") c.ct=dc; else c.dc=dc; const abriu=()=>{ c.visto=Date.now(); if(tentou[p]) tentou[p].n=0; if(dc.label==="c") presenca() }; if(dc.readyState==="open") abriu(); else dc.onopen=abriu;
      dc.onmessage=e=>{ if(fora||typeof e.data!=="string"||e.data.length>40000) return; let m; try{ m=JSON.parse(e.data) }catch{ return } if(!m) return; c.visto=Date.now(); const g=gente.get(p); if(g) g.visto=c.visto; if(dc.label==="c"){ if(m.p===p) entrega(m); return }
        if(m.k==="~"){ try{ dc.send(`{"k":"~~","t":${+m.t||0}}`) }catch{} } else if(m.k==="~~"){ const q=Date.now()-m.t; if(q>=0&&q<9000) c.rtt=c.rtt?c.rtt*.7+q*.3:q } else if(typeof m.k==="string"&&tem(ouve,m.k)) ouve[m.k].forEach(f=>f({topic:m.k,data:m.d,peer:p,isMe:false,sameTab:false})) } };
    const pulso=setInterval(()=>{ const a=Date.now(), dormiu=a-ultPulso>3000; ultPulso=a; for(const [p,c] of canais){ if(c.dc?.readyState!=="open") continue; if(dormiu) c.visto=a; if(a-c.visto>6000){ larga(p); continue } try{ if(c.dc.bufferedAmount<30000) c.dc.send(`{"k":"~","t":${a}}`) }catch{} } },800);
    const reune=pc=>new Promise(r=>{ if(pc.iceGatheringState==="complete") return r(); const f=()=>{ if(pc.iceGatheringState==="complete") r() }; pc.addEventListener("icegatheringstatechange",f); setTimeout(r,1800) });
    const combina=async(p,d)=>{ if(!d||d.a!==eu||typeof d.s!=="string"||typeof window.RTCPeerConnection!=="function") return; if(d.q==="o"){ if(canais.get(p)?.id===d.id) return; const c=novoCanal(p,d.id); c.pc.ondatachannel=e=>escuta(p,c,e.channel); await c.pc.setRemoteDescription({type:"offer",sdp:d.s}); await c.pc.setLocalDescription(await c.pc.createAnswer()); await reune(c.pc); manda("e",{a:p,q:"r",id:d.id,s:c.pc.localDescription.sdp},{k:"rtc"}) } else { const c=canais.get(p); if(c&&c.id===d.id&&c.pc.signalingState==="have-local-offer") await c.pc.setRemoteDescription({type:"answer",sdp:d.s}) } };
    const aberto=p=>vivo(canais.get(p)), tentou={};
    const direto=async p=>{ if(aberto(p)||typeof window.RTCPeerConnection!=="function") return; const v=tentou[p]=tentou[p]||{n:0,t:0}, a=Date.now(); if(a-v.t<Math.min(60000,8000*Math.pow(1.5,Math.max(0,v.n-1)))) return; v.n++; v.t=a; try{ const c=novoCanal(p,sorte(8)); escuta(p,c,c.pc.createDataChannel("j",{ordered:false,maxRetransmits:0})); escuta(p,c,c.pc.createDataChannel("c")); await c.pc.setLocalDescription(await c.pc.createOffer()); await reune(c.pc); manda("e",{a:p,q:"o",id:c.id,s:c.pc.localDescription.sdp},{k:"rtc"}) }catch{ larga(p) } };
    // dobra: se o canal direto silencia por quase um segundo, o jato já vai também pelos servidores, sem esperar ele ser dado como morto
    const jato=(k,d,ps,dobra)=>{ let t=null, resta=0; for(const p of ps){ if(aberto(p)){ const dc=canais.get(p).dc; if(dobra&&Date.now()-canais.get(p).visto>900) resta++; if(dc.bufferedAmount<30000) try{ dc.send(t=t||JSON.stringify({k,d})) }catch{} } else resta++ } if(resta&&Date.now()-ultJato>=108){ ultJato=Date.now(); manda("e",d,{k},true) } };
    // depois de a página dormir (celular bloqueado), dá tempo de a turma reaparecer antes de dizer que caiu
    const lista=()=>{ const a=Date.now(); if(a-ult>BATIDA*2.5) desde=a; const l=[{peer:eu,isMe:true,sameTab:true,presence:meu}]; for(const [k,g] of gente) if(g.pres&&a-Math.max(g.visto,desde)<SUMIU) l.push({peer:k,isMe:false,sameTab:false,presence:g.pres}); return l };
    const redes=SERVIDORES.map(u=>{ const r=cliente(u,topico,b=>{ r.eco=r.mudo=0; recebe(b,r) },()=>{ r.eco=0; manda("oi",0); presenca() }); return r });
    const ligado=()=>redes.some(r=>r.pronto())||[...canais.values()].some(vivo);
    let estava=false; const batida=setInterval(()=>{ const a=Date.now(), on=ligado(); if(a-ult>BATIDA*2.5) redes.forEach(r=>{ r.eco=0 }); else redes.forEach(r=>{ if(r.pronto()&&r.eco&&a-r.eco>7000*(1+Math.min(8,r.mudo))){ r.mudo++; r.eco=0; r.acorda(true) } }); if(a-ult>BATIDA*2.5||(on&&!estava)) desde=a; estava=on; ult=a; if(on) presenca(); avisar() },BATIDA);
    const acorda=e=>{ if(document.visibilityState==="hidden") return; desde=ult=Date.now(); for(const p in tentou) tentou[p]={n:0,t:0}; redes.forEach(r=>{ r.eco=0; r.acorda(e?.type==="online") }); manda("oi",0); presenca() }, tchau=()=>manda("tchau",0);
    document.addEventListener("visibilitychange",acorda); addEventListener("online",acorda); addEventListener("pagehide",tchau); navigator.connection?.addEventListener?.("change",acorda);
    return { eu, jato, direto, diretos:()=>[...canais.keys()].filter(aberto).length, via:p=>aberto(p)?["direto",Math.round(canais.get(p).rtt)]:["servidor",Math.round(rapidos()[0]?.rtt||0)], emit:(k,d)=>manda("e",d,{k}), on:(k,f)=>{ (ouve[k]=ouve[k]||[]).push(f) }, onPeers:f=>{ muda.push(f); avisar() }, peers:lista, connected:ligado, quantos:()=>redes.filter(r=>r.pronto()).length, _:{canais,redes,gente},
      presence:async p=>{ meu={...meu,...p}; if(!marca) marca=setTimeout(presenca,120) },
      sai(){ manda("tchau",0).then(()=>{ fora=true; setTimeout(()=>[...canais.keys()].forEach(larga),200); redes.forEach(r=>r.fecha()) }); clearInterval(batida); clearInterval(pulso); clearTimeout(marca); muda.length=0; document.removeEventListener("visibilitychange",acorda); removeEventListener("online",acorda); removeEventListener("pagehide",tchau); navigator.connection?.removeEventListener?.("change",acorda) } } }
  return { entra, limpo, novo:()=>sorte(TAM), TAM };
})();
