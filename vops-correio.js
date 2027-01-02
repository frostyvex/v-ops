/* V-OPS · Manifestos do e-mail: recebe do script do webmail (assistant/vops-email-manifestos.user.js) e põe no voo certo sozinho.
   Só mexe em voo que já existe, não finalizado, com o mesmo número de atendimento e a mesma data. Nunca cria voo.
   Vale a regra do manifesto novo (VOPSProgramacao.juntar): o impresso por último ganha, e o que a pessoa editou não muda.
   O que mudou fica escrito no voo (S.cx) até a pessoa tocar em "Entendi". */
(function (root) {
  'use strict';
  var DOC = document, no = DOC.createElement('div'), lote = [], feito = {}, espera = 0;
  no.id = 'vops-correio'; no.hidden = true; DOC.documentElement.appendChild(no);
  function J(v) { try { return JSON.parse(v); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function versao() { return no.getAttribute('data-script') || ''; }
  function estado() { return J(no.getAttribute('data-estado')) || {}; }
  function digitando() { var a = DOC.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || !!DOC.querySelector('dialog[open]'); }
  /* eslint-disable no-undef */
  function confere() {
    var X = root.VOPSManifestoXml, B = root.vopsBridge; if (!lote.length || !X || !B || !root.VOPSProgramacao) return 0;
    var voos = [], n = 0, hoje = new Date(Date.now() - 864e5), lim = hoje.getFullYear() + '-' + ('0' + (hoje.getMonth() + 1)).slice(-2) + '-' + ('0' + hoje.getDate()).slice(-2);
    IX().forEach(function (x) {
      if (x.f || x.z || x.d && x.d < lim) return; var s = x.id === ID ? S : J(localStorage.getItem('loc6_' + x.id));
      if (s && s.m && s.ok && !s.fin && !s.ex && !s.free && !s.fl) voos.push({ id: x.id, s: s });
    });
    X.junta(lote, voos).pares.forEach(function (p) {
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
  setInterval(confere, 15000);   /* voo criado depois que o manifesto chegou, aqui ou em outro aparelho */
  root.VOPSCorreio = { confere: confere, cartao: cartao, entendi: entendi, situacao: situacao, versao: versao, fora: function () { return !!versao() && !!estado().fora; } };
})(window);
