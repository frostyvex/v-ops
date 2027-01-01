/* V-OPS 4.46.0 · Service worker de produção.
   Service worker: deixa o painel funcionar sem internet.
   Estratégia: tenta a internet primeiro (pega a versão nova); se estiver offline, usa a cópia guardada.
   Para forçar atualização em todos os aparelhos, troque o número SÓ em versao.js (único lugar da versão). */
importScripts('versao.js?v=4.46.0');
const VERSAO = 'v-ops-' + self.VOPS_VERSAO;
const CACHE = 'vops-prod-' + VERSAO; // Cache da aplicação operacional (isolado do Beta)
const ARQUIVOS = ['./', './index.html', './versao.js', './preposto.js', './vops-empresas.js', './vops-diagnostics.js', './v-drops.js', './desembarque-imagem.js', './planilha-operacional.js', './vops-programacao.js', './vops-aero.js', './vops-cadastro.js', './vops-dashboard.js', './vops-uso.js', './vops-contas.js', './vops-cloud.js', './firebase-config.js', './manifest.webmanifest', './assistant/vops-assistant.user.js', './splash-poster.jpg', './splash-bg.jpg', './apple-touch-icon-v2.png', './favicon-64-v2.png', './icon-192-v2.png', './icon-512-v2.png', './icon-maskable-192-v2.png', './icon-maskable-512-v2.png', './vendor/pdfjs/pdf.min.mjs', './vendor/pdfjs/pdf.worker.min.mjs'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('vops-prod-') && k !== CACHE).map(k => caches.delete(k))))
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
  /* Link do Assistant: se o service worker responder, o Tampermonkey não vê a abertura e a pessoa cai na tela de código. */
  if (r.mode === 'navigate' && /\.user\.js$/i.test(u.pathname)) return;
  if (/\.mp4$/i.test(u.pathname)) return; // vídeo de abertura: o navegador cuida (pedidos Range); sem rede, aparece a imagem do 1º quadro
  e.respondWith(
    fetch(r)
      .then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
  );
});
