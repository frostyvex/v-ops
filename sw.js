/* V-OPS 4.136.0 · Service worker de produção.
   Service worker: deixa o painel funcionar sem internet.
   Estratégia: tenta a internet primeiro (pega a versão nova); se estiver offline, usa a cópia guardada.
   Para forçar atualização em todos os aparelhos, troque o número SÓ em versao.js (único lugar da versão). */
importScripts('versao.js?v=4.136.0');
const VERSAO = 'v-ops-' + self.VOPS_VERSAO;
const CACHE = 'vops-prod-' + VERSAO; // Cache da aplicação operacional (isolado do Beta)
const ARQUIVOS = ['./', './index.html', './versao.js', './preposto.js', './vops-empresas.js', './vops-visita.js', './vops-diagnostics.js', './v-drops.js', './desembarque-imagem.js', './planilha-operacional.js', './vops-programacao.js', './vops-manifesto-xml.js', './vops-listas.js', './vops-correio.js', './vops-nomes.js', './vops-aero.js', './vops-tempo.js', './vops-texto.js', './vops-cadastro.js', './vops-busca.js', './vops-dashboard.js', './vops-uso.js', './vops-perfil.js', './vops-contas.js', './vops-instalar.js', './vops-pendencias.js', './vops-avisos.js', './vops-folha.js', './folha-modelo.json', './vops-testes.js', './vops-ponto.js', './vops-cloud.js', './firebase-config.js', './manifest.webmanifest', './manifest-pc.webmanifest', './assistant/vops-assistant.user.js', './splash-poster.jpg', './splash-bg.jpg', './apple-touch-icon-v2.png', './favicon-64-v2.png', './icon-192-v2.png', './icon-512-v2.png', './icon-maskable-192-v2.png', './icon-maskable-512-v2.png', './vendor/pdfjs/pdf.min.mjs', './vendor/pdfjs/pdf.worker.min.mjs'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('vops-prod-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
  renovaAntigas();   /* fora do waitUntil: enquanto a ativação não termina, as páginas ficam esperando */
});
/* Aba aberta numa versão velha continua rodando o código velho até recarregar. Da 4.108.0 em diante a página responde
   e se atualiza sozinha na hora certa (vops-pendencias.js). Quem não responde é mais antiga: recarrega aqui.
   Recarregar não mexe no que está salvo nem na fila de envio, que ficam no localStorage. */
async function renovaAntigas() {
  const L = await self.clients.matchAll({ type: 'window' });
  await Promise.all(L.map(c => new Promise(fim => {
    const k = new MessageChannel(), t = setTimeout(async () => { try { await c.navigate(c.url); } catch (x) {} fim(); }, 8000);
    k.port1.onmessage = () => { clearTimeout(t); fim(); };
    c.postMessage({ vopsVersao: 1 }, [k.port2]);
  })));
}
/* PDF vindo do menu Compartilhar do celular (share_target do manifest). Fica só neste aparelho, numa caixa à parte,
   até o index.html abrir o Novo voo; lá ele é lido e apagado na hora. Nada vai para a internet. */
const CAIXA = 'vops-compartilhado';
async function recebePdf(r) {
  let volta = './?compartilhado=erro';
  try {
    const fs = (await r.formData()).getAll('pdf').filter(f => f && typeof f !== 'string');
    if (fs.length) {
      const c = await caches.open(CAIXA);
      await c.put('./pdf-compartilhado', new Response(fs[0], { headers: { 'Content-Type': fs[0].type || 'application/pdf', 'X-Nome': encodeURIComponent(fs[0].name || 'manifesto.pdf'), 'X-Total': String(fs.length) } }));
      volta = './?compartilhado=1';
    }
  } catch (x) {}
  return Response.redirect(new URL(volta, self.registration.scope).href, 303);
}
/* Aviso mandado pelo script do Google com o V-OPS fechado. O navegador exige mostrar algo a cada envio, mesmo se o texto não vier. */
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json() || {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(String(m.h || 'Há um aviso no V-OPS'), {
    body: String(m.x || (m.h ? '' : 'Toque para ver.')), tag: String(m.i || 'vops'), icon: 'icon-192-v2.png', badge: 'favicon-64-v2.png', lang: 'pt-BR', data: { v: m.v || '', a: m.a || '' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {}, v = /^[0-9A-Za-z][\w-]{0,79}$/.test(d.v || '') ? d.v : '';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(L => {
    const c = L.filter(x => x.url.split(/[?#]/)[0].replace(/index\.html$/, '') === self.registration.scope)[0];
    if (c) { if (v) c.postMessage({ vopsAviso: v, aba: d.a }); return c.focus(); }
    return self.clients.openWindow('./' + (v ? '?aviso=' + encodeURIComponent(v) + '&aba=' + (d.a === 'md' ? 'md' : 'st') : ''));
  }));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method === 'POST' && r.url === new URL('./compartilhar', self.registration.scope).href) { e.respondWith(recebePdf(r)); return; }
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
  /* A página e os módulos sem ?v= conferem com o site a cada abertura. Sem isso o navegador reaproveita por 10 minutos:
     no Firefox, versao.js já era a nova e a página ainda a antiga. Se nada mudou, a resposta é vazia e rápida. */
  const confere = r.mode === 'navigate' || (!u.search && /\.(js|html|webmanifest)$/i.test(u.pathname));
  e.respondWith(
    (confere ? fetch(r, { cache: 'no-cache' }) : fetch(r))
      .then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
  );
});
