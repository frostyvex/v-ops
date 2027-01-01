// ==UserScript==
// @name         V-OPS Painel Petrobras
// @namespace    https://frostyvex.github.io/v-ops-painel-petrobras
// @updateURL    https://frostyvex.github.io/v-ops/assistant/vops-painel-petrobras.user.js
// @downloadURL  https://frostyvex.github.io/v-ops/assistant/vops-painel-petrobras.user.js
// @version      1.1.0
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
/* Regras: nunca lê sozinho, nunca recarrega a página nem chama o sistema da Petrobras por conta própria, e só pega a tabela de voos (nada do menu ou do login).
   A lista vai pelo armazenamento do próprio gerenciador de scripts, sem passar pela internet.
   Computador e Android: Tampermonkey. iPhone: Userscripts, que só tem as funções GM.* e não avisa mudanças; por isso o V-OPS também confere ao voltar para a tela. */
(async function () {
  'use strict';
  const VERSAO = '1.1.0', ENVIO = 'painel-envio', RESPOSTA = 'painel-resposta', VISTO = 'vops-visto', VALE = 15 * 60 * 1000;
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
  async function voltar() {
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
      if (!n) { fim(); return diz('A lista ainda não apareceu. Espere carregar e envie de novo.', '#fde68a'); }
      atual = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      espera = setTimeout(function () { fim(); diz(n + ' voos guardados. Volte ao V-OPS: ele recebe sozinho.', '#86efac', true); }, 2500);
      await grava(ENVIO, { id: atual, ts: Date.now(), texto: tx });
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
  /* O site troca de tela sem recarregar: o botão só aparece quando há lista de voos. Olha a tela, não o servidor. */
  setInterval(function () {
    if (document.hidden) return;
    const rs = linhas(), tem = rs.length > 0 || !!document.querySelector('button.btn-takeoff-land-primary'); anota(rs);
    if (tem && !caixa) monta();
    if (caixa) { if (!caixa.isConnected) document.body.appendChild(caixa); caixa.style.display = tem || atual || lendo ? 'block' : 'none'; }
  }, 500);
})();
