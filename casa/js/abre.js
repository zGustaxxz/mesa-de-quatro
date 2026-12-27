// Antes de tudo: se o navegador for antigo demais, ou o jogo não chegar inteiro, avisa em vez de ficar parado em 0%.
(function () {
  var pronto = function () { return !!window.CQR; }, falhou = 0;
  function diz(t, b) { var m = document.getElementById('mbody'), p, a; if (!m || pronto() || falhou) return; falhou = 1; m.textContent = ''; p = document.createElement('p'); p.className = 'err'; p.textContent = t; m.appendChild(p); if (b) { a = document.createElement('button'); a.className = 'btn main'; a.textContent = 'Tentar de novo'; a.onclick = function () { location.reload(); }; m.appendChild(a); } a = document.createElement('a'); a.className = 'btn'; a.href = '../'; a.textContent = 'Voltar ao Mesa Cheia'; m.appendChild(a); }
  var velho = 'Este navegador é antigo demais para o jogo. Atualize o aparelho ou abra no Chrome, Edge, Firefox ou Safari mais novo. No iPhone e no iPad, precisa do iOS 15.', s = document.createElement('script');
  if (!('noModule' in s) || !window.WebGL2RenderingContext || !window.crypto || !crypto.subtle || !window.Promise) return document.addEventListener('DOMContentLoaded', function () { diz(velho); });
  window.addEventListener('error', function (e) { if (pronto()) return; if (e.error instanceof SyntaxError || /SyntaxError/.test(e.message || '')) diz(velho); else if (e.target && e.target.tagName === 'SCRIPT') diz('O jogo não chegou inteiro. Verifique a internet.', 1); }, true);
  setTimeout(function () { diz('Está demorando para chegar. A internet pode estar lenta.', 1); }, 45000);
})();
