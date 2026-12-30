/* V-OPS 4.31.3 · Identificação local do preposto.
   Mantém o perfil separado dos registros operacionais e expõe uma única fonte
   de consulta para os módulos integrados: window.VOPSPreposto.get(). */
(function (root) {
  'use strict';

  var KEY = 'vops_preposto_nome';
  var PROFILE_KEY = 'vops_preposto_profile_v1';
  var initialized = false;
  var gateWasLocked = false;

  function normalize(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function words(value) {
    var name = normalize(value);
    return name ? name.split(' ') : [];
  }

  function isValid(value) {
    var parts = words(value);
    if (parts.length < 2 || normalize(value).length > 80) return false;
    return parts.every(function (part) {
      return /^\p{L}+(?:[-'’]\p{L}+)*\.?$/u.test(part);
    });
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function get() {
    try {
      var value = normalize(root.localStorage.getItem(KEY) || '');
      return isValid(value) ? value : '';
    } catch (e) {
      return '';
    }
  }

  function set(value) {
    var name = normalize(value);
    if (!isValid(name)) {
      return { ok: false, error: name.length > 80
        ? 'O nome deve ter no máximo 80 caracteres.'
        : (words(name).length < 2
          ? 'Informe pelo menos dois nomes: nome e sobrenome.'
          : 'Confira o nome informado e tente novamente.') };
    }
    try {
      root.localStorage.setItem(KEY, name);
      var profile = { name: name, updatedAt: Date.now() };
      root.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      syncToCloud(profile);
      return { ok: true, name: name };
    } catch (e) {
      return { ok: false, error: 'Não foi possível salvar neste aparelho. Verifique o armazenamento do navegador e tente novamente.' };
    }
  }

  function readProfile() { try { var p=JSON.parse(root.localStorage.getItem(PROFILE_KEY)||'null'); if(p&&isValid(p.name))return p; } catch(e) {} var n=get(); return n?{name:n,updatedAt:0}:null; }
  function syncToCloud(profile) { try { var C=root.VOPSCloud; if(C&&typeof C.savePrepostoProfile==='function') C.savePrepostoProfile(profile).then(function(r){ if(r&&r.ok){ var f=readProfile(); if(f&&f.name===profile.name){f.syncedAt=Date.now();root.localStorage.setItem(PROFILE_KEY,JSON.stringify(f));} } }); } catch(e) {} }
  function syncCloud() { var C=root.VOPSCloud; if(!C||typeof C.getPrepostoProfile!=='function')return Promise.resolve({ok:false}); return C.getPrepostoProfile().then(function(remote){ var local=readProfile(); if(remote&&isValid(remote.name)&&(!local||(Number(remote.updatedAt)||0)>(Number(local.updatedAt)||0))){ root.localStorage.setItem(KEY,remote.name);root.localStorage.setItem(PROFILE_KEY,JSON.stringify(remote));return {ok:true,source:'cloud'}; } if(local&&isValid(local.name)){syncToCloud(local);return {ok:true,source:'local'};}return {ok:false}; }).catch(function(){return {ok:false,localOnly:true};}); }

  function showGate() {
    var gate = root.document && root.document.getElementById('vops-preposto-gate');
    if (!gate) return;
    gate.hidden = false;
    gateWasLocked = root.document.body.classList.contains('lock');
    root.document.body.classList.add('lock');
    var input = root.document.getElementById('vops-preposto-gate-name');
    if (input) root.setTimeout(function () { input.focus(); }, 50);
  }

  function hideGate() {
    var gate = root.document && root.document.getElementById('vops-preposto-gate');
    if (gate) gate.hidden = true;
    if (!gateWasLocked && root.document) root.document.body.classList.remove('lock');
  }

  function gateSubmit(event) {
    if (event) event.preventDefault();
    var input = root.document.getElementById('vops-preposto-gate-name');
    var feedback = root.document.getElementById('vops-preposto-gate-feedback');
    var result = set(input ? input.value : '');
    if (!result.ok) {
      if (feedback) feedback.textContent = result.error;
      if (input) input.focus();
      return false;
    }
    if (feedback) feedback.textContent = '';
    hideGate();
    if (typeof root.toast === 'function') root.toast('Identificação do preposto salva.');
    return false;
  }

  function settingsCard() {
    var name = get();
    return '<div class="cd" id="vops-preposto-profile">' +
      '<b>Perfil do Preposto</b>' +
      '<p class="sm" style="margin-top:6px">Informe seu nome e sobrenome. Essa identificação será disponibilizada aos módulos do V-OPS que preencherem formulários do Teams ou gerarem planilhas com o responsável pelo desembarque. O nome é salvo neste aparelho e, quando você entra na conta V-OPS, sincronizado para os outros dispositivos. Pode ser alterado aqui.</p>' +
      '<label class="sm" for="vops-preposto-settings-name">Nome do preposto</label>' +
      '<input id="vops-preposto-settings-name" type="text" maxlength="80" autocomplete="name" autocapitalize="words" spellcheck="true" placeholder="Ex.: Ana da Silva" value="' + escapeHTML(name) + '">' +
      '<p id="vops-preposto-settings-feedback" class="sm" role="status" aria-live="polite">' + (name ? 'Nome cadastrado: <b>' + escapeHTML(name) + '</b>.' : 'Cadastre pelo menos dois nomes.') + '</p>' +
      '<button class="p" type="button" onclick="VOPSPreposto.saveSettings()">Salvar nome do preposto</button>' +
      '</div>';
  }

  function saveSettings() {
    var input = root.document && root.document.getElementById('vops-preposto-settings-name');
    var feedback = root.document && root.document.getElementById('vops-preposto-settings-feedback');
    var result = set(input ? input.value : '');
    if (!result.ok) {
      if (feedback) feedback.textContent = result.error;
      if (input) input.focus();
      return false;
    }
    if (input) input.value = result.name;
    if (feedback) feedback.textContent = 'Nome cadastrado: ' + result.name + '. As próximas operações utilizarão essa identificação.';
    if (typeof root.toast === 'function') root.toast('Nome do preposto atualizado.');
    return true;
  }

  function init() {
    if (initialized || !root.document) return;
    initialized = true;
    var form = root.document.getElementById('vops-preposto-gate-form');
    if (form) form.addEventListener('submit', gateSubmit);
    root.document.addEventListener('keydown', function (event) {
      var gate = root.document.getElementById('vops-preposto-gate');
      if (gate && !gate.hidden && event.key === 'Escape') event.preventDefault();
    });
    if (!get()) showGate();
  }

  var api = {
    key: KEY,
    get: get,
    getName: get,
    set: set,
    isValid: isValid,
    normalize: normalize,
    settingsCard: settingsCard,
    saveSettings: saveSettings,
    showGate: showGate,
    init: init, syncCloud: syncCloud
  };

  root.VOPSPreposto = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
