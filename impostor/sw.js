// Guarda o jogo no aparelho para funcionar sem internet. Mudou qualquer arquivo? Aumente V, senão quem já tem o jogo fica na versão velha.
const V = "impostor-1", ARQ = ["./", "estilo.css", "palavras.js", "regras.js", "app.js", "letra.woff2", "icone.png", "app.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(ARQ.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
// os outros jogos do site dividem o mesmo armário: só apaga o que é deste
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("impostor-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => { if (e.request.method === "GET" && e.request.url.startsWith(self.registration.scope)) e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
