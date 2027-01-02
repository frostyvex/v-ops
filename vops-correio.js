/* V-OPS · Manifestos do e-mail: recebe do script do webmail (assistant/vops-email-manifestos.user.js) ou do Gmail do V-OPS
   (apps-script-manifestos.gs) e põe no voo certo sozinho.
   Só mexe em voo que já existe, não finalizado, com o mesmo número de atendimento e a mesma data. Nunca cria voo.
   Vale a regra do manifesto novo (VOPSProgramacao.juntar): o impresso por último ganha, e o que a pessoa editou não muda.
   O que mudou fica escrito no voo (S.cx) até a pessoa tocar em "Entendi". */
(function (root) {
  'use strict';
  var DOC = document, no = DOC.createElement('div'), lote = [], doGoogle = [], feito = {}, espera = 0;
  no.id = 'vops-correio'; no.hidden = true; DOC.documentElement.appendChild(no);
  function J(v) { try { return JSON.parse(v); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function versao() { return no.getAttribute('data-script') || ''; }
  function estado() { return J(no.getAttribute('data-estado')) || {}; }
  function digitando() { var a = DOC.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || !!DOC.querySelector('dialog[open]'); }
  /* eslint-disable no-undef */
  /* Voos de ontem em diante, confirmados e não finalizados. */
  function abertos() {
    var voos = [], hoje = new Date(Date.now() - 864e5), lim = hoje.getFullYear() + '-' + ('0' + (hoje.getMonth() + 1)).slice(-2) + '-' + ('0' + hoje.getDate()).slice(-2);
    IX().forEach(function (x) {
      if (x.f || x.z || x.d && x.d < lim) return; var s = x.id === ID ? S : J(localStorage.getItem('loc6_' + x.id));
      if (s && s.m && s.ok && !s.fin && !s.ex && !s.free && !s.fl) voos.push({ id: x.id, s: s });
    });
    return voos;
  }
  function confere() {
    var X = root.VOPSManifestoXml, B = root.vopsBridge; if (!lote.length && !doGoogle.length || !X || !B || !root.VOPSProgramacao) return 0;
    var voos = abertos(), n = 0;
    X.junta(lote.concat(doGoogle), voos).pares.forEach(function (p) {
      var s = voos.filter(function (v) { return v.id === p.id; })[0].s, k = p.id + (/<DataImpressao>([^<]*)/.exec(p.t) || [])[1]; if (feito[k]) return;
      var x = X.ler(p.t, FP, CIAS, T, s.m.unit); if (x.erro || x.m.date !== s.m.date || !x.ida.length && !x.ret.length) { feito[k] = 1; return; }
      if (p.id === ID && digitando()) return;   /* espera a pessoa terminar */
      x.ida.concat(x.ret).forEach(function (q) { q.e = cleanE(q.e); applyPM(q); });
      var vazio = !(s.ida || []).length && !(s.ret || []).length, r = X.completa(s, x, VOPSProgramacao.juntar), al = r.al || [];
      feito[k] = 1; var jt = r.jt || {}; delete r.jt; r.al = s.al || [];
      if (JSON.stringify([r.m, r.ida, r.ret]) === JSON.stringify([s.m, s.ida, s.ret])) return;   /* impresso de novo sem mudança: não grava à toa */
      if (!vazio && jt.sai && jt.sai.length) al.unshift('Saiu: ' + jt.sai.join(', ') + '.');
      if (!vazio && jt.novos && jt.novos.length) al.unshift('Entrou: ' + jt.novos.join(', ') + '.');
      if (vazio) al = ['Lista recebida: ' + x.ida.length + ' na ida e ' + x.ret.length + ' no retorno.'].concat(al);
      r.cx = { mx: x.mx, al: al.slice(0, 12).map(function (a) { return String(a).slice(0, 400); }) };
      var oS = S, oI = ID; try { ID = p.id; S = r; save(); } finally { if (p.id !== oI) { S = oS; ID = oI; } }
      n++; if (p.id === ID) app();
      toast('Manifesto novo do e-mail no voo ' + (r.m.unit || '') + ' ' + (r.m.etd || ''));
    });
    return n;
  }
  function cartao() {
    var c = S && S.cx; if (!c || !Array.isArray(c.al)) return ''; var q = root.VOPSManifestoXml.quando(String(c.mx || ''));
    return '<div class="cd" id="cx-av" role="status"><b>Manifesto novo do e-mail' + (q ? ' · impresso ' + esc(q) : '') + '</b><ul style="margin:8px 0 0;padding-left:20px">' + c.al.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul><button style="margin-top:10px" onclick="VOPSCorreio.entendi()">Entendi</button></div>';
  }
  function entendi() { if (!S || !S.cx) return; delete S.cx; save(); var e = DOC.getElementById('cx-av'); if (e) e.remove(); }
  /* eslint-enable no-undef */

  /* ── Pelo Gmail do V-OPS (apps-script-manifestos.gs): funciona em qualquer aparelho, com o computador desligado ──
     Pede ao script só os voos abertos da pessoa. Sem voo aberto ou com a tela escondida, não pede nada. */
  var K_LINK = 'vops_correio_link', g = { em: 0, erro: '', lido: 0, n: 0, ruins: 0 }, pedindo = null;
  function link() { var l = ''; try { l = localStorage.getItem(K_LINK) || ''; } catch (e) {} return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\?k=\w{16,}$/.test(l) ? l : ''; }
  function busca(ja) {
    var l = link(); if (!l) { doGoogle = []; g = { em: 0, erro: '', lido: 0, n: 0 }; pinta(); return Promise.resolve(false); }
    if (pedindo) return pedindo; if (!ja && (DOC.hidden || Date.now() - g.em < 170000)) return Promise.resolve(false);
    var nu = {}; abertos().forEach(function (v) { var n = String(v.s.m.atend || '').replace(/^0+/, ''); if (/^\d{6,12}$/.test(n)) nu[n] = 1; }); nu = Object.keys(nu).slice(0, 60); if (!ja && !nu.length) return Promise.resolve(false);
    g.em = Date.now();
    pedindo = fetch(l + '&v=' + nu.join(','), { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { return r.json(); }).then(function (j) {
      if (link() !== l) return false;
      if (!j || !j.ok) { g.erro = j && j.err === 'link' ? 'O script recusou a chave. No Google, execute "minhaChave" e cole a chave de novo.' : 'O script deu erro.'; return false; }
      g.erro = j.erro ? 'O script não conseguiu ler a caixa: ' + String(j.erro).slice(0, 160) : ''; g.lido = Number(j.lido) || 0; g.n = Number(j.n) || 0; g.ruins = Number(j.ruins) || 0;
      doGoogle = (Array.isArray(j.L) ? j.L : []).filter(function (t) { return typeof t === 'string'; }).map(root.VOPSManifestoXml.semDoc); confere(); return !g.erro;
    }).catch(function () { g.erro = root.navigator.onLine === false ? 'Sem internet.' : 'O script não respondeu. Confira se ele foi implantado para "Qualquer pessoa".'; return false; }).then(function (r) { pedindo = null; pinta(); return r; });
    return pedindo;
  }
  function sitGoogle() {
    if (!link()) return 'Desligado.'; if (g.erro) return g.erro; if (!g.lido) return g.em ? 'O script ainda não leu a caixa. No Google, execute "instalar".' : 'Ligado.';
    if (Date.now() - g.lido > 18e5) return 'O script parou de ler às ' + hora(g.lido) + '. No Google, execute "instalar" de novo.';
    return 'Recebendo. Caixa lida às ' + hora(g.lido) + ', ' + g.n + (g.n === 1 ? ' voo guardado.' : ' voos guardados.') + (g.ruins ? ' ' + g.ruins + (g.ruins === 1 ? ' e-mail veio' : ' e-mails vieram') + ' com o XML quebrado nos últimos dias: confira pelo PDF.' : '');
  }
  function pinta() { var e = DOC.getElementById('cor-sit'); if (e) e.textContent = sitGoogle(); }
  function cartaoGoogle() {
    var l = link().split('?k=');
    return '<div class="cd"><b>E-mail do V-OPS</b><p class="sm" style="margin-top:6px">Os manifestos encaminhados para o Gmail do V-OPS entram sozinhos nos seus voos, em todos os seus aparelhos. Precisa do ok da empresa. Este link é só seu: não passe para ninguém.</p><div id="cor-sit" class="sm" role="status" style="margin:8px 0">' + esc(sitGoogle()) + '</div><label class="sm" for="cor-link">URL do App da Web</label><input id="cor-link" type="text" autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" value="' + esc(l[0]) + '"><label class="sm" for="cor-chave">Chave do script</label><input id="cor-chave" type="password" autocomplete="off" placeholder="Aparece no Google ao executar instalar" value="' + esc(l[1] || '') + '"><div class="row" style="margin-top:8px"><button class="p" onclick="VOPSCorreio.salva()">Salvar e testar</button><a href="https://github.com/frostyvex/v-ops/blob/site/apps-script-manifestos.gs" target="_blank" rel="noopener noreferrer">Ver o script</a></div></div>';
  }
  function salva() {
    var u = DOC.getElementById('cor-link').value.trim(), p = u.split('?k='), k = p[1] || DOC.getElementById('cor-chave').value.trim(), e = DOC.getElementById('cor-sit'), v = u ? p[0] + '?k=' + k : '';
    if (/\/dev$/.test(p[0])) { e.textContent = 'Esse é o URL de teste. Use o que termina em /exec.'; return Promise.resolve(false); }
    if (v && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\?k=\w{16,}$/.test(v)) { e.textContent = /\/exec$/.test(p[0]) ? 'Falta a chave do script.' : 'O link precisa começar com https://script.google.com/macros/s/ e terminar em /exec.'; return Promise.resolve(false); }
    try { localStorage.setItem(K_LINK, v); } catch (x) { e.textContent = 'Não foi possível salvar neste aparelho.'; return Promise.resolve(false); }
    if (v) e.textContent = 'Conferindo…'; return busca(true);
  }
  DOC.addEventListener('visibilitychange', function () { if (!DOC.hidden) busca(); });
  setTimeout(busca, 4000);
  function hora(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function situacao() {
    if (!versao()) return ''; var e = estado();
    if (!e.em) return 'Falta abrir o webmail da empresa neste navegador e entrar na conta.';
    if (e.fora) return 'O webmail pediu para entrar de novo. Entre na conta para voltar a receber.';
    if (Date.now() - (e.ok || 0) > 9e5) return 'Parado' + (e.ok ? ' desde ' + hora(e.ok) : '') + '. Abra o webmail neste navegador para voltar a receber.';
    return 'Recebendo. Última conferência às ' + hora(e.ok) + '.';
  }
  function chega() { clearTimeout(espera); espera = setTimeout(confere, 200); }
  new MutationObserver(function (L) {
    L.forEach(function (m) { if (m.attributeName === 'data-lote') { var v = J(no.getAttribute('data-lote')); lote = Array.isArray(v) ? v.filter(function (t) { return typeof t === 'string'; }).map(root.VOPSManifestoXml.semDoc) : []; } });
    var s = DOC.getElementById('eml-sit'); if (s) s.textContent = situacao(); chega();
  }).observe(no, { attributes: true, attributeFilter: ['data-lote', 'data-estado', 'data-script'] });
  setInterval(function () { busca(); confere(); }, 15000);   /* voo criado depois que o manifesto chegou, aqui ou em outro aparelho */
  root.VOPSCorreio = { busca: busca, cartaoGoogle: cartaoGoogle, salva: salva, confere: confere, cartao: cartao, entendi: entendi, situacao: situacao, versao: versao, fora: function () { return !!versao() && !!estado().fora; } };
})(window);
