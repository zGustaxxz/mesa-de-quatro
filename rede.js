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
    return { manda(b){ if(pronto&&ws.readyState===1&&ws.bufferedAmount<400000) try{ ws.send(pacote(0x30,texto(topico),b)) }catch{} }, pronto:()=>pronto, acorda(){ if(!fim&&(!pronto||!ws||ws.readyState!==1||Date.now()-ouvi>25000)){ espera=1000; liga() } }, fecha(){ fim=true; clearTimeout(volta); try{ pronto&&ws.send(pacote(0xE0)) }catch{} setTimeout(larga,300) } } }

  async function entra(codigo) { const base=await crypto.subtle.importKey("raw",enc.encode(limpo(codigo)),"PBKDF2",false,["deriveBits"]), bits=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode("mesa-de-quatro/1"),iterations:150000},base,384));
    const chave=await crypto.subtle.importKey("raw",bits.slice(0,32),"AES-GCM",false,["encrypt","decrypt"]), topico="mesadequatro/"+[...bits.slice(32)].map(b=>b.toString(16).padStart(2,"0")).join("");
    const eu=sorte(12), gente=new Map(), ouve={}, muda=[]; let meu={}, n=0, desde=Date.now(), ult=Date.now(), fora=false, saida=Promise.resolve(), chegada=Promise.resolve(), marca=0, avisa=0;
    const avisar=()=>{ if(!avisa) avisa=setTimeout(()=>{ avisa=0; if(!fora) muda.forEach(f=>f({peers:lista()})) },0) };
    const manda=(t,d,x={})=>{ if(fora) return saida; const m=enc.encode(JSON.stringify({p:eu,n:++n,t,d,...x})); return saida=saida.then(async()=>{ const iv=crypto.getRandomValues(new Uint8Array(12)), c=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},chave,m)), o=new Uint8Array(12+c.length); o.set(iv); o.set(c,12); redes.forEach(r=>r.manda(o)) }).catch(()=>{}) };
    const presenca=()=>{ clearTimeout(marca); marca=0; manda("p",meu) };
    const recebe=b=>{ chegada=chegada.then(async()=>{ if(fora||b.length<29) return; let m; try{ m=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12)},chave,b.slice(12)))) }catch{ return } if(!m||typeof m.p!=="string"||m.p.length>20||m.p===eu||!Number.isFinite(m.n)) return;
      let g=gente.get(m.p); if(!g){ if(gente.size>40) return; gente.set(m.p,g={n:0,visto:0,pres:null}) } if(m.n<=g.n) return; g.n=m.n; g.visto=Date.now(); // o mesmo recado chega por vários servidores: vale o primeiro
      if(m.t==="tchau"){ g.pres=null; avisar() } else if(m.t==="p"&&m.d&&typeof m.d==="object"){ g.pres=m.d; avisar() } else if(m.t==="oi") presenca(); else if(m.t==="e"&&m.k==="rtc") combina(m.p,m.d).catch(()=>{}); else if(m.t==="e") (ouve[m.k]||[]).forEach(f=>f({topic:m.k,data:m.d,peer:m.p,isMe:false,sameTab:false})) }) };
    const canais=new Map(), GELO=window.REDE_ICE||[{urls:["stun:stun.l.google.com:19302","stun:stun.cloudflare.com:3478"]}]; let ultJato=0;
    const larga=p=>{ const c=canais.get(p); if(!c) return; canais.delete(p); try{ c.pc.close() }catch{} };
    const novoCanal=(p,id)=>{ larga(p); const pc=new RTCPeerConnection({iceServers:GELO}), c={pc,id,dc:null,t:Date.now()}; canais.set(p,c); pc.onconnectionstatechange=()=>{ if(["failed","closed"].includes(pc.connectionState)&&canais.get(p)===c) larga(p) }; return c };
    const escuta=(p,c,dc)=>{ c.dc=dc; dc.onmessage=e=>{ if(fora||typeof e.data!=="string"||e.data.length>20000) return; let m; try{ m=JSON.parse(e.data) }catch{ return } const g=gente.get(p); if(g) g.visto=Date.now(); if(m&&typeof m.k==="string"&&Object.hasOwn(ouve,m.k)) ouve[m.k].forEach(f=>f({topic:m.k,data:m.d,peer:p,isMe:false,sameTab:false})) } };
    const reune=pc=>new Promise(r=>{ if(pc.iceGatheringState==="complete") return r(); const f=()=>{ if(pc.iceGatheringState==="complete") r() }; pc.addEventListener("icegatheringstatechange",f); setTimeout(r,1800) });
    const combina=async(p,d)=>{ if(!d||d.a!==eu||typeof d.s!=="string"||typeof window.RTCPeerConnection!=="function") return; if(d.q==="o"){ const c=novoCanal(p,d.id); c.pc.ondatachannel=e=>escuta(p,c,e.channel); await c.pc.setRemoteDescription({type:"offer",sdp:d.s}); await c.pc.setLocalDescription(await c.pc.createAnswer()); await reune(c.pc); manda("e",{a:p,q:"r",id:d.id,s:c.pc.localDescription.sdp},{k:"rtc"}) } else { const c=canais.get(p); if(c&&c.id===d.id&&c.pc.signalingState==="have-local-offer") await c.pc.setRemoteDescription({type:"answer",sdp:d.s}) } };
    const aberto=p=>canais.get(p)?.dc?.readyState==="open", tentou={};
    const direto=async p=>{ if(aberto(p)||typeof window.RTCPeerConnection!=="function") return; const v=tentou[p]=tentou[p]||{n:0,t:0}, a=Date.now(); if(v.n>5||a-v.t<9000) return; v.n++; v.t=a; try{ const c=novoCanal(p,sorte(8)); escuta(p,c,c.pc.createDataChannel("j",{ordered:false,maxRetransmits:0})); c.dc.onopen=()=>{ v.n=0 }; await c.pc.setLocalDescription(await c.pc.createOffer()); await reune(c.pc); manda("e",{a:p,q:"o",id:c.id,s:c.pc.localDescription.sdp},{k:"rtc"}) }catch{ larga(p) } };
    const jato=(k,d,ps)=>{ let t=null, resta=0; for(const p of ps){ if(aberto(p)){ const dc=canais.get(p).dc; if(dc.bufferedAmount<30000) try{ dc.send(t=t||JSON.stringify({k,d})) }catch{} } else resta++ } if(resta&&Date.now()-ultJato>=140){ ultJato=Date.now(); manda("e",d,{k}) } };
    // depois de a página dormir (celular bloqueado), dá tempo de a turma reaparecer antes de dizer que caiu
    const lista=()=>{ const a=Date.now(); if(a-ult>BATIDA*2.5) desde=a; const l=[{peer:eu,isMe:true,sameTab:true,presence:meu}]; for(const [k,g] of gente) if(g.pres&&a-Math.max(g.visto,desde)<SUMIU) l.push({peer:k,isMe:false,sameTab:false,presence:g.pres}); return l };
    const redes=SERVIDORES.map(u=>cliente(u,topico,recebe,()=>{ manda("oi",0); presenca() }));
    let estava=false; const batida=setInterval(()=>{ const a=Date.now(), on=redes.some(r=>r.pronto()); if(a-ult>BATIDA*2.5||(on&&!estava)) desde=a; estava=on; ult=a; if(on) presenca(); avisar() },BATIDA);
    const acorda=()=>{ if(document.visibilityState==="hidden") return; desde=ult=Date.now(); redes.forEach(r=>r.acorda()); manda("oi",0); presenca() }, tchau=()=>manda("tchau",0);
    document.addEventListener("visibilitychange",acorda); addEventListener("online",acorda); addEventListener("pagehide",tchau);
    return { eu, jato, direto, diretos:()=>[...canais.keys()].filter(aberto).length, emit:(k,d)=>manda("e",d,{k}), on:(k,f)=>{ (ouve[k]=ouve[k]||[]).push(f) }, onPeers:f=>{ muda.push(f); avisar() }, peers:lista, connected:()=>redes.some(r=>r.pronto()), quantos:()=>redes.filter(r=>r.pronto()).length,
      presence:async p=>{ meu={...meu,...p}; if(!marca) marca=setTimeout(presenca,120) },
      sai(){ manda("tchau",0).then(()=>{ fora=true; [...canais.keys()].forEach(larga); redes.forEach(r=>r.fecha()) }); clearInterval(batida); clearTimeout(marca); muda.length=0; document.removeEventListener("visibilitychange",acorda); removeEventListener("online",acorda); removeEventListener("pagehide",tchau) } } }
  return { entra, limpo, novo:()=>sorte(TAM), TAM };
})();
