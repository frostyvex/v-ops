// ==UserScript==
// @name         V-OPS Painel Petrobras
// @namespace    https://frostyvex.github.io/v-ops-painel-petrobras
// @updateURL    https://frostyvex.github.io/v-ops/assistant/vops-painel-petrobras.user.js
// @downloadURL  https://frostyvex.github.io/v-ops/assistant/vops-painel-petrobras.user.js
// @version      1.0.0
// @description  Botão no Painel de voos da Petrobras que manda a lista da tela para o V-OPS. Só lê quando a pessoa clica.
// @match        https://transporteaereo.petrobras.com.br/*
// @match        https://frostyvex.github.io/v-ops/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// ==/UserScript==
/* Regras: nunca lê sozinho, nunca recarrega nem consulta o site da Petrobras, e só pega a tabela de voos (nada do menu ou do login).
   A lista vai pelo armazenamento do próprio gerenciador de scripts, sem passar pela internet. */
(function () {
  'use strict';
  const VERSAO = '1.0.0', ENVIO = 'painel-envio', RESPOSTA = 'painel-resposta', VALE = 15 * 60 * 1000;
  const VOPS = 'https://frostyvex.github.io/v-ops/';

  /* ---------- no V-OPS: entrega a lista e devolve a resposta ---------- */
  if (location.hostname !== 'transporteaereo.petrobras.com.br') {
    const no = document.getElementById('vops-painel-ptbr');
    if (!no) return;
    const entrega = function (v) {
      if (!v || !v.id || !v.texto || Date.now() - v.ts > VALE) return;
      const r = GM_getValue(RESPOSTA, null);
      if (r && r.id === v.id) return;
      no.setAttribute('data-envio', JSON.stringify(v));
    };
    new MutationObserver(function () {
      try { const r = JSON.parse(no.getAttribute('data-resposta')); if (r && r.id) GM_setValue(RESPOSTA, { id: String(r.id), ok: !!r.ok, msg: String(r.msg || '').slice(0, 300) }); } catch (e) { /* resposta ilegível: o painel avisa que o V-OPS não respondeu */ }
    }).observe(no, { attributes: true, attributeFilter: ['data-resposta'] });
    no.setAttribute('data-script', VERSAO);
    GM_addValueChangeListener(ENVIO, function (n, antes, v) { entrega(v); });
    entrega(GM_getValue(ENVIO, null));
    return;
  }

  /* ---------- no painel da Petrobras ---------- */
  const limpo = function (e) { return String(e ? e.textContent : '').replace(/\s+/g, ' ').trim(); };
  const linhas = function () { return [...document.querySelectorAll('tr')].filter(function (r) { return r.querySelector('td[data-header="Horário"]') && r.querySelector('td[data-header="Voo"]'); }); };
  const COLUNAS = ['Horário', 'Aeroporto', 'Destino', 'Voo', 'Cia Aérea', 'Mod. Aeronave', 'Status'];
  const emChegadas = function () { return [...document.querySelectorAll('button.btn-takeoff-land-primary')].some(function (b) { return /^chegadas$/i.test(limpo(b)); }); };
  /* O nome da companhia só aparece escrito enquanto o logotipo carrega. Anota aqui, para saber depois qual logotipo é de quem. */
  const ciaDoVoo = {}, logos = GM_getValue('logos', {}) || {};
  const campo = function (r, c) { return r.querySelector('td[data-header="' + c + '"]'); };
  const logo = function (r) { const i = campo(r, 'Cia Aérea') && campo(r, 'Cia Aérea').querySelector('img'); return i ? String(i.getAttribute('src') || '').split('?')[0].slice(-120) : ''; };
  function anota(rs) {
    let novo = false;
    rs.forEach(function (r) {
      const n = limpo(campo(r, 'Voo')), t = limpo(campo(r, 'Cia Aérea')), l = logo(r);
      if (n && t) ciaDoVoo[n] = t.slice(0, 40);
      else if (l && ciaDoVoo[n] && logos[l] !== ciaDoVoo[n] && Object.keys(logos).length < 60) { logos[l] = ciaDoVoo[n]; novo = true; }
    });
    if (novo) GM_setValue('logos', logos);
  }
  const cia = function (r) { return limpo(campo(r, 'Cia Aérea')) || ciaDoVoo[limpo(campo(r, 'Voo'))] || logos[logo(r)] || ''; };
  function texto(rs) {
    const u = /ltima informa[^\n]{0,60}?\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/i.exec(document.body.innerText || '');
    return (u ? 'Ú' + u[0] + '\n' : '') + rs.map(function (r) { return COLUNAS.map(function (c) { return c === 'Cia Aérea' ? cia(r) : limpo(campo(r, c)); }).join('\t'); }).join('\n');
  }

  let caixa = null, fala = null, botao = null, espera = 0, atual = '';
  function diz(t, cor, link) {
    fala.textContent = t; fala.style.color = cor || '#fff'; fala.style.display = t ? 'block' : 'none';
    if (link) { const a = document.createElement('a'); a.href = VOPS; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Abrir o V-OPS'; a.style.cssText = 'display:block;margin-top:6px;color:#c4b5fd;font-weight:700'; fala.appendChild(a); }
  }
  function fim() { clearTimeout(espera); atual = ''; botao.disabled = false; botao.style.opacity = '1'; }
  function enviar() {
    if (atual) return;
    if (emChegadas()) return diz('Você está em Chegadas. Toque em Partidas, espere a lista e envie de novo.', '#fde68a');
    const rs = linhas();
    if (!rs.length) return diz('Não achei a lista. Espere carregar; se a janela estiver estreita, aumente e envie de novo.', '#fde68a');
    atual = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    botao.disabled = true; botao.style.opacity = '.6'; diz('Enviando ' + rs.length + ' voos…');
    espera = setTimeout(function () { fim(); diz('Lista guardada. Se o V-OPS não estiver aberto neste navegador, abra agora: ele recebe sozinho (vale por 15 minutos).', '#fde68a', true); }, 5000);
    GM_setValue(ENVIO, { id: atual, ts: Date.now(), texto: texto(rs) });
  }
  GM_addValueChangeListener(RESPOSTA, function (n, antes, r) {
    const e = GM_getValue(ENVIO, null);
    if (!caixa || !r || !e || r.id !== e.id) return;
    fim(); diz(r.msg, r.ok ? '#86efac' : '#fde68a');
  });
  function monta() {
    caixa = document.createElement('div'); caixa.id = 'vops-painel-botao';
    caixa.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483000;width:230px;font:14px/1.4 system-ui,sans-serif;text-align:left';
    fala = document.createElement('div'); fala.setAttribute('role', 'status');
    fala.style.cssText = 'display:none;margin-bottom:8px;padding:10px 12px;border-radius:12px;background:#1e1233;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.35)';
    botao = document.createElement('button'); botao.type = 'button'; botao.textContent = 'Enviar ao V-OPS';
    botao.style.cssText = 'display:block;width:100%;min-height:46px;border:0;border-radius:12px;background:#7c3aed;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35)';
    botao.addEventListener('click', enviar);
    caixa.append(fala, botao); document.body.appendChild(caixa);
  }
  /* O site troca de tela sem recarregar: o botão só aparece quando há lista de voos. Olha a tela, não o servidor. */
  setInterval(function () {
    if (document.hidden) return;
    const rs = linhas(), tem = rs.length > 0 || !!document.querySelector('button.btn-takeoff-land-primary'); anota(rs);
    if (tem && !caixa) monta();
    if (caixa) { if (!caixa.isConnected) document.body.appendChild(caixa); caixa.style.display = tem || atual ? 'block' : 'none'; }
  }, 500);
})();
