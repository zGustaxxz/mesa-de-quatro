// Tela cheia no hub e nos jogos. No Android e no computador, pela API do navegador. No iPhone e no iPad, só como app na Tela de Início:
// o iPhone não oferece a API a site nenhum, e no iPad deslizar o dedo para baixo derruba a tela cheia no meio do jogo.
globalThis.Cheia = (() => {
  const d = document, r = d.documentElement, n = navigator, mm = q => matchMedia(q).matches, ios = /iP(hone|ad|od)/.test(n.userAgent) || n.platform === 'MacIntel' && n.maxTouchPoints > 1, ipad = ios && !/iP(hone|od)/.test(n.userAgent);
  const el = () => d.fullscreenElement || d.webkitFullscreenElement || null, toque = () => mm('(pointer: coarse)');
  // app: já abriu sem barras; api: dá para pedir; guia: precisa instalar; '': não há como
  const modo = () => n.standalone === true || !el() && (mm('(display-mode: fullscreen)') || ios && mm('(display-mode: standalone)')) ? 'app' : ios ? 'guia' : d.fullscreenEnabled || d.webkitFullscreenEnabled ? 'api' : '';
  let recusou = false, deitado = false, pedindo = false, trava = null, quer = false;
  async function entra(o = {}) { if (modo() !== 'api' || el() || pedindo) return; pedindo = true; recusou = false; if (o.deitado != null) deitado = o.deitado; try { await (r.requestFullscreen ? r.requestFullscreen({ navigationUI: 'hide' }) : r.webkitRequestFullscreen()); if (deitado) deita(); } catch {} pedindo = false; }
  const deita = () => { deitado = true; if (el() && toque()) screen.orientation?.lock?.('landscape').catch(() => {}); };
  const sai = () => { recusou = true; return (d.exitFullscreen || d.webkitExitFullscreen).call(d); };
  const alterna = o => modo() === 'guia' ? guia(o) : el() ? sai() : entra(o);
  // quem sai de propósito não é puxado de volta; quem só trocou de app é
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(e, () => { if (!el()) setTimeout(() => { if (!el() && !d.hidden && d.hasFocus()) recusou = true; }, 500); });
  // no celular, o primeiro toque que valha entra em tela cheia: o navegador só aceita o pedido dentro de um toque
  const auto = (vale, o = {}) => addEventListener('click', e => { if (toque() && !recusou && modo() === 'api' && !el() && vale(e)) entra(o); }, true), autoToque = (vale, o = {}) => addEventListener('touchend', e => { if (!recusou && modo() === 'api' && !el() && vale(e)) entra(o); }, { capture: true, passive: true });
  // a tela não apaga no meio da partida
  const acorda = async on => { quer = on; try { if (on && !trava && !d.hidden) { trava = await n.wakeLock?.request('screen') || null; trava?.addEventListener('release', () => { trava = null; }); } else if (!on) { await trava?.release(); trava = null; } } catch { trava = null; } };
  d.addEventListener('visibilitychange', () => { if (!d.hidden && quer) acorda(true); });
  // teclado do celular por cima da página: a altura dele vira --tec
  const vv = globalThis.visualViewport; if (vv) { const f = () => r.style.setProperty('--tec', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px'); vv.addEventListener('resize', f); vv.addEventListener('scroll', f); }
  for (const e of ['gesturestart', 'gesturechange']) if (ios) addEventListener(e, x => x.preventDefault(), { passive: false });
  const X = (t, o, ...k) => { const e = Object.assign(d.createElement(t), o); e.append(...k); return e; };
  const icone = () => { const s = X('span', { ariaHidden: 'true' }); s.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-5px"><path d="M12 15V3M8 6.5 12 2.5 16 6.5M7 10H5v11h14V10h-2"/></svg>'; return s; };
  function guia(o = {}) { d.getElementById('cheiaG')?.remove(); const embut = /Instagram|FBAN|FBAV|Line\/|TikTok|musical_ly/.test(n.userAgent), li = (...k) => X('li', { style: 'margin:0 0 12px' }, ...k), b = t => X('b', { textContent: t }), fecha = () => { g.remove(); o.fim?.(); };
    const ok = X('button', { textContent: 'Fechar', type: 'button', style: 'display:block;width:100%;min-height:48px;margin-top:6px;border:0;border-radius:8px;background:#f2e6cf;color:#15110c;font:600 17px/1.2 system-ui,sans-serif' }); ok.onclick = fecha;
    const cx = X('div', { style: 'box-sizing:border-box;width:min(430px,100%);max-height:100%;overflow:auto;padding:22px 20px;border-radius:14px;background:#17130f;color:#f2e6cf;border:1px solid #5a4a36;font:17px/1.42 system-ui,sans-serif;text-align:left' },
      X('h2', { textContent: `Tela cheia no ${ipad ? 'iPad' : 'iPhone'}`, style: 'font:600 23px/1.2 system-ui,sans-serif;margin:0 0 8px;color:inherit' }), X('p', { textContent: 'Aqui, um site só abre sem as barras quando vira um ícone na Tela de Início. Leva dez segundos.', style: 'margin:0 0 14px' }),
      X('ol', { style: 'margin:0 0 8px;padding-left:22px' }, ...(embut ? [li('Abra esta página no ', b('Safari'), '. Por dentro de outro aplicativo não funciona.')] : []), li('Toque em ', b('Compartilhar'), ' ', icone(), '. Se não estiver à vista, está no menu de três pontos.'), li('Escolha ', b('Adicionar à Tela de Início'), ' e confirme em ', b('Adicionar'), '.'), li('Abra pelo ícone novo', o.codigo ? ' e entre com o código ' : '.', o.codigo ? b(o.codigo) : '', o.codigo ? '.' : '')),
      X('p', { textContent: 'Faça isso antes de começar: o que está salvo no navegador não passa para o ícone.', style: 'margin:0 0 12px;opacity:.8;font-size:15px' }), ok);
    const g = X('div', { id: 'cheiaG', style: 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:calc(12px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));background:#000c' }, cx); g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.onclick = e => { if (e.target === g) fecha(); }; d.body.append(g); ok.focus({ preventScroll: true }); }
  const rotulo = () => el() ? 'Sair da tela cheia' : modo() === 'guia' ? `Tela cheia no ${ipad ? 'iPad' : 'iPhone'}` : 'Tela cheia';
  return { modo, ativa: () => !!el(), entra, sai, deita, alterna, auto, autoToque, acorda, guia, rotulo, ios, get recusou() { return recusou; } };
})();
