// ==UserScript==
// @name         V-OPS Manifestos do e-mail
// @namespace    https://frostyvex.github.io/v-ops-email-manifestos
// @updateURL    https://frostyvex.github.io/v-ops/assistant/vops-email-manifestos.user.js
// @downloadURL  https://frostyvex.github.io/v-ops/assistant/vops-email-manifestos.user.js
// @version      1.0.0
// @description  Com o webmail da empresa aberto, lê os manifestos novos da Petrobras e entrega ao V-OPS neste mesmo navegador. Não apaga, não move e não envia e-mail.
// @match        https://webmail-seguro.com.br/*
// @match        https://frostyvex.github.io/v-ops/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.deleteValue
// ==/UserScript==
/* ═══ CASCA ═══ Não muda quase nunca; é igual nos dois scripts. Ao abrir o V-OPS, ela baixa de lá este mesmo arquivo e guarda o NÚCLEO novo no gerenciador de scripts.
   Em qualquer página roda o núcleo mais novo entre o guardado e o que veio neste arquivo. Assim ninguém precisa reinstalar a cada versão.
   Só o que muda o cabeçalho (@match, @grant) ou a casca exige instalar de novo: aí, e só aí, aumente CASCA nos dois scripts. */
(async function () {
  'use strict';
  const NOME = 'manifestos', ARQUIVO = 'vops-email-manifestos.user.js', MINHA = '1.0.0', CASCA = 1;
  const SITE = 'https://frostyvex.github.io/v-ops/', GUARDA = 'nucleo-' + NOME, MARCA = 'data-nucleo-' + NOME;
  const embutido = function (GM, GM_info, GM_getValue, GM_setValue, GM_deleteValue, GM_addValueChangeListener, window) {
/*NUCLEO>*/
/* Regras: só lê a caixa de entrada, só e-mail com assunto de manifesto de voo, e nunca apaga, move, marca ou envia nada.
   O documento completo é cortado aqui, antes de guardar: fica só o final, igual ao V-OPS. Do resto do XML ficam só os campos que o V-OPS usa.
   Tudo passa pelo armazenamento do gerenciador de scripts, dentro deste navegador. Manifesto de voo de antes de ontem é esquecido. */
(async function () {
  'use strict';
  const VERSAO = '1.0.0', INDICE = 'mf-indice', ULTIMO = 'mf-ultimo', ESTADO = 'mf-estado', RONDA = 2 * 60 * 1000;
  const le = async function (k, d) { const v = typeof GM_getValue === 'function' ? GM_getValue(k, d) : await GM.getValue(k, d); return v === undefined ? d : v; };
  const grava = async function (k, v) { return typeof GM_setValue === 'function' ? GM_setValue(k, v) : GM.setValue(k, v); };
  const tira = async function (k) { return typeof GM_deleteValue === 'function' ? GM_deleteValue(k) : GM.deleteValue(k); };
  const ouve = function (k, f) { if (typeof GM_addValueChangeListener === 'function') GM_addValueChangeListener(k, function () { f(); }); };

  /* ---------- no V-OPS: entrega os manifestos guardados ---------- */
  if (location.hostname !== 'webmail-seguro.com.br') {
    const no = document.getElementById('vops-correio'); if (!no) return;
    const entrega = async function () {
      const L = [], I = await le(INDICE, {});
      for (const k of Object.keys(I)) { const t = await le('mf-' + k, ''); if (t) L.push(t); }
      const s = JSON.stringify(L); if (no.getAttribute('data-lote') !== s) no.setAttribute('data-lote', s);
    };
    const situa = async function () { no.setAttribute('data-estado', JSON.stringify(await le(ESTADO, null))); };
    no.setAttribute('data-script', VERSAO);
    ouve(INDICE, entrega); ouve(ESTADO, situa);
    if (typeof GM_addValueChangeListener !== 'function') setInterval(function () { if (!document.hidden) { entrega(); situa(); } }, 30000);
    await situa(); entrega(); return;
  }

  /* ---------- no webmail ---------- */
  const ficha = function () { for (const s of document.scripts) { const q = !s.src && /"request_token"\s*:\s*"([^"]+)"/.exec(s.textContent); if (q) return q[1]; } return ''; };
  const token = ficha(), entrou = !!token && !document.querySelector('#login-form, form[name="form"] input[name="_pass"], input[type="password"]');
  const estado = async function (o) { await grava(ESTADO, Object.assign({}, await le(ESTADO, {}), o)); };
  if (!entrou) { if (document.querySelector('input[type="password"]')) estado({ fora: 1, em: Date.now() }); return; }
  const pede = async function (q) {
    const r = await fetch('./?' + new URLSearchParams(Object.assign({ _task: 'mail', _mbox: 'INBOX' }, q)), { headers: q._remote ? { 'X-Roundcube-Request': token, 'X-Requested-With': 'XMLHttpRequest' } : {} });
    return { ok: r.ok, status: r.status, texto: r.ok ? await r.text() : '' };
  };
  async function pagina(n) {
    const r = await pede({ _action: 'list', _page: String(n), _remote: '1', _refresh: '' }); let j = null;
    try { j = JSON.parse(r.texto); } catch (e) { /* voltou a tela de entrada, não a lista */ }
    if (!j || !j.env || /session_error|sessionerror/i.test(j.exec || '')) return null;
    const L = [], R = /add_message_row\("?(\d+)"?,\s*(\{[\s\S]*?\})\s*,\s*\{/g, x = String(j.exec || ''); let q;
    while ((q = R.exec(x))) { const v = /Manifesto do Voo\s+0*(\d{6,})/i.exec(q[2]); L.push({ u: +q[1], v: v ? v[1] : '' }); }
    return { paginas: +j.env.pagecount || 1, L: L };
  }
  const CAMPOS = ['IdVooSap', 'Data', 'Hora', 'Equipamento', 'Empresa', 'Roteiro', 'DataImpressao'], PAX = ['Origem', 'Destino', 'Passageiro', 'Documento', 'Empresa', 'Cancelado'];
  function enxuto(t) {
    const d = new DOMParser().parseFromString(t.replace(/^\uFEFF/, '').trim(), 'text/xml'), r = d.documentElement;
    if (d.getElementsByTagName('parsererror').length || !r || r.localName !== 'Relatorios_VooDTO') return null;
    const filho = function (e, k) { for (const c of e.children) if (c.localName === k) return c.textContent.replace(/\s+/g, ' ').trim(); return ''; };
    const esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    const tag = function (e, k) { let v = filho(e, k); if (k === 'Documento') v = v.replace(/[^0-9A-Za-z]/g, '').slice(-5); return '<' + k + '>' + esc(v) + '</' + k + '>'; };
    const n = filho(r, 'IdVooSap').replace(/^0+/, ''), q = /(\d{2})\/(\d{2})\/(\d{4})/.exec(filho(r, 'Data')), i = /(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}:\d{2}:\d{2})/.exec(filho(r, 'DataImpressao'));
    if (!/^\d{6,}$/.test(n) || !q) return null;
    return { k: n + '-' + q[3] + q[2] + q[1], dia: q[3] + q[2] + q[1], mx: i ? i[3] + i[2] + i[1] + i[4] : '',
      t: '<Relatorios_VooDTO>' + CAMPOS.map(function (k) { return tag(r, k); }).join('') + [...d.getElementsByTagName('RotasDTO')].map(function (p) { return '<RotasDTO>' + PAX.map(function (k) { return tag(p, k); }).join('') + '</RotasDTO>'; }).join('') + '</Relatorios_VooDTO>' };
  }
  const ontem = function () { const d = new Date(Date.now() - 864e5); return String(d.getFullYear()) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
  let andando = false;
  async function ronda() {
    if (andando) return; const e = await le(ESTADO, {}); if (e && !e.fora && Date.now() - (e.em || 0) < RONDA - 15000) return;   /* outra aba do webmail acabou de olhar */
    andando = true;
    try {
      await estado({ em: Date.now(), fora: 0 });
      /* A lista pode estar na ordem que a pessoa quiser: os mais novos estão na primeira ou na última página. */
      const a = await pagina(1); if (!a) { await estado({ fora: 1 }); return; }
      const b = a.paginas > 1 ? await pagina(a.paginas) : null, c = a.paginas > 2 ? await pagina(a.paginas - 1) : null, vistos = {};
      const T = a.L.concat(b ? b.L : [], c ? c.L : []).filter(function (x) { return !vistos[x.u] && (vistos[x.u] = 1); }); if (!T.length) return;
      const topo = Math.max.apply(null, T.map(function (x) { return x.u; })), ja = await le(ULTIMO, 0);
      const de = ja && ja <= topo ? Math.max(ja, topo - 400) : Math.max(0, topo - 200), sei = {}; T.forEach(function (x) { sei[x.u] = x; });
      const I = Object.assign({}, await le(INDICE, {})), D = ontem(); let feito = de, mudou = false;
      for (let u = de + 1; u <= topo; u++) {
        if (!sei[u] || sei[u].v) {   /* fora da página: tenta pelo número do e-mail; o que não é manifesto volta vazio */
          const r = await pede({ _action: 'get', _uid: String(u), _token: token, _part: '2.2', _download: '1' });
          if (!r.ok && r.status !== 404) break;   /* servidor falhou: continua deste na próxima ronda */
          const m = /<Relatorios_VooDTO/.test(r.texto) ? enxuto(r.texto) : null, v = m && I[m.k];
          if (m && m.dia >= D && (!v || m.mx >= v.mx)) { await grava('mf-' + m.k, m.t); I[m.k] = { mx: m.mx, dia: m.dia }; mudou = true; }
        }
        feito = u;
      }
      for (const k of Object.keys(I)) if (I[k].dia < D) { delete I[k]; await tira('mf-' + k); mudou = true; }
      await grava(ULTIMO, feito); if (mudou) await grava(INDICE, I);
      await estado({ ok: Date.now(), n: Object.keys(I).length });
    } catch (x) { /* sem internet: tenta na próxima ronda */ } finally { andando = false; }
  }
  setInterval(ronda, RONDA); document.addEventListener('visibilitychange', function () { if (!document.hidden) ronda(); });
  ronda();
})();
/*<NUCLEO*/
  };
  const le = async function () { return typeof GM_getValue === 'function' ? GM_getValue(GUARDA, null) : GM.getValue(GUARDA, null); };
  const grava = async function (v) { return typeof GM_setValue === 'function' ? GM_setValue(GUARDA, v) : GM.setValue(GUARDA, v); };
  const nova = function (a, b) { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
  const faz = function (codigo) { return new Function('GM', 'GM_info', 'GM_getValue', 'GM_setValue', 'GM_deleteValue', 'GM_addValueChangeListener', 'window', codigo); };
  const roda = function (f) {
    f(typeof GM === 'undefined' ? undefined : GM, typeof GM_info === 'undefined' ? undefined : GM_info, typeof GM_getValue === 'undefined' ? undefined : GM_getValue, typeof GM_setValue === 'undefined' ? undefined : GM_setValue,
      typeof GM_deleteValue === 'undefined' ? undefined : GM_deleteValue, typeof GM_addValueChangeListener === 'undefined' ? undefined : GM_addValueChangeListener, window);
  };
  let guardado = null;
  const melhor = function () { return guardado && guardado.casca === CASCA && nova(guardado.v, MINHA) ? guardado : null; };
  try { guardado = await le(); } catch (e) { /* sem armazenamento, roda o que veio no arquivo */ }

  if (location.href.startsWith(SITE)) {
    const mostra = function () { document.documentElement.setAttribute(MARCA, melhor() ? guardado.v : MINHA); };
    /* O endereço é fixo e o código só entra se for deste script, da mesma casca, mais novo e sem erro de escrita. */
    const busca = async function () {
      try {
        const r = await fetch(SITE + 'assistant/' + ARQUIVO, { cache: 'no-cache' }), t = r.ok ? await r.text() : '';
        const v = (/@version\s+([\d.]+)/.exec(t) || [])[1], a = t.indexOf('/*NUCLEO>' + '*/'), b = t.lastIndexOf('/*<NUCLEO' + '*/');
        const dele = (/const NOME = '([\w-]+)', ARQUIVO = '[^']+', MINHA = '[^']+', CASCA = (\d+);/.exec(t) || []);
        if (v && a > 0 && b > a && dele[1] === NOME && Number(dele[2]) === CASCA && nova(v, melhor() ? guardado.v : MINHA)) {
          const n = { v: v, casca: CASCA, codigo: t.slice(a + 11, b) };
          faz(n.codigo); await grava(n); guardado = n;
        }
      } catch (e) { /* sem internet ou navegador que não deixa: segue com o que já tem, e o V-OPS mostra o aviso antigo */ }
      mostra();
    };
    mostra();
    new MutationObserver(busca).observe(document.documentElement, { attributes: true, attributeFilter: ['data-nucleo-pede'] });
    await Promise.race([busca(), new Promise(function (r) { setTimeout(r, 2500); })]);
  }
  const n = melhor(); let f = embutido;
  if (n) { try { f = faz(n.codigo); } catch (e) { f = embutido; } }
  roda(f);
})();
