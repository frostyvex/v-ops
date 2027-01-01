/* V-OPS 4.31.3 · Identificação do preposto. Desde a 4.50.0 o perfil é da conta: a cópia do aparelho só serve para abrir sem internet.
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

  /* Nome já confirmado nesta conta. Conta nova no aparelho começa com o nome de quem usou antes, só como sugestão: esse não vale. */
  function daConta() { var p = readProfile(); return p && (p.updatedAt > 0 || p.syncedAt) ? get() : ''; }
  function avisa() { try { if (root.VOPSCloud && root.VOPSCloud.perfilMudou) root.VOPSCloud.perfilMudou(); } catch (e) {} }

  /* Campos opcionais do perfil: função, empresa e aeroporto em que a pessoa trabalha. */
  function extras(p) { p = p || {}; return { funcao: normalize(p.funcao).slice(0, 40), empresa: normalize(p.empresa).slice(0, 60), base: /^S[A-Z]{3}$/.test(p.base || '') ? p.base : '' }; }
  function perfil() { var p = readProfile() || {}, e = extras(p); e.name = get(); return e; }

  function set(value, dados) {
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
      var antes = readProfile(), profile = Object.assign(extras(dados || antes), { name: name, updatedAt: Date.now() });
      if (antes && antes.syncedAt) profile.syncedAt = antes.syncedAt;
      root.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      if (profile.syncedAt) syncToCloud(profile); else syncCloud();   /* aparelho que ainda não leu a conta: lê antes de gravar, para não apagar o que já está lá */
      avisa();
      return { ok: true, name: name };
    } catch (e) {
      return { ok: false, error: 'Não foi possível salvar neste aparelho. Verifique o armazenamento do navegador e tente novamente.' };
    }
  }

  function readProfile() { try { var p=JSON.parse(root.localStorage.getItem(PROFILE_KEY)||'null'); if(p&&isValid(p.name))return p; } catch(e) {} var n=get(); return n?{name:n,updatedAt:0}:null; }
  function syncToCloud(profile) { try { var C=root.VOPSCloud; if(C&&typeof C.savePrepostoProfile==='function') C.savePrepostoProfile(profile).then(function(r){ if(r&&r.ok){ var f=readProfile(); if(f&&f.name===profile.name&&f.updatedAt===profile.updatedAt){f.syncedAt=Date.now();root.localStorage.setItem(PROFILE_KEY,JSON.stringify(f));avisa();} } }); } catch(e) {} }
  function syncCloud() { var C=root.VOPSCloud; if(!C||typeof C.getPrepostoProfile!=='function')return Promise.resolve({ok:false}); return C.getPrepostoProfile().then(juntaNuvem).catch(function(){return {ok:false,localOnly:true};}); }
  /* Vale o perfil salvo por último. Num aparelho que nunca leu a conta, os campos vazios são completados com os da nuvem. */
  function juntaNuvem(remote) {
    var local = readProfile(), x, r = remote && isValid(remote.name) ? remote : null;
    if (r && (!local || (Number(r.updatedAt) || 0) > (Number(local.updatedAt) || 0))) { guardaDaNuvem(r, local); return { ok: true, source: 'cloud' }; }
    if (!local || !isValid(local.name)) return { ok: false };
    if (r && !local.syncedAt) { x = extras(r); ['funcao', 'empresa', 'base'].forEach(function (k) { if (!local[k] && x[k]) local[k] = x[k]; }); root.localStorage.setItem(PROFILE_KEY, JSON.stringify(local)); }
    if (!r || (Number(local.updatedAt) || 0) > (Number(r.updatedAt) || 0)) syncToCloud(local);
    else if (!local.syncedAt) { local.syncedAt = Date.now(); root.localStorage.setItem(PROFILE_KEY, JSON.stringify(local)); avisa(); }
    return { ok: true, source: 'local' };
  }
  function guardaDaNuvem(r, antes) {
    var p = Object.assign(extras(r), { name: normalize(r.name), updatedAt: Number(r.updatedAt) || 0, syncedAt: Date.now() }), velho = Object.assign(extras(antes), { name: antes ? antes.name : '' });
    root.localStorage.setItem(KEY, p.name); root.localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); avisa();
    if (p.base && p.base !== velho.base) { try { root.VOPSAero.escolher(p.base); } catch (e) {} }
    /* Configurações aberta: mostra o que chegou, sem mexer em campo que a pessoa está mudando. */
    if (!root.document) return;
    [['vops-preposto-settings-name', 'name'], ['vops-perfil-funcao', 'funcao'], ['vops-perfil-empresa', 'empresa'], ['vops-perfil-base', 'base']].forEach(function (c) { var e = root.document.getElementById(c[0]); if (e && e.value === velho[c[1]]) e.value = p[c[1]]; });
  }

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
    if (root.VOPSEmpresas) { root.VOPSEmpresas.enviar(); return false; }   /* nome, empresa, equipe e senha na mesma tela */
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
    var p = perfil(), bases = []; try { bases = root.VOPSAero.bases(); } catch (e) {}
    return '<div class="cd" id="vops-preposto-profile">' +
      '<b>Meu perfil</b><!-- Perfil do Preposto -->' +
      '<p class="sm" style="margin-top:6px">Seu nome vai para os formulários do Teams, planilhas e relatórios. O perfil fica salvo na sua conta e aparece em todos os aparelhos em que você entrar com o mesmo e-mail.</p>' +
      '<label class="sm" for="vops-preposto-settings-name">Nome e sobrenome (obrigatório)</label>' +
      '<input id="vops-preposto-settings-name" type="text" maxlength="80" autocomplete="name" autocapitalize="words" spellcheck="true" placeholder="Ex.: Ana da Silva" value="' + escapeHTML(name) + '">' +
      '<label class="sm" for="vops-perfil-funcao">Função</label><input id="vops-perfil-funcao" maxlength="40" placeholder="Ex.: Preposto" value="' + escapeHTML(p.funcao) + '">' +
      (root.VOPSEmpresas ? root.VOPSEmpresas.perfilHTML() : '<label class="sm" for="vops-perfil-empresa">Empresa em que você trabalha</label><input id="vops-perfil-empresa" maxlength="60" autocomplete="organization" placeholder="Ex.: Locatrans" value="' + escapeHTML(p.empresa) + '">') +
      (bases.length ? '<label class="sm" for="vops-perfil-base">Seu aeroporto</label><select id="vops-perfil-base"><option value="">Escolher</option>' + bases.map(function (x) { return '<option value="' + x.icao + '"' + (x.icao === p.base ? ' selected' : '') + '>' + escapeHTML(x.nome + ' · ' + x.icao) + '</option>'; }).join('') + '</select>' : '') +
      '<p id="vops-preposto-settings-feedback" class="sm" role="status" aria-live="polite">' + (name ? 'Nome cadastrado: <b>' + escapeHTML(name) + '</b>.' : 'Cadastre pelo menos dois nomes.') + '</p>' +
      '<button class="p" type="button" onclick="VOPSPreposto.saveSettings()">Salvar perfil</button>' +
      '</div>';
  }

  function saveSettings() {
    var input = root.document && root.document.getElementById('vops-preposto-settings-name');
    var feedback = root.document && root.document.getElementById('vops-preposto-settings-feedback');
    var v = function (id, k) { var e = root.document.getElementById('vops-perfil-' + id); return e ? e.value : perfil()[k]; };
    var novo = { funcao: v('funcao', 'funcao'), empresa: v('empresa', 'empresa'), base: v('base', 'base') }, mudou = novo.base && novo.base !== perfil().base;
    var result = set(input ? input.value : '', novo);
    if (!result.ok) {
      if (feedback) feedback.textContent = result.error;
      if (input) input.focus();
      return false;
    }
    if (mudou) { try { root.VOPSAero.escolher(novo.base); } catch (e) {} }
    if (input) input.value = result.name;
    if (feedback) feedback.textContent = 'Nome cadastrado: ' + result.name + '. As próximas operações utilizarão essa identificação.';
    if (typeof root.toast === 'function') root.toast('Perfil salvo.');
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
    if (!get() && !root.VOPSEmpresas) showGate();   /* com vops-empresas.js, a tela aparece depois da conta Google */
  }

  var api = {
    key: KEY,
    get: get,
    getName: get, daConta: daConta,
    perfil: perfil, extras: extras,
    set: set,
    isValid: isValid,
    normalize: normalize,
    settingsCard: settingsCard,
    saveSettings: saveSettings,
    showGate: showGate,
    init: init, syncCloud: syncCloud, recebe: juntaNuvem
  };

  root.VOPSPreposto = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
