/* Service worker: deixa o painel funcionar sem internet.
   Estratégia: tenta a internet primeiro (pega a versão nova); se estiver offline, usa a cópia guardada.
   Para forçar atualização em todos os aparelhos, troque o número em VERSAO ao publicar uma versão nova. */
const VERSAO = 'v-ops-1.4.0-r2';
const CACHE = 'vops-' + VERSAO;
const ARQUIVOS = ['./', './index.html', './vops-cloud.js', './firebase-config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-64.png', './vendor/pdfjs/pdf.min.mjs', './vendor/pdfjs/pdf.worker.min.mjs'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  /* SDK do Firebase (gstatic): guarda a cópia para o app abrir offline depois da primeira visita. */
  if (u.hostname === 'www.gstatic.com' && u.pathname.indexOf('/firebasejs/') === 0) {
    e.respondWith(
      caches.match(r).then(m => m || fetch(r).then(res => {
        const c = res.clone();
        caches.open(CACHE).then(x => x.put(r, c));
        return res;
      }))
    );
    return;
  }

  if (u.origin !== location.origin) return; // não mexe no Google/WhatsApp
  e.respondWith(
    fetch(r)
      .then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
  );
});
