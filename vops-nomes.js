/* V-OPS · Lista para colegas: quem está aprovado por um administrador, de qualquer empresa, vê só dois nomes de cada passageiro
   da ida dos voos de hoje, para orientar quem chega ao aeroporto. Nunca cargo, empresa, telefone, documento ou nome do meio.
   O corte é feito aqui, antes de gravar, e a regra do Firestore (/listas) recusa o que não estiver cortado.
   Desligado até um administrador ligar. Um documento por dia, lido só quando alguém abre um voo ou busca: não fica escutando. */
(function (root, factory) {
  var api = factory(root);
  if (root) root.VOPSNomes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var DOC = root && root.document, MEIO = { DE: 1, DA: 1, DO: 1, DAS: 1, DOS: 1, E: 1, DI: 1, DEL: 1, VAN: 1, VON: 1 }, FIM = { JUNIOR: 1, JR: 1, FILHO: 1, NETO: 1, SOBRINHO: 1, SEGUNDO: 1 };
  var VALE = 120000;   /* a mesma leitura serve por 2 minutos */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  /* Primeiro e último nome, sem acento. Número some: um documento escrito no campo do nome não passa. */
  function curto(n) {
    var p = String(n || '').normalize('NFD').replace(/[\u0300-\u036f'’`´]/g, '').toUpperCase().replace(/[^A-Z]+/g, ' ').trim().split(' ').filter(function (x) { return x && !MEIO[x]; });
    while (p.length > 2 && FIM[p[p.length - 1]]) p.pop();
    return (p.length > 1 ? [p[0], p[p.length - 1]] : p).map(function (x) { return x.slice(0, 20); }).join(' ');
  }
  function p2(n) { return String(n).padStart(2, '0'); }
  function dia(k) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + (k || 0)); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function numero(a) { var n = String(a || '').trim().replace(/^0+/, ''); return /^\d{6,12}$/.test(n) ? n : ''; }
  /* O que vai para a nuvem de um voo; null quando o voo não entra (treino, livre, finalizado, sem número, dia passado ou longe). */
  function entrada(s) {
    var m = s && s.m, d = m && /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(m.date || '').trim()), num = m && numero(m.atend);
    if (!d || !num || !s.ok || s.fin || s.ex || s.free || s.fl || s.tr) return null;
    d = d[3] + '-' + d[2] + '-' + d[1]; if (d < dia() || d > dia(2)) return null;
    return { dia: d, num: num, v: { un: String(m.unit || '').slice(0, 20), etd: /^\d{2}:\d{2}$/.test(m.etd || '') ? m.etd : '', base: /^S[A-Z]{3}$/.test(m.sai || '') ? m.sai : '', ida: (s.ida || []).map(function (p) { return curto(p && p.n); }).filter(Boolean).sort().slice(0, 60) } };
  }

  /* ── envio: só voos da própria pessoa, só quando a lista muda ── */
  function N() { try { return root.VOPSCloud.nomes; } catch (e) { return null; } }
  function J(k) { try { return JSON.parse(root.localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function grava(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem espaço: manda de novo na próxima */ } }
  var indo = false;
  function envia() {
    var C = N(), e = C && C.estado(); if (!e || !e.ligado || !e.envia || indo || root.navigator.onLine === false) return Promise.resolve(0);
    var K = 'loc6u_' + e.uid + '_nm', ja = J(K) || {}, L = [], ix = J('loc6i');
    Object.keys(ja).forEach(function (k) { if (k.slice(0, 10) < dia()) delete ja[k]; });
    (Array.isArray(ix) ? ix : []).forEach(function (x) {
      if (!x || !x.id || x.f || x.z || x.d && (x.d < dia() || x.d > dia(2))) return;
      var n = entrada(J('loc6_' + x.id)); if (!n) return;
      n.k = n.dia + '|' + n.num; n.t = JSON.stringify(n.v); if (ja[n.k] !== n.t && (n.v.ida.length || ja[n.k])) L.push(n);   /* lista esvaziada também vai, para apagar os nomes */
    });
    if (!L.length) return Promise.resolve(0);
    indo = true; var ok = 0;
    return L.reduce(function (p, n) {
      return p.then(function () { return C.enviar(n.dia, n.num, n.v); }).then(function () { ok++; ja[n.k] = n.t; grava(K, ja); });
    }, Promise.resolve()).catch(function () { /* sem internet, limite ou regra: tenta de novo depois */ }).then(function () {
      indo = false; if (!ok) return 0; L0.at = 0;
      if (J(K + 'l') === dia()) return ok;
      return C.limpar([-5, -4, -3, -2, -1].map(dia)).then(function () { grava(K + 'l', dia()); return ok; }, function () { return ok; });
    });
  }

  /* ── leitura ── */
  var L0 = { at: 0, dia: '', uid: '', lista: [], vindo: null };
  function pode() { var C = N(), e = C && C.estado(); return !!(e && e.ligado && e.le); }
  function limpa(d) {
    var o = d && d.voos, hj = dia(); if (!o || typeof o !== 'object') return [];
    return Object.keys(o).filter(function (k) { return numero(k) && o[k] && Array.isArray(o[k].ida) && o[k].ida.length; }).map(function (k) {
      var v = o[k]; return { base: String(v.base || ''), dia: hj, num: k, unit: String(v.un || ''), etd: String(v.etd || ''), ida: v.ida.map(curto).filter(Boolean), ret: [] };
    });
  }
  /* Traz a lista de hoje. Devolve o mesmo array enquanto nada mudar. */
  function puxar() {
    if (!pode()) { if (L0.lista.length) L0 = { at: 0, dia: '', uid: '', lista: [], vindo: null }; return Promise.resolve(L0.lista); }
    var hj = dia(), u = N().estado().uid; if (L0.dia === hj && L0.uid === u && Date.now() - L0.at < VALE) return Promise.resolve(L0.lista);
    if (L0.vindo) return L0.vindo;
    var eu = L0; return (L0.vindo = N().ler(hj).then(function (d) {
      var n = limpa(d); eu.vindo = null; if (L0 !== eu || !pode() || N().estado().uid !== u) return [];
      if (L0.dia !== hj || L0.uid !== u || JSON.stringify(n) !== JSON.stringify(L0.lista)) L0.lista = n;
      L0.at = Date.now(); L0.dia = hj; L0.uid = u; return L0.lista;
    }, function (e) { eu.vindo = null; throw e; }));
  }
  function lidos() { if (!pode() || L0.dia !== dia() || L0.uid !== N().estado().uid) return VAZIO; return L0.lista; }
  var VAZIO = [];
  /* Cartão da janela "Abrir" do Dashboard. Vazio quando a pessoa não pode ver ou o voo não é de hoje. */
  function poe(antes, num, d) {
    num = numero(num); if (!antes || !num || d !== dia() || !pode()) return Promise.resolve(false);
    var c = DOC.createElement('section'); c.className = 'card pad'; c.id = 'vod-nm'; c.innerHTML = '<h3>Passageiros da ida</h3><div class="mut" role="status">Buscando a lista…</div>'; antes.insertAdjacentElement('afterend', c);
    return puxar().then(function (L) { var v = L.filter(function (x) { return x.num === num; })[0]; c.innerHTML = lista(v && v.ida); return true; }, function () { c.innerHTML = '<h3>Passageiros da ida</h3><div class="mut">Não consegui buscar a lista agora. Feche e abra de novo.</div>'; return false; });
  }
  function lista(ida) {
    if (!ida || !ida.length) return '<h3>Passageiros da ida</h3><div class="mut">Ainda não recebi a lista deste voo. Isso não quer dizer que a pessoa não está manifestada: confirme com a companhia.</div>';
    var n = {}; ida.forEach(function (x) { n[x] = (n[x] || 0) + 1; });
    return '<h3>Passageiros da ida (' + ida.length + ')</h3><ul class="nm">' + Object.keys(n).sort().map(function (x) { return '<li><b>' + esc(x) + '</b>' + (n[x] > 1 ? ' <span class="mut">' + n[x] + ' pessoas com estes nomes: confirme com a companhia</span>' : '') + '</li>'; }).join('') + '</ul><div class="mut" style="margin-top:8px">Só o primeiro e o último nome. A lista pode mudar até o embarque.</div>';
  }

  /* ── administrador liga e desliga ── */
  function cartao() {
    var C = N(), e = C && C.estado(); if (!e || !e.adm) return '';
    return '<div class="cd"><b>Lista para colegas: ' + (e.ligado ? 'ligada' : 'desligada') + '</b><p class="sm" style="margin-top:6px">Quem você aprovou em Contas, de qualquer empresa, vê os passageiros da ida dos voos de hoje, só com o primeiro e o último nome. Cargo, documento, empresa e telefone não saem da conta de quem atende o voo. As listas vêm dos voos da equipe da Locatrans.</p>'
      + (e.semRegra ? '<p class="sm"><b>Falta publicar as regras novas no Firebase.</b> Até lá este botão não funciona.</p>' : '')
      + (e.ligado ? '' : '<p class="sm"><b>Antes de ligar:</b> tenha o ok da empresa para mostrar os nomes a outras empresas. Dois nomes junto com o voo ainda são dado pessoal pela LGPD.</p>')
      + '<button' + (e.ligado ? '' : ' class="p"') + ' onclick="VOPSNomes.ligar(' + !e.ligado + ')">' + (e.ligado ? 'Desligar e apagar as listas' : 'Tenho o ok da empresa: ligar') + '</button><div id="nm-st" class="sm" role="status"></div></div>';
  }
  function pinta() { var e = DOC && DOC.getElementById('vops-nomes-cfg'); if (e) e.innerHTML = cartao(); }
  function ligar(sim) {
    var s = function (t) { var e = DOC.getElementById('nm-st'); if (e) e.textContent = t; }; s('Salvando…');
    return N().ligar(sim, [-5, -4, -3, -2, -1, 0, 1, 2].map(dia)).then(function () { s(''); if (root.toast) root.toast(sim ? 'Lista ligada para os colegas.' : 'Lista desligada e apagada.'); return true; }, function () { s('Não deu certo. Confira a internet e se as regras novas estão publicadas no Firebase, e tente de novo.'); return false; });
  }
  if (DOC) { setInterval(function () { if (!DOC.hidden) envia(); }, 20000); DOC.addEventListener('visibilitychange', function () { if (DOC.hidden) envia(); }); }
  return { curto: curto, entrada: entrada, envia: envia, puxar: puxar, lidos: lidos, pode: pode, poe: poe, cartao: cartao, pinta: pinta, ligar: ligar, lista: lista };
});
