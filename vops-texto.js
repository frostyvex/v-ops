/* V-OPS · Emojis do texto de desembarque. Cada pessoa escolhe os seus em Configurações, Você.
   Ficam em 'vops_texto' e na conta (vops-cloud.js, meta/ajustes): valem em todos os aparelhos. Sem escolha, vale o padrão.
   O texto precisa continuar legível quando alguém cola de volta: a palavra "Carro" nunca sai, o destino fecha cada carro,
   nome e destino nunca usam o mesmo emoji, e destino sem emoji vira "Destino: ...". */
(function (root) {
  'use strict';
  var KEY = 'vops_texto', PADRAO = { carro: '🚘', pax: '🚹', dest: '📍', fim: '✅' };
  var ITENS = [
    ['carro', 'Carro', ['🚘', '🚗', '🚙', '🔵', '🟢', '']],
    ['pax', 'Passageiro', ['🚹', '👤', '🧍', '•', '-', '']],
    ['dest', 'Destino', ['📍', '📌', '🏁', '🏨', '➡️', '']],
    ['fim', 'Finalizado', ['✅', '✔️', '🏁', '👍', '🙏', '']]
  ];
  var DOC = root.document, erro = '';

  function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  /* Um emoji só (ou • e -). Devolve null se não servir; '' é "sem emoji". */
  function emoji(v) {
    if (typeof v !== 'string') return null;
    v = v.trim(); if (!v || v === '•' || v === '-') return v;
    if (v.length > 24 || /[\p{L}\p{N}\s]/u.test(v) || !/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(v)) return null;
    if (root.Intl && Intl.Segmenter && Array.from(new Intl.Segmenter('pt-BR', { granularity: 'grapheme' }).segment(v)).length > 1) return null;
    return v;
  }
  /* Só o que foi mudado, com a hora. Usado também ao ler da nuvem. */
  function limpa(o) {
    if (!o || typeof o !== 'object' || !(Number(o.em) > 0)) return null;
    var r = { em: Number(o.em) }, v;
    ITENS.forEach(function (i) { v = emoji(o[i[0]]); if (v != null && v !== PADRAO[i[0]]) r[i[0]] = v; });
    var x = Object.assign({}, PADRAO, r); if (x.pax && x.pax === x.dest) { delete r.pax; delete r.dest; }
    if (o.colado === 'meu' || o.colado === 'original') r.colado = o.colado;
    return r;
  }
  function salvo() { try { return limpa(JSON.parse(root.localStorage.getItem(KEY) || 'null')); } catch (e) { return null; } }
  function atual() { var r = Object.assign({}, PADRAO, salvo()); delete r.em; delete r.colado; return r; }
  function mudado() { var s = salvo() || {}; return ITENS.some(function (i) { return i[0] in s; }); }
  /* Desembarque colado: 'meu' (reescrito no padrão da pessoa) ou 'original'. Quem já escolheu emojis começa no próprio padrão. */
  function colado(v) { if (v) grava(Object.assign(atual(), { colado: v })); return (salvo() || {}).colado || (mudado() ? 'meu' : 'original'); }
  function grava(o) {
    if (!o.colado && (salvo() || {}).colado) o.colado = salvo().colado;
    o.em = Math.max(Date.now(), ((salvo() || {}).em || 0) + 1);
    try { root.localStorage.setItem(KEY, JSON.stringify(limpa(o))); return true; } catch (e) { erro = 'Não foi possível salvar neste aparelho.'; return false; }
  }

  var junta = function (e, t) { return e ? e + ' ' + t : t; };
  /* v = { abertura: [linhas], carros: [{ n, p: [{ n, d, s }] }], semOS: 'nomes' }
     Carro com grupos: [{ d, p }] escreve cada destino logo depois dos nomes dele. Carro com n vazio sai sem a linha do carro. */
  function montar(v, e) {
    e = e || atual(); var L = v.abertura.slice();
    (v.carros || []).forEach(function (c) {
      var nome = function (p) { if (p.n) L.push(junta(e.pax, p.n + (p.s == 2 ? ' — Dispensou o carro' : ''))); };
      if (c.n !== '' || !c.grupos) L.push(junta(e.carro, /^(uber|t[aá]xi|van|micro|[oô]nibus)/i.test(c.n) ? c.n : 'Carro ' + c.n));
      if (c.grupos) {   /* sem destino vai por último: antes, os nomes ficariam com o destino do grupo seguinte ao colar de volta */
        c.grupos.slice().sort(function (a, b) { return !a.d - !b.d; }).forEach(function (g) { g.p.forEach(nome); if (g.d) L.push((e.dest || 'Destino:') + ' ' + g.d); });
        L.push(''); return;
      }
      (c.p || []).forEach(nome);
      var d = (c.p || []).map(function (p) { return p.d; }).filter(Boolean);
      L.push((e.dest || 'Destino:') + ' ' + d.filter(function (x, i) { return d.indexOf(x) === i; }).join(' / '), '');
    });
    if (v.semOS) L.push('⚠️ Sem OS identificada: ' + v.semOS, '');
    L.push('Atendimento finalizado' + (e.fim ? ' ' + e.fim : ''));
    return L.join('\n');
  }
  function pouso(unidade, prefixo, hora) { return (unidade ? 'Voo ' + unidade + ' ' : '') + 'Aeronave ' + prefixo + ' completou a missão e pousou no Aerojac aprox às ' + hora; }

  function exemplo() {
    return montar({ abertura: [pouso('MV20 Santos', 'PR-VOP', '12:52'), '', 'Informações de desembarque Modec:', ''],
      carros: [{ n: '99', p: [{ n: 'Jinx de Zaun', d: 'Aeroporto Galeão - GIG' }, { n: 'Geralt de Rívia', d: 'Aeroporto Galeão - GIG' }] }, { n: '114', p: [{ n: 'Satoru Gojo', d: 'Rodoviária Novo Rio' }] }] });
  }
  function miolo() {
    var a = atual();
    return ITENS.map(function (i) {
      var k = i[0], fora = i[2].indexOf(a[k]) < 0;
      return '<div class="tx-l" role="group" aria-label="' + i[1] + '"><span class="tx-n">' + i[1] + '</span><div class="tx-o">' + i[2].map(function (x) {
        return '<button type="button" data-tx="' + k + '" data-v="' + esc(x) + '" aria-pressed="' + (a[k] === x) + '" class="' + (a[k] === x ? 'on' : '') + '" aria-label="' + (x ? esc(x) : 'Sem emoji') + '">' + (x ? esc(x) : 'Sem') + '</button>';
      }).join('') + '<input data-tx="' + k + '" class="' + (fora ? 'on' : '') + '" value="' + (fora ? esc(a[k]) : '') + '" placeholder="Outro" maxlength="24" autocomplete="off" aria-label="Outro emoji para ' + i[1].toLowerCase() + '"></div></div>';
    }).join('') + '<div class="tx-e" role="alert">' + esc(erro) + '</div><div class="sm">Exemplo de como fica:</div><pre class="tx-p">' + esc(exemplo()) + '</pre>' +
      '<button type="button" data-tx-padrao' + (mudado() ? '' : ' disabled') + '>Voltar ao padrão</button>';
  }
  function pinta() { if (DOC) DOC.querySelectorAll('.tx-c').forEach(function (c) { c.innerHTML = miolo(); }); if (typeof root.blkPinta === 'function') root.blkPinta(); }
  function escolhe(k, v) {
    var a = atual(), e = emoji(v); erro = '';
    if (e == null) erro = 'Use um emoji só, sem letras nem números.';
    else if (e && (k === 'pax' && e === a.dest || k === 'dest' && e === a.pax)) erro = 'Passageiro e destino precisam ser diferentes, para o V-OPS conseguir ler o texto depois.';
    else { a[k] = e; grava(a); }
    pinta(); noVoo();
  }
  /* Desembarque aberto por trás da janela: o texto muda na hora. */
  function noVoo() { if (DOC.querySelector('[data-tx-abrir]') && typeof root.md === 'function') root.md(); }
  function resumo() { var a = atual(); return [a.carro, a.pax, a.dest, a.fim].filter(Boolean).join(' ') || 'Sem emojis'; }
  function cartao() { return '<div class="tx-c">' + miolo() + '</div>'; }
  function abrir() {
    erro = ''; var o = DOC.createElement('div'); o.className = 'vops-ov';
    o.innerHTML = '<div class="tx-j" role="dialog" aria-modal="true" aria-label="Emojis do texto de desembarque"><b>Emojis do texto de desembarque</b><p class="sm">A escolha fica na sua conta e vale em todos os seus voos e aparelhos.</p>' + cartao() + '<button type="button" class="p" data-tx-ok>Fechar</button></div>';
    DOC.body.appendChild(o); o.querySelector('[data-tx-ok]').focus();
  }
  if (DOC) {
    DOC.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
      if (b.dataset.tx) { var k = b.dataset.tx, v = b.dataset.v, c = b.closest('.tx-c'); escolhe(k, v); var n = c && Array.from(c.querySelectorAll('button[data-tx="' + k + '"]')).find(function (x) { return x.dataset.v === v; }); if (n) n.focus(); }
      else if ('txPadrao' in b.dataset) { erro = ''; grava({}); pinta(); noVoo(); }
      else if ('txAbrir' in b.dataset) { if (b.dataset.txAbrir === 'colado' && colado() !== 'meu') { colado('meu'); noVoo(); } abrir(); }
      else if ('txOk' in b.dataset) b.closest('.vops-ov').remove();
    });
    DOC.addEventListener('change', function (ev) { var i = ev.target; if (i.matches && i.matches('input[data-tx]')) { if (i.value.trim()) escolhe(i.dataset.tx, i.value); else pinta(); } });
  }
  root.VOPSTexto = { atual: atual, colado: colado, limpa: limpa, emoji: emoji, montar: montar, pouso: pouso, cartao: cartao, resumo: resumo, abrir: abrir, pinta: pinta, KEY: KEY };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.VOPSTexto;
})(typeof window !== 'undefined' ? window : globalThis);
