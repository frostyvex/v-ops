// ==UserScript==
// @name         V-OPS Painel Petrobras
// @namespace    https://frostyvex.github.io/v-ops-painel-petrobras
// @updateURL    https://frostyvex.github.io/v-ops/assistant/vops-painel-petrobras.user.js
// @downloadURL  https://frostyvex.github.io/v-ops/assistant/vops-painel-petrobras.user.js
// @version      1.3.2
// @description  Botão no Painel de voos da Petrobras que manda a lista da tela para o V-OPS. Só lê quando a pessoa clica.
// @match        https://transporteaereo.petrobras.com.br/*
// @match        https://frostyvex.github.io/v-ops/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.closeTab
// @grant        window.close
// ==/UserScript==
/* ═══ CASCA ═══ Não muda quase nunca; é igual nos dois scripts. Ao abrir o V-OPS, ela baixa de lá este mesmo arquivo e guarda o NÚCLEO novo no gerenciador de scripts.
   Em qualquer página roda o núcleo mais novo entre o guardado e o que veio neste arquivo. Assim ninguém precisa reinstalar a cada versão.
   Só o que muda o cabeçalho (@match, @grant) ou a casca exige instalar de novo: aí, e só aí, aumente CASCA nos dois scripts. */
(async function () {
  'use strict';
  const NOME = 'petrobras', ARQUIVO = 'vops-painel-petrobras.user.js', MINHA = '1.3.2', CASCA = 1;
  const SITE = 'https://frostyvex.github.io/v-ops/', GUARDA = 'nucleo-' + NOME, MARCA = 'data-nucleo-' + NOME;
  const embutido = function (GM, GM_info, GM_getValue, GM_setValue, GM_deleteValue, GM_addValueChangeListener, window) {
/*NUCLEO>*/
/* Regras: nunca lê sozinho, nunca recarrega a página nem chama o sistema da Petrobras por conta própria, e só pega a tabela de voos (nada do menu ou do login).
   A lista vai pelo armazenamento do próprio gerenciador de scripts, sem passar pela internet.
   Computador e Android: Tampermonkey. iPhone: Userscripts, que só tem as funções GM.* e não avisa mudanças; por isso o V-OPS também confere ao voltar para a tela. */
(async function () {
  'use strict';
  const VERSAO = '1.3.2', ENVIO = 'painel-envio', RESPOSTA = 'painel-resposta', VISTO = 'vops-visto', ABRIU = 'vops-abriu', AQUI = 'vops-mesma-janela', VALE = 15 * 60 * 1000;
  const VOPS = 'https://frostyvex.github.io/v-ops/';
  const le = async function (k, d) { const v = typeof GM_getValue === 'function' ? GM_getValue(k, d) : await GM.getValue(k, d); return v === undefined ? d : v; };
  const grava = async function (k, v) { return typeof GM_setValue === 'function' ? GM_setValue(k, v) : GM.setValue(k, v); };
  const ouve = function (k, f) { if (typeof GM_addValueChangeListener === 'function') GM_addValueChangeListener(k, function () { f(); }); };
  const pausa = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  /* ---------- no V-OPS: entrega a lista e devolve a resposta ---------- */
  if (location.hostname !== 'transporteaereo.petrobras.com.br') {
    const no = document.getElementById('vops-painel-ptbr');
    if (!no) return;
    let ultimo = '';
    const confere = async function () {
      const v = await le(ENVIO, null);
      if (!v || !v.id || !v.texto || v.id === ultimo || Date.now() - v.ts > VALE) return;
      const r = await le(RESPOSTA, null);
      if (v.id === ultimo || r && r.id === v.id) return;
      ultimo = v.id; no.setAttribute('data-envio', JSON.stringify(v));
    };
    new MutationObserver(function () {
      try { const r = JSON.parse(no.getAttribute('data-resposta')); if (r && r.id) grava(RESPOSTA, { id: String(r.id), ok: !!r.ok, msg: String(r.msg || '').slice(0, 300) }); } catch (e) { /* resposta ilegível: o painel avisa que o V-OPS não respondeu */ }
    }).observe(no, { attributes: true, attributeFilter: ['data-resposta'] });
    new MutationObserver(async function () {
      const aqui = /^aqui/.test(no.getAttribute('data-abriu') || '');   /* o painel vai abrir na própria janela do V-OPS */
      await grava(ABRIU, Date.now()); await grava(AQUI, aqui ? Date.now() : 0);
      if (aqui) no.setAttribute('data-aqui', '1');
    }).observe(no, { attributes: true, attributeFilter: ['data-abriu'] });
    no.setAttribute('data-script', VERSAO);
    ouve(ENVIO, confere);
    document.addEventListener('visibilitychange', function () { if (document.hidden) grava(VISTO, Date.now()); else confere(); });
    window.addEventListener('pageshow', confere);
    setInterval(function () { if (!document.hidden) confere(); }, 2000);
    confere();
    return;
  }

  /* ---------- no painel da Petrobras ---------- */
  const limpo = function (e) { return String(e ? e.textContent : '').replace(/\s+/g, ' ').trim(); };
  const linhas = function () { return [...document.querySelectorAll('tr')].filter(function (r) { return r.querySelector('td[data-header="Horário"]') && r.querySelector('td[data-header="Voo"]'); }); };
  const COLUNAS = ['Horário', 'Aeroporto', 'Destino', 'Voo', 'Cia Aérea', 'Mod. Aeronave', 'Status'];
  const emChegadas = function () { return [...document.querySelectorAll('button.btn-takeoff-land-primary')].some(function (b) { return /^chegadas$/i.test(limpo(b)); }); };
  /* O nome da companhia só aparece escrito enquanto o logotipo carrega. Anota aqui, para saber depois qual logotipo é de quem. */
  const ciaDoVoo = {}, logos = (await le('logos', {})) || {};
  const campo = function (r, c) { return r.querySelector('td[data-header="' + c + '"]'); };
  const logo = function (r) { const i = campo(r, 'Cia Aérea') && campo(r, 'Cia Aérea').querySelector('img'); return i ? String(i.getAttribute('src') || '').split('?')[0].slice(-120) : ''; };
  function anota(rs) {
    let novo = false;
    rs.forEach(function (r) {
      const n = limpo(campo(r, 'Voo')), t = limpo(campo(r, 'Cia Aérea')), l = logo(r);
      if (n && t) ciaDoVoo[n] = t.slice(0, 40);
      else if (l && ciaDoVoo[n] && logos[l] !== ciaDoVoo[n] && Object.keys(logos).length < 60) { logos[l] = ciaDoVoo[n]; novo = true; }
    });
    if (novo) grava('logos', logos);
  }
  const cia = function (r) { return limpo(campo(r, 'Cia Aérea')) || ciaDoVoo[limpo(campo(r, 'Voo'))] || logos[logo(r)] || ''; };
  function texto(rs) {
    const u = /ltima informa[^\n]{0,60}?\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/i.exec(document.body.innerText || '');
    return (u ? 'Ú' + u[0] + '\n' : '') + rs.map(function (r) { return COLUNAS.map(function (c) { return c === 'Cia Aérea' ? cia(r) : limpo(campo(r, c)); }).join('\t'); }).join('\n');
  }

  /* No celular o site mostra uma versão resumida: sem o aeroporto e só com parte dos voos. Trocar a marca "phone" por "desktop"
     faz o próprio site desenhar a tabela completa; para isso ele busca a lista uma vez, como ao abrir a página. Não desfaz depois,
     porque desfazer faria o site buscar de novo. */
  async function tabela() {
    const c = document.body.classList, cel = ['phone', 'tablet'].filter(function (x) { return c.contains(x); });
    if (!linhas().length && cel.length) {
      cel.forEach(function (x) { c.remove(x); }); c.add('desktop');
      for (let i = 0, n = -1; i < 50; i++) { await pausa(150); const r = linhas(); anota(r); if (r.length && r.length === n) break; n = r.length; }
    }
    const rs = linhas(); anota(rs); return rs;
  }

  let caixa = null, fala = null, botao = null, espera = 0, atual = '', lendo = false;
  const naMesma = async function () { return Date.now() - (await le(AQUI, 0)) < 12 * 3600 * 1000; };   /* sem outra janela: fechar esta fecharia o V-OPS */
  async function voltar() {
    if (await naMesma()) { location.href = VOPS; return; }
    const aberto = Date.now() - (await le(VISTO, 0)) < 20 * 60 * 1000;   /* V-OPS aberto em outra aba: basta fechar esta */
    if (aberto) { try { if (typeof GM !== 'undefined' && typeof GM.closeTab === 'function') await GM.closeTab(); else window.close(); } catch (e) { /* o navegador não deixou fechar */ } await pausa(700); }
    location.href = VOPS;
  }
  function diz(t, cor, comVolta) {
    fala.textContent = t; fala.style.color = cor || '#fff'; fala.style.display = t ? 'block' : 'none';
    if (!comVolta) return;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Voltar ao V-OPS'; b.addEventListener('click', voltar);
    b.style.cssText = 'display:block;width:100%;min-height:44px;margin-top:10px;border:1px solid #a78bfa;border-radius:10px;background:transparent;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer';
    fala.appendChild(b);
  }
  function fim() { clearTimeout(espera); atual = ''; lendo = false; botao.disabled = false; botao.style.opacity = '1'; }
  async function enviar() {
    if (atual || lendo) return;
    if (emChegadas()) return diz('Você está em Chegadas. Toque em Partidas, espere a lista e envie de novo.', '#fde68a');
    lendo = true; botao.disabled = true; botao.style.opacity = '.6'; diz('Lendo a lista…');
    try {
      const rs = await tabela(), n = rs.length, tx = n ? texto(rs) : '';
      if (emChegadas()) { fim(); return diz('Você está em Chegadas. Toque em Partidas, espere a lista e envie de novo.', '#fde68a'); }
      if (!n) { fim(); return diz('A lista ainda não apareceu. Espere carregar e envie de novo.', '#fde68a'); }
      atual = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      espera = setTimeout(function () { fim(); diz(n + ' voos guardados. Volte ao V-OPS: ele recebe sozinho.', '#86efac', true); }, 2500);
      await grava(ENVIO, { id: atual, ts: Date.now(), texto: tx });
      if (await naMesma()) { fim(); diz(n + ' voos prontos. Volte ao V-OPS para ele receber.', '#86efac', true); }
    } catch (e) { fim(); diz('Não consegui enviar. Recarregue esta página e tente de novo.', '#fde68a'); }
  }
  async function resposta() {
    const e = await le(ENVIO, null), r = await le(RESPOSTA, null);
    if (!caixa || !r || !e || r.id !== e.id) return;
    fim(); diz(r.msg, r.ok ? '#86efac' : '#fde68a', r.ok);
  }
  ouve(RESPOSTA, resposta);
  function monta() {
    caixa = document.createElement('div'); caixa.id = 'vops-painel-botao';
    caixa.style.cssText = 'position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2147483000;width:240px;max-width:calc(100vw - 32px);font:14px/1.4 system-ui,sans-serif;text-align:left';
    fala = document.createElement('div'); fala.setAttribute('role', 'status');
    fala.style.cssText = 'display:none;margin-bottom:8px;padding:10px 12px;border-radius:12px;background:#1e1233;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.35)';
    botao = document.createElement('button'); botao.type = 'button'; botao.textContent = 'Enviar ao V-OPS';
    botao.style.cssText = 'display:block;width:100%;min-height:50px;border:0;border-radius:12px;background:#7c3aed;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35)';
    botao.addEventListener('click', enviar);
    caixa.append(fala, botao); document.body.appendChild(caixa);
  }
  /* Às vezes o site ignora o endereço do painel e para na página inicial dele. Quem acabou de tocar na seta do V-OPS quer o painel:
     o script toca, uma vez só, no ícone "Painel de Voos" da própria página. Quem entrou no site por conta própria não é levado a lugar nenhum. */
  const abriu = await le(ABRIU, 0); let levar = Date.now() - abriu < 60000;
  const noPainel = function () { return !!document.querySelector('button.btn-takeoff-land-primary') || /paineldevoos/i.test(location.href) && !!document.querySelector('.osui-accordion-item'); };
  function atalho() {
    if (!levar) return;
    if (Date.now() - abriu > 60000 || noPainel() || linhas().length) { levar = false; return; }
    const i = [...document.querySelectorAll('a img')].find(function (e) { return /painel(%20|\s)de(%20|\s)voos\.\w+/i.test(e.getAttribute('src') || ''); });
    if (!i) return;
    levar = false; grava(ABRIU, 0); i.closest('a').click();
  }
  /* O site troca de tela sem recarregar: o botão só aparece quando há lista de voos. Olha a tela, não o servidor. */
  setInterval(function () {
    if (document.hidden) return;
    atalho();
    const rs = linhas(), tem = rs.length > 0 || noPainel(); anota(rs);   /* tablet em pé: o site não mostra Partidas e Chegadas, só os cartões */
    if (tem && !caixa) monta();
    if (caixa) { if (!caixa.isConnected) document.body.appendChild(caixa); caixa.style.display = tem || atual || lendo ? 'block' : 'none'; }
  }, 500);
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
