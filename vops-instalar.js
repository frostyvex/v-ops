/* V-OPS 4.87.0 · Caminho único para instalar ou atualizar um script (.user.js): vai direto à tela do Tampermonkey.
   No Firefox, abrir o .user.js como página falha quando o Tampermonkey está adormecido (comum no celular e no tablet): aparece o código do script.
   Por isso a página nunca é aberta: o endereço desta aba vira o do script por um instante, o Tampermonkey percebe e abre a tela dele.
   Aberto pelo ícone da tela inicial, o Firefox põe essa tela na janela normal dele e não deixa o V-OPS trocar de janela; aí explicamos onde ela está.
   Isso só é preciso para instalar: depois, o script se atualiza sozinho (renova, no fim deste arquivo, e a CASCA nos scripts).
   Nunca usar window.open ou location para um .user.js. Links <a href="….user.js"> já passam por aqui. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSInstalar = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var DOC = root && root.document, andando = false;
  function ehScript(u) { return /\.user\.js$/i.test(String(u || '').split(/[?#]/)[0]); }
  /* A troca de endereço só serve no Firefox e para arquivo do próprio site. Nos outros navegadores o link normal funciona. */
  function direto(ua, u, origem) { return /Firefox\//i.test(ua) && ehScript(u) && new URL(u).origin === origem; }
  function novo(a, b) { var x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number); for (var i = 0; i < 3; i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; }
  var puro = { ehScript: ehScript, direto: direto };
  if (!root || !DOC) return puro;

  function icone() { return ['standalone', 'fullscreen', 'minimal-ui'].some(function (m) { return root.matchMedia('(display-mode: ' + m + ')').matches; }); }
  function avisa(u, app) {
    var d = DOC.getElementById('vops-instalar'); if (d) d.remove();
    d = DOC.createElement('dialog'); d.id = 'vops-instalar'; d.setAttribute('aria-labelledby', 'vops-instalar-t');
    d.style.cssText = 'box-sizing:border-box;width:min(92vw,420px);padding:18px;border:1px solid var(--bi);border-radius:16px;background:var(--sf);color:var(--tx);font:400 16px/1.45 system-ui';
    d.innerHTML = app
      ? '<h3 id="vops-instalar-t" style="margin:0 0 8px">Falta um toque no Firefox</h3><p style="margin:0">A tela do Tampermonkey abriu no Firefox, não aqui no V-OPS do ícone. É só desta vez: depois o V-OPS atualiza o script sozinho.</p><ol style="padding-left:22px;margin:10px 0"><li>Abra o <b>Firefox</b> pelo ícone dele.</li><li>A tela já está aberta, na última aba. Toque em <b>Atualizar</b> ou <b>Instalar</b>.</li><li>Volte aqui e toque em <b>Já confirmei</b>.</li></ol>'
      : '<h3 id="vops-instalar-t" style="margin:0 0 8px">A tela do Tampermonkey não abriu?</h3><p style="margin:0 0 10px">Veja se ela está em outra aba. Se não estiver, confira se o Tampermonkey está instalado e ligado neste Firefox e tente de novo.</p>';
    var bt = function (t, p, f) { var b = DOC.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'display:block;box-sizing:border-box;width:100%;margin-top:8px;padding:13px;border-radius:12px;font:600 15px system-ui;' + (p ? 'border:0;background:#5426A8;color:#fff' : 'background:var(--sf);color:var(--tx);border:1px solid var(--bi)'); b.onclick = function () { d.close(); d.remove(); if (f) f(); }; d.appendChild(b); };
    bt('Já confirmei', true, function () { if (typeof root.vopsRecarregar === 'function') root.vopsRecarregar(); else root.location.reload(); });
    bt('Tentar de novo', false, function () { abrir(u); });
    bt('Fechar', false);
    DOC.body.appendChild(d); d.showModal();
  }
  function abrir(url) {
    var u = new URL(url, DOC.baseURI).href;
    if (!direto(root.navigator.userAgent, u, root.location.origin)) { root.open(u, '_blank', 'noopener'); return; }
    if (andando) return; andando = true;
    var antes = root.location.href, H = root.history, saiu = DOC.hidden, app = icone(), marca = function () { if (DOC.hidden) saiu = true; };
    DOC.addEventListener('visibilitychange', marca);
    H.replaceState(H.state, '', u);
    setTimeout(function () { if (root.location.href === u) H.replaceState(H.state, '', antes); }, 150);
    setTimeout(function () { andando = false; DOC.removeEventListener('visibilitychange', marca); if (app || !saiu) avisa(u, app); }, app ? 700 : 3000);
  }
  /* Vale para todo link de script, de qualquer tela, inclusive as que ainda vão ser criadas. */
  DOC.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || !direto(root.navigator.userAgent, a.href, root.location.origin)) return;
    e.preventDefault(); abrir(a.href);
  }, true);
  /* Scripts com casca (V-Drops 0.3.16 e Petrobras 1.2.0 em diante) se atualizam sozinhos. A casca escreve aqui a versão que vai rodar e, a pedido, busca a nova. */
  function guardada(nome) { return DOC.documentElement.getAttribute('data-nucleo-' + nome) || ''; }
  function versao(nome, rodando) { var g = guardada(nome); return rodando && g && novo(g, rodando) ? g : rodando || ''; }
  var pedidos = {};
  /* Devolve true se o script já está, ou ficou, na versão publicada. Falso: script antigo sem casca, sem internet ou mudança que exige instalar de novo. */
  function renova(nome, pub) {
    if (!pub || !guardada(nome)) return Promise.resolve(false);
    if (!novo(pub, guardada(nome))) return Promise.resolve(true);
    var k = nome + pub; if (pedidos[k]) return pedidos[k];
    return pedidos[k] = new Promise(function (fim) {
      var H = DOC.documentElement, ate = Date.now() + 7000; H.setAttribute('data-nucleo-pede', String(Date.now()));
      (function olha() { var ok = !novo(pub, guardada(nome)); if (ok || Date.now() > ate) { setTimeout(function () { delete pedidos[k]; }, ok ? 0 : 60000); return fim(ok); } setTimeout(olha, 150); })();
    });
  }
  /* Botão que leva do ícone da tela de início do iPhone para o Safari, onde os scripts rodam. Um link comum abriria dentro do próprio ícone. */
  puro.safari = function () {
    return '<a href="x-safari-' + root.location.origin + root.location.pathname + '" style="display:inline-block;box-sizing:border-box;padding:12px 18px;border-radius:12px;background:#5426A8;color:#fff;font:600 15px system-ui;text-align:center;text-decoration:none">Abrir no Safari</a>';
  };
  /* V-OPS aberto pelo ícone no Firefox: link com target=_blank abre uma janela à parte, que o Firefox não deixa o site fechar (CustomTabWindowFeature
     ignora o pedido), e "Voltar" abriria um segundo V-OPS dentro dela. Por isso, ali, o Teams e a Petrobras abrem nesta mesma janela. */
  puro.mesmaJanela = function () { return /Firefox\//i.test(root.navigator.userAgent) && icone(); };
  puro.abrir = abrir; puro.versao = versao; puro.renova = renova;
  return puro;
});
