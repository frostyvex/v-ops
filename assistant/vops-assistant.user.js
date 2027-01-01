// ==UserScript==
// @name         V-OPS Assistant
// @namespace    https://frostyvex.github.io/vops-assistant
// @updateURL    https://frostyvex.github.io/v-ops/assistant/vops-assistant.user.js
// @downloadURL  https://frostyvex.github.io/v-ops/assistant/vops-assistant.user.js
// @version      0.3.22
// @description  V-OPS Assistant MODEC: preenchimento assistido e anexo; nunca salva o formulário.
// @match        https://frostyvex.github.io/v-ops/*
// @match        https://modec.sharepoint.com/*
// @run-at       document-idle
// @noframes
// @inject-into  content
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_info
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.deleteValue
// ==/UserScript==
/* ═══ CASCA ═══ Não muda quase nunca; é igual nos dois scripts. Ao abrir o V-OPS, ela baixa de lá este mesmo arquivo e guarda o NÚCLEO novo no gerenciador de scripts.
   Em qualquer página roda o núcleo mais novo entre o guardado e o que veio neste arquivo. Assim ninguém precisa reinstalar a cada versão.
   Só o que muda o cabeçalho (@match, @grant) ou a casca exige instalar de novo: aí, e só aí, aumente CASCA nos dois scripts. */
(async function () {
  'use strict';
  const NOME = 'vdrops', ARQUIVO = 'vops-assistant.user.js', MINHA = '0.3.22', CASCA = 1;
  const SITE = 'https://frostyvex.github.io/v-ops/', GUARDA = 'nucleo-' + NOME, MARCA = 'data-nucleo-' + NOME;
  const embutido = function (GM, GM_info, GM_getValue, GM_setValue, GM_deleteValue, GM_addValueChangeListener, window) {
/*NUCLEO>*/
(async function () {
  'use strict';

  const VERSION = '0.3.22';
  const STORE_KEY = 'vops-assistant-demo-payload-v1';
  const LIVE_STORE_KEY = 'vops-assistant-live-payload-v1';
  const IMAGE_STORE_KEY = 'vops-assistant-live-image-v1';
  const IMAGE_DONE_KEY = 'vops-assistant-live-image-done-v1';
  const PENDING_KEY = 'vops-assistant-live-pending-v1';
  const SAVED_KEY = 'vops-assistant-live-saved-v1';
  const FORM_ERRORS_KEY = 'vops-assistant-form-errors-v1';
  const BETA_PAGE = false;
  const VOPS_PAGE = location.hostname === 'frostyvex.github.io' && (document.querySelector('script[src*=\"v-drops.js\"]') !== null || (document.title.includes('V-OPS') && document.querySelector('link[rel=\"manifest\"]') !== null) || /^\/v-ops(?:\/|$)/i.test(location.pathname));
  const SHAREPOINT_HOST = location.hostname === 'modec.sharepoint.com';
  const MV23_LIST_ID = '7DF668AF-10ED-41F0-B197-60DA80BCE846';
  const MODEC_TARGETS = {
    BAC: { listId:'B9786853-2C4A-402F-9BF6-A4EA74403B36', site:'/teams/TT-Jacarepagu-BACALHAU', modernPath:'/teams/TT-Jacarepagu-BACALHAU/Lists/Status de Voos/NewForm.aspx' },
    MV15: { listId:'AE2DEB22-8D27-48EB-BD4C-E2D2177C31CE', site:'/teams/TT-FaroldeSoTom-MV15MV18MV33', modernPath:'/teams/TT-FaroldeSoTom-MV15MV18MV33/Lists/Status de Voos/NewForm.aspx' },
    MV18: { listId:'E544208F-4AFC-4089-99AD-A5F4E722122B', site:'/teams/TT-FaroldeSoTom-MV18', modernPath:'/teams/TT-FaroldeSoTom-MV18/Lists/Status de Voos/NewForm.aspx' },
    MV20: { listId:'6C09042E-7B86-4881-B97D-CAE2C26B7557', site:'/teams/TT-Jacarepagu-MV20', modernPath:'/teams/TT-Jacarepagu-MV20/Lists/Status de Voos/NewForm.aspx' },
    MV22: { listId:'', site:'/teams/TT-Jacarepagu-MV22', modernPath:'/teams/TT-Jacarepagu-MV22/Lists/Status de Voos/NewForm.aspx' },
    MV23: { listId:MV23_LIST_ID, site:'/teams/TT-Jacarepagu-MV23', modernPath:'/teams/TT-Jacarepagu-MV23/Lists/Status de Voos/NewForm.aspx' },
    MV24: { listId:'B916B26E-62EE-4110-92C5-01B30476DFE1', site:'/teams/TT-Jacarepagu-MV24', modernPath:'/teams/TT-Jacarepagu-MV24/Lists/Status de Voos/NewForm.aspx' },
    MV26: { listId:'8C866DEF-12FF-47F3-B4B2-46B587C1F789', site:'/teams/TT-Jacarepagu-MV26', modernPath:'/teams/TT-Jacarepagu-MV26/Lists/Status de Voos/NewForm.aspx' },
    MV27: { listId:'C597CD08-13CC-4C46-B4B7-C37E5F855EAE', site:'/teams/TT-Jacarepagu-MV27', modernPath:'/teams/TT-Jacarepagu-MV27/Lists/Status de Voos/NewForm.aspx' },
    MV29: { listId:'D427FB76-D8E3-4D96-B08C-633C95832749', site:'/teams/TT-Maca-MV29', modernPath:'/teams/TT-Maca-MV29/Lists/Status de Voos/NewForm.aspx' },
    MV30: { listId:'47B2A38D-3F3F-4400-86D5-3BCCF93A0D36', site:'/teams/TT-Jacarepagu-MV30', modernPath:'/teams/TT-Jacarepagu-MV30/Lists/Status de Voos/NewForm.aspx' },
    MV31: { listId:'FB3C4305-EADB-4333-8E62-54A49889D897', site:'/teams/TT-CaboFrio-MV31', modernPath:'/teams/TT-CaboFrio-MV31/Lists/Status de Voos/NewForm.aspx' },
    MV32: { listId:'E11050F8-93F7-44D9-8E19-F07C827DF3F8', site:'/teams/TT-Maric-MV32', modernPath:'/teams/TT-Maric-MV32/Lists/Status de Voos/NewForm.aspx' },
    MV33: { listId:'B8ED4674-DBCD-4E56-8A72-4C99E63EE3E6', site:'/teams/TT-FaroldeSoTom-MV33', modernPath:'/teams/TT-FaroldeSoTom-MV33/Lists/Status de Voos/NewForm.aspx' },
    TEMIS: { listId:'DD36107B-3018-4374-805C-9372059B9D6D', site:'/teams/TT-Jacarepagu-TEMIS', modernPath:'/teams/TT-Jacarepagu-TEMIS/Lists/Status de Voos/NewForm.aspx' }
  };
  const MAX_AGE_MS = 15 * 60 * 1000;
  const diagnosticLog = [];
  let diagnosticRender = null;
  let diagnosticSequence = 0;

  function diagnostic(level, stage, message, details) {
    const entry = {
      id: `${Date.now()}-${++diagnosticSequence}`,
      time: new Date().toISOString(),
      level: String(level || 'INFO').toUpperCase(),
      stage: String(stage || 'GERAL'),
      message: String(message || ''),
      details: details && typeof details === 'object' ? details : undefined
    };
    diagnosticLog.push(entry);
    if (diagnosticLog.length > 120) diagnosticLog.splice(0, diagnosticLog.length - 120);
    keepFormError(entry);

    // Na página Beta, expõe somente dados técnicos e mensagens sem valores de campos.
    if ((BETA_PAGE || VOPS_PAGE) && typeof bridge !== 'undefined' && bridge) {
      try {
        bridge.setAttribute('data-vops-diagnostics', JSON.stringify(diagnosticLog.slice(-80)));
      } catch (_) {}
    }
    if (typeof diagnosticRender === 'function') {
      try { diagnosticRender(); } catch (_) {}
    }
    return entry;
  }

  // Falhas dentro do formulário do Teams ficam guardadas no gerenciador até o V-OPS abrir e levar ao registro de erros.
  // Só nome do campo, motivo e passos: nunca o valor de um campo nem o que está entre aspas.
  let formErrorsChain = Promise.resolve();
  function keepFormError(entry) {
    if (!SHAREPOINT_HOST || !/^(ERROR|WARN)$/.test(entry.level)) return;
    const d = entry.details || {}, ours = /user\.?script|user\.js|extension/i;
    if (/^(ERRO JAVASCRIPT|PROMISE)$/.test(entry.stage) && !ours.test(String(d.file || '') + String(d.origin || ''))) return; // erro da própria página da Microsoft
    if (/^Pendência no campo obrigatório/.test(entry.message)) return; // a pessoa ainda não terminou de preencher
    if (entry.level === 'WARN' && !/exige revisão|Revisão manual|não editável|não reconhecid|Não foi possível/i.test(entry.message)) return;
    const clean = value => String(value == null ? '' : value).replace(/"[^"]*"|“[^”]*”/g, '"…"').slice(0, 300);
    let unit = '';
    try { unit = String(activeModecTarget?.unit || ''); } catch (_) {}
    const now = Date.now(), details = {};
    ['error', 'reason', 'path', 'line', 'column', 'type', 'sizeKB'].forEach(key => { if (d[key] !== undefined) details[key] = typeof d[key] === 'number' ? d[key] : clean(d[key]); });
    if (d.file) details.file = clean(d.file);
    const item = {
      form: true, id: 'form-' + entry.id, time: now, level: entry.level, stage: entry.stage, message: clean(entry.message), details, version: VERSION,
      steps: diagnosticLog.slice(0, -1).filter(x => !/^(ERRO JAVASCRIPT|PROMISE)$/.test(x.stage)).slice(-8).map(x => `${Math.max(0, Math.round((now - Date.parse(x.time)) / 1000))} s antes: ${clean(x.message).slice(0, 80)}`),
      state: `no formulário do Teams${unit ? ' da ' + unit : ''}, ${navigator.onLine === false ? 'sem internet' : 'com internet'}, janela ${window.innerWidth}x${window.innerHeight}, script ${VERSION} pelo ${handlerName()}`
    };
    formErrorsChain = formErrorsChain.then(async () => {
      const list = (await gmGet(FORM_ERRORS_KEY, null) || []).filter(x => x && now - x.time < 3 * 864e5);
      if (list.some(x => x.stage === item.stage && x.message === item.message && now - x.time < 10 * 60 * 1000)) return;
      await gmSet(FORM_ERRORS_KEY, list.concat(item).slice(-20));
    }).catch(() => {});
  }

  async function deliverFormErrors() {
    try {
      const list = await gmGet(FORM_ERRORS_KEY, null);
      if (!Array.isArray(list) || !list.length) return;
      await gmDelete(FORM_ERRORS_KEY);
      diagnosticLog.push(...list);
      diagnostic('INFO', 'FORMULÁRIO DO TEAMS', `${list.length} falha(s) do formulário recebida(s).`);
    } catch (_) {}
  }

  function errorText(error) {
    if (!error) return 'Erro desconhecido';
    const name = error.name ? `${error.name}: ` : '';
    return `${name}${error.message || String(error)}`.slice(0, 700);
  }

  function runtimeBrowser() {
    const ua = navigator.userAgent || '';
    if (/EdgA|EdgiOS|Edg\//i.test(ua)) return 'Microsoft Edge';
    if (/Firefox\//i.test(ua)) return 'Firefox';
    if (/OPR\//i.test(ua)) return 'Opera';
    if (/Chrome\//i.test(ua)) return 'Chrome/Chromium';
    if (/Safari\//i.test(ua)) return 'Safari';
    return 'Navegador não identificado';
  }

  function runtimeDeviceInfo() {
    const ua = navigator.userAgent || '';
    const androidVersion = (ua.match(/Android\s+([\d.]+)/i) || [])[1];
    const iosVersion = (ua.match(/OS\s([\d_]+)\s+like\s+Mac\s+OS\s+X/i) || [])[1];
    let os = 'Sistema operacional não identificado';
    if (/Android/i.test(ua)) os = `Android${androidVersion ? ` ${androidVersion}` : ''}`;
    else if (/iPhone|iPad|iPod/i.test(ua)) os = `iOS/iPadOS${iosVersion ? ` ${iosVersion.replace(/_/g, '.')}` : ''}`;
    else if (/Windows NT/i.test(ua)) os = 'Windows';
    else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    let formFactor = 'tipo de dispositivo não identificado';
    if (/iPhone|iPod|Android.*Mobile/i.test(ua)) formFactor = 'celular';
    else if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) formFactor = 'tablet';
    else if (/Windows|Macintosh|X11|Linux/i.test(ua)) formFactor = 'computador';

    // Browsers may intentionally hide the exact hardware model. Do not infer it.
    let model = 'não disponibilizado pelo navegador';
    const modelMatch = ua.match(/Android[^;)]*;\s*([^;)]+? Build\/[A-Za-z0-9.]+|SM-[A-Z0-9]+)/i);
    if (modelMatch) model = modelMatch[1].replace(/\s+Build\/.*/, '').trim();
    return { os, formFactor, model, touchPoints: Number(navigator.maxTouchPoints || 0) };
  }

  function formatDiagnosticEntry(entry) {
    const stamp = entry.time ? new Date(entry.time).toLocaleTimeString() : '--:--:--';
    const details = entry.details ? ` | ${JSON.stringify(entry.details)}` : '';
    return `[${stamp}] [${entry.level}] [${entry.stage}] ${entry.message}${details}`;
  }

  async function copyDiagnosticText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return;
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) throw new Error('O navegador não permitiu copiar automaticamente. Selecione o texto do log manualmente.');
  }

  async function gmGet(key, fallback) {
    if (typeof GM_getValue === 'function') return GM_getValue(key, fallback);
    if (typeof GM !== 'undefined' && typeof GM.getValue === 'function') return await GM.getValue(key, fallback);
    throw new Error('Armazenamento do gerenciador indisponível.');
  }

  async function gmSet(key, value) {
    if (typeof GM_setValue === 'function') return GM_setValue(key, value);
    if (typeof GM !== 'undefined' && typeof GM.setValue === 'function') return await GM.setValue(key, value);
    throw new Error('Armazenamento do gerenciador indisponível.');
  }

  async function gmDelete(key) {
    if (typeof GM_deleteValue === 'function') return GM_deleteValue(key);
    if (typeof GM !== 'undefined' && typeof GM.deleteValue === 'function') return await GM.deleteValue(key);
    throw new Error('Armazenamento do gerenciador indisponível.');
  }

  // Ponte DOM por atributos observados. Evita depender de postMessage/CustomEvent
  // entre o contexto isolado do userscript e o JavaScript da página.
  const BRIDGE_ID = 'vops-assistant-bridge-v1';
  const bridgeHandlers = new Map();
  let bridgeLastRequest = '';

  function bridgeNode() {
    let node = document.getElementById(BRIDGE_ID);
    if (!node) {
      node = document.createElement('div');
      node.id = BRIDGE_ID;
      node.hidden = true;
      node.setAttribute('aria-hidden', 'true');
      (document.documentElement || document.body).appendChild(node);
    }
    return node;
  }

  const bridge = (BETA_PAGE || VOPS_PAGE) ? bridgeNode() : null;

  function emit(name, detail) {
    if (!bridge) return;
    try {
      bridge.setAttribute('data-vops-response', JSON.stringify({
        id: String(Date.now()),
        name,
        detail: detail || {}
      }));
    } catch (_) {}
  }

  function listen(name, callback) {
    if (!bridge) return;
    bridgeHandlers.set(name, callback);
    if (!bridge.__vopsObserverStarted) {
      bridge.__vopsObserverStarted = true;
      const observer = new MutationObserver(() => {
        const raw = bridge.getAttribute('data-vops-request');
        if (!raw || raw === bridgeLastRequest) return;
        bridgeLastRequest = raw;
        let message;
        try { message = JSON.parse(raw); } catch (_) { return; }
        if (!message || !message.name) return;
        const handler = bridgeHandlers.get(message.name);
        if (handler) handler({ detail: JSON.stringify(message.detail || {}) });
      });
      observer.observe(bridge, { attributes: true, attributeFilter: ['data-vops-request'] });
    }
  }

  function parseDetail(event) {
    try { return typeof event.detail === 'string' ? JSON.parse(event.detail) : (event.detail || {}); }
    catch (_) { return {}; }
  }

  function handlerName() {
    try {
      if (typeof GM_info !== 'undefined' && GM_info.scriptHandler) return GM_info.scriptHandler;
      if (typeof GM !== 'undefined' && GM.info && GM.info.scriptHandler) return GM.info.scriptHandler;
    } catch (_) {}
    return 'gerenciador de scripts';
  }

  // Sinal de diagnóstico visível ao DOM da página. Se este atributo não
  // aparecer no Beta, o userscript não chegou a executar nessa página.
  if ((BETA_PAGE || VOPS_PAGE) && bridge) {
    try {
      bridge.setAttribute('data-vops-userscript-ready', JSON.stringify({
        version: VERSION,
        manager: handlerName(),
        startedAt: Date.now()
      }));
    } catch (_) {}
  }

  function normalizeListId(value) {
    return String(value || '').replace(/[{}]/g, '').trim().toUpperCase();
  }

  function safeDecode(value) {
    let result = String(value || '');
    for (let i = 0; i < 2; i++) {
      try {
        const decoded = decodeURIComponent(result);
        if (decoded === result) break;
        result = decoded;
      } catch (_) {
        break;
      }
    }
    return result;
  }

  // Retorna uma unidade apenas quando site/rota e identificador da lista coincidem.
  function detectModecTarget() {
    if (!SHAREPOINT_HOST) return false;
    const path = safeDecode(location.pathname).replace(/\\/g, '/');
    const isLegacyForm = /\/_layouts\/15\/listform\.aspx$/i.test(path);
    const params = new URL(location.href).searchParams;
    const queryListId = normalizeListId(params.get('ListId'));
    if (isLegacyForm && queryListId) {
      for (const [unit, target] of Object.entries(MODEC_TARGETS)) {
        if (!target.listId || normalizeListId(target.listId) !== queryListId) continue;
        if (path.toLowerCase().startsWith(target.site.toLowerCase() + '/')) return { unit, listId: normalizeListId(target.listId) };
      }
    }
    for (const [unit, target] of Object.entries(MODEC_TARGETS)) {
      if (!target.modernPath || path.toLowerCase() !== target.modernPath.toLowerCase()) continue;
      const listPath = params.get('id');
      const expectedListPath = target.modernPath.toLowerCase().replace(/\/newform\.aspx$/i, '');
      if (listPath && !safeDecode(listPath).toLowerCase().replace(/\\/g, '/').includes(expectedListPath)) continue;
      // MV22 ainda não tem código de lista conhecido: nela, vale só o caminho exato da página.
      if (queryListId && target.listId && queryListId !== normalizeListId(target.listId)) continue;
      return { unit, listId: normalizeListId(target.listId) };
    }
    // Endereço sem o código da lista: vale o código que a própria página informa, se for o da unidade dona do site.
    if (!queryListId && (isLegacyForm || /\/newform\.aspx$/i.test(path))) {
      const pageListId = listIdFromPage();
      for (const [unit, target] of Object.entries(MODEC_TARGETS)) {
        if (pageListId && target.listId && normalizeListId(target.listId) === pageListId && path.toLowerCase().startsWith(target.site.toLowerCase() + '/')) return { unit, listId: pageListId };
      }
    }
    return null;
  }

  function listIdFromPage() {
    if (typeof document === 'undefined') return '';
    for (const script of Array.from(document.scripts || [])) {
      const found = String(script.textContent || '').match(/["']?listId["']?\s*:\s*["']\{?([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\}?["']/i);
      if (found) return normalizeListId(found[1]);
    }
    return '';
  }

  if (BETA_PAGE || VOPS_PAGE) {
    diagnostic('INFO', 'INICIALIZAÇÃO', 'Userscript executado na página Beta.', {
      version: VERSION, manager: handlerName(), browser: runtimeBrowser()
    });
    deliverFormErrors();
    window.addEventListener('focus', deliverFormErrors);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) deliverFormErrors(); });
    listen('vops-assistant-ping', () => {
      diagnostic('INFO', 'COMUNICAÇÃO', 'Pedido de verificação recebido da página Beta.');
      emit('vops-assistant-pong', { ok: true, version: VERSION, manager: handlerName() });
      diagnostic('SUCCESS', 'COMUNICAÇÃO', 'Resposta de verificação enviada.');
    });

    listen('vops-assistant-send-demo', async event => {
      const payload = parseDetail(event);
      diagnostic('INFO', 'PACOTE DEMO', 'Pedido de armazenamento recebido.');
      if (payload.schema !== 'vops-assistant-demo/1' || payload.mode !== 'DEMO') {
        diagnostic('ERROR', 'PACOTE DEMO', 'Pacote rejeitado: esquema ou modo inválido.');
        emit('vops-assistant-demo-saved', { ok: false, error: 'Somente pacotes DEMO são aceitos nesta versão.' });
        return;
      }
      if (payload.target?.unit !== 'MV23' || normalizeListId(payload.target?.listId) !== MV23_LIST_ID) {
        diagnostic('ERROR', 'PACOTE DEMO', 'Pacote rejeitado: destino não corresponde à lista MV23.');
        emit('vops-assistant-demo-saved', { ok: false, error: 'Destino de teste não reconhecido.' });
        return;
      }

      const safePayload = {
        schema: 'vops-assistant-demo/1',
        mode: 'DEMO',
        createdAt: Date.now(),
        expiresAt: Date.now() + MAX_AGE_MS,
        target: { company: 'MODEC', unit: 'MV23', listId: MV23_LIST_ID },
        fields: {
          atendimento: 'DEMO-VOPS-0001',
          dataVoo: '2099-01-01T00:00',
          tipoVoo: 'Regular',
          unidade: 'MV23 - FPSP',
          aeronave: 'DEMO-000',
          companhia: 'TESTE',
          modelo: 'DADO FICTÍCIO',
          troca: '0 x 0',
          malote: 'Não',
          descMalote: 'Não se aplica - teste fictício.',
          noShow: 'Não',
          descNoShow: 'Não se aplica - teste fictício.',
          material: 'Não',
          descMaterial: 'Não se aplica - teste fictício.',
          decolagem: '2099-01-01T00:00',
          pouso: '2099-01-01T02:40',
          preposto: 'USUÁRIO DE TESTE',
          observacoes: 'DADOS FICTÍCIOS. NÃO ENVIAR.',
          transferido: 'Não',
          desembarque: 'Aguardando print DEMO'
        }
      };

      try {
        await gmSet(STORE_KEY, safePayload);
        diagnostic('SUCCESS', 'PACOTE DEMO', 'Pacote fictício armazenado no Tampermonkey.', {
          unit: 'MV23', fields: Object.keys(safePayload.fields).length, ttlMinutes: 15
        });
        emit('vops-assistant-demo-saved', { ok: true, version: VERSION, expiresAt: safePayload.expiresAt });
      } catch (error) {
        diagnostic('ERROR', 'PACOTE DEMO', 'Falha ao armazenar pacote fictício.', { error: errorText(error) });
        emit('vops-assistant-demo-saved', { ok: false, error: String(error?.message || error) });
      }
    });

    listen('vops-assistant-send-live', async event => {
      const payload = parseDetail(event);
      diagnostic('INFO', 'V-DROPS', 'Pacote real recebido do V-OPS; validando estrutura.');
      const expectedTarget = MODEC_TARGETS[String(payload.target?.unit || '').trim().toUpperCase()];
      if (payload.schema !== 'vops-assistant-live/1' || payload.mode !== 'LIVE' || payload.target?.company !== 'MODEC' || !expectedTarget || String(payload.fields?.unidade || '').trim().toUpperCase() !== String(payload.target?.unit || '').trim().toUpperCase() || normalizeListId(payload.target?.listId) !== normalizeListId(expectedTarget.listId)) {
        diagnostic('ERROR', 'V-DROPS', 'Pacote rejeitado: esquema, modo ou destino inválido.');
        emit('vops-assistant-live-saved', { ok: false, error: 'Pacote LIVE inválido ou destino não suportado.' });
        return;
      }
      const required = ['atendimento','dataVoo','tipoVoo','aeronave','companhia','modelo','preposto','decolagem','pouso','desembarque'];
      const missing = required.filter(k => !String(payload.fields?.[k] ?? '').trim());
      if (missing.length) {
        emit('vops-assistant-live-saved', { ok: false, error: 'Campos ausentes: ' + missing.join(', ') });
        diagnostic('WARN', 'V-DROPS', 'Pacote LIVE incompleto.', { missing });
        return;
      }
      const safe = { schema:'vops-assistant-live/1', mode:'LIVE', createdAt:Date.now(), expiresAt:Math.min(Number(payload.expiresAt)||Date.now()+MAX_AGE_MS,Date.now()+MAX_AGE_MS), target:{company:'MODEC',unit:String(payload.target.unit).trim().toUpperCase(),listId:normalizeListId(expectedTarget.listId)}, fields:payload.fields, meta:payload.meta||{} };
      try { await gmSet(LIVE_STORE_KEY, safe); await gmDelete(STORE_KEY); diagnostic('SUCCESS','V-DROPS','Pacote real armazenado no gerenciador.',{unit:safe.target.unit,fieldCount:Object.keys(safe.fields).length,ttlMinutes:15}); emit('vops-assistant-live-saved',{ok:true,expiresAt:safe.expiresAt}); }
      catch(error){diagnostic('ERROR','V-DROPS','Falha ao armazenar pacote real.',{error:errorText(error)});emit('vops-assistant-live-saved',{ok:false,error:errorText(error)});}
    });
    listen('vops-assistant-send-image', async event => {
      const payload = parseDetail(event);
      diagnostic('INFO', 'ANEXO V-DROPS', 'Imagem recebida do V-OPS; validando arquivo.');
      const dataUrl = String(payload.dataUrl || '');
      if (payload.schema !== 'vops-assistant-image/1' || payload.mode !== 'IMAGE' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dataUrl) || dataUrl.length > 11*1024*1024) {
        emit('vops-assistant-image-saved', {ok:false,error:'Imagem inválida, formato não suportado ou arquivo acima do limite.'});
        diagnostic('ERROR','ANEXO V-DROPS','Imagem recusada por validação de formato/tamanho.');
        return;
      }
      const safe = {schema:'vops-assistant-image/1',mode:'IMAGE',createdAt:Date.now(),expiresAt:Math.min(Number(payload.expiresAt)||Date.now()+MAX_AGE_MS,Date.now()+MAX_AGE_MS),fileName:String(payload.fileName||'relatorio-desembarque.png').replace(/[^a-zA-Z0-9._-]/g,'_'),dataUrl,meta:payload.meta||{}};
      try { await gmSet(IMAGE_STORE_KEY,safe); await gmDelete(IMAGE_DONE_KEY); diagnostic('SUCCESS','ANEXO V-DROPS','Imagem armazenada temporariamente no gerenciador.',{fileName:safe.fileName,sizeKB:Math.round(dataUrl.length*0.75/1024),ttlMinutes:15}); emit('vops-assistant-image-saved',{ok:true,fileName:safe.fileName,expiresAt:safe.expiresAt}); }
      catch(error){diagnostic('ERROR','ANEXO V-DROPS','Falha ao armazenar imagem.',{error:errorText(error)});emit('vops-assistant-image-saved',{ok:false,error:errorText(error)});}
    });

    // Devolve ao V-OPS a imagem que está mesmo guardada, só para o voo que perguntou, para a pessoa conferir.
    listen('vops-assistant-get-image', async event => {
      const atendimentoId = String(parseDetail(event).atendimentoId || '');
      try {
        const image = await gmGet(IMAGE_STORE_KEY, null);
        if (atendimentoId && image && image.schema === 'vops-assistant-image/1' && Number(image.expiresAt) > Date.now() && String(image.meta?.atendimentoId || '') === atendimentoId) {
          emit('vops-assistant-image-current', { ok: true, atendimentoId, dataUrl: image.dataUrl, createdAt: image.createdAt, expiresAt: image.expiresAt });
          return;
        }
        const done = await gmGet(IMAGE_DONE_KEY, null);
        const attached = !!done && String(done.atendimentoId || '') === atendimentoId && Date.now() - Number(done.at) < 12 * 60 * 60 * 1000;
        emit('vops-assistant-image-current', { ok: false, atendimentoId, attachedAt: attached ? Number(done.at) : 0 });
      } catch (error) {
        diagnostic('WARN', 'ANEXO V-DROPS', 'Não foi possível ler a imagem guardada.', { error: errorText(error) });
        emit('vops-assistant-image-current', { ok: false, atendimentoId });
      }
    });

    // Formulários que a pessoa confirmou ter salvo, para o V-OPS marcar no voo. Saem daqui quando ele avisa que marcou.
    listen('vops-assistant-get-saved', async event => {
      try {
        const saved = Object.assign({}, await gmGet(SAVED_KEY, null));
        const marked = parseDetail(event).marked;
        if (Array.isArray(marked) && marked.length) {
          marked.forEach(item => { if (item && saved[item.id] && Number(saved[item.id].at) === Number(item.at)) delete saved[item.id]; });
          await gmSet(SAVED_KEY, saved);
        }
        emit('vops-assistant-saved-list', { ok: true, list: Object.keys(saved).map(id => ({ id, at: Number(saved[id].at) })) });
      } catch (error) {
        diagnostic('WARN', 'FORMULÁRIO SALVO', 'Não foi possível ler os formulários salvos.', { error: errorText(error) });
      }
    });

    listen('vops-assistant-clear-demo', async () => {
      diagnostic('INFO', 'PACOTE DEMO', 'Pedido para limpar pacote recebido.');
      try {
        await gmDelete(STORE_KEY);
        diagnostic('SUCCESS', 'PACOTE DEMO', 'Pacote fictício removido do Tampermonkey.');
        emit('vops-assistant-demo-cleared', { ok: true });
      } catch (error) {
        diagnostic('ERROR', 'PACOTE DEMO', 'Falha ao remover pacote fictício.', { error: errorText(error) });
        emit('vops-assistant-demo-saved', { ok: false, error: String(error?.message || error) });
      }
    });
    return;
  }

  if (!SHAREPOINT_HOST) return;

  // ── "O formulário foi salvo corretamente?" ──
  // Fica numa caixa própria, fora do painel: depois de salvar, o Teams troca de página e o painel não existe mais.
  const ASK_DELAY_MS = 3000;
  const PENDING_MAX_MS = 60 * 60 * 1000;
  const VOPS_URL = 'https://frostyvex.github.io/v-ops/';
  let askHost = null, askTimer = 0, filledHere = false;
  let onAskLayout = () => {}, onAskOpen = () => {}, onSaved = () => {}; // o painel preenche quando existe

  const readPending = async () => {
    const pending = await gmGet(PENDING_KEY, null);
    return pending && pending.atendimentoId && Date.now() - Number(pending.at) < PENDING_MAX_MS ? pending : null;
  };

  function closeAsk() { if (askHost) askHost.remove(); askHost = null; onAskLayout(); }

  function askBox(title, text, buttons) {
    closeAsk();
    askHost = document.createElement('div');
    askHost.id = 'vops-drops-salvo';
    askHost.style.cssText = 'position:fixed;z-index:2147483647;right:12px;bottom:12px;width:min(390px,calc(100vw - 24px));';
    const shadow = askHost.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>*{box-sizing:border-box}.caixa{background:#211A2E;color:#fff;border:2px solid #65DCC0;border-radius:16px;padding:14px;font:15px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 12px 36px #0005}b{font-size:17px}p{margin:6px 0 12px;color:#e8def6}.bs{display:flex;gap:8px}button{flex:1;min-height:48px;border:0;border-radius:10px;padding:10px;font:700 15px system-ui,-apple-system,sans-serif;background:#493c59;color:#fff;cursor:pointer}button.p{background:#65DCC0;color:#211A2E}button:focus-visible{outline:3px solid #A78BFA;outline-offset:2px}</style>
      <div class="caixa" role="status" aria-live="polite"><b></b><p></p><div class="bs"></div></div>`;
    shadow.querySelector('b').textContent = title;
    shadow.querySelector('p').textContent = text;
    buttons.forEach(([label, run, main]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = label; if (main) button.className = 'p';
      button.addEventListener('click', run);
      shadow.querySelector('.bs').appendChild(button);
    });
    (document.body || document.documentElement).appendChild(askHost);
    onAskLayout();
  }

  // Igual ao botão da Petrobras: fecha esta aba se o navegador deixar; senão abre o V-OPS aqui, já no voo.
  // Firefox pelo ícone: o formulário abre numa janela com X, que o navegador não deixa fechar por aqui. Abrir o V-OPS nela
  // criaria um segundo V-OPS; o original está logo atrás, então a pessoa só toca no X.
  const X_TEXT = 'Toque no X lá em cima, no canto da tela. O V-OPS está aberto logo atrás.';
  async function backToVops(atendimentoId, withX) {
    if (withX) { askBox('Para voltar ao V-OPS', X_TEXT, [['Entendi', closeAsk, true]]); return; }
    try { window.close(); } catch (_) {}
    await new Promise(resolve => setTimeout(resolve, 700));
    location.href = VOPS_URL + (/^[\w-]+$/.test(String(atendimentoId || '')) ? '#' + atendimentoId : '');
  }

  async function askIfSaved() {
    const pending = await readPending();
    if (!pending || (askHost && askHost.isConnected)) return;
    onAskOpen();
    askBox('O formulário foi salvo corretamente?', `${pending.label}. Confira, toque em Salvar no formulário e depois responda aqui.`, [
      ['Não', () => {
        // Preenchido nesta página: a próxima ainda pergunta, porque só se chega nela salvando. Fora dela, "não" encerra as perguntas.
        if (!filledHere) gmSet(PENDING_KEY, { ...pending, no: true }).catch(() => {});
        diagnostic('INFO', 'FORMULÁRIO SALVO', 'A pessoa respondeu que o formulário ainda não foi salvo.');
        askBox('Ainda não foi salvo', 'Tudo bem, nada foi apagado. Veja se algum campo mostra aviso e toque em Salvar. Quando salvar, avise aqui.', [
          ['Fechar', closeAsk],
          ['Já salvei', () => confirmSaved(pending), true]
        ]);
      }],
      ['Sim, foi salvo', () => confirmSaved(pending), true]
    ]);
  }

  function scheduleAsk(delay) {
    clearTimeout(askTimer);
    askTimer = setTimeout(() => { askIfSaved().catch(error => diagnostic('WARN', 'FORMULÁRIO SALVO', 'Não foi possível perguntar se foi salvo.', { error: errorText(error) })); }, delay);
  }

  async function confirmSaved(pending) {
    clearTimeout(askTimer);
    try {
      const saved = Object.assign({}, await gmGet(SAVED_KEY, null));
      Object.keys(saved).forEach(id => { if (Date.now() - Number(saved[id].at) > 7 * 24 * 60 * 60 * 1000) delete saved[id]; });
      saved[pending.atendimentoId] = { at: Date.now() };
      await gmSet(SAVED_KEY, saved);
      // Só limpa o que é deste voo: a pessoa pode já ter mandado os dados de outro.
      const live = await gmGet(LIVE_STORE_KEY, null), image = await gmGet(IMAGE_STORE_KEY, null);
      if (live && String(live.meta?.atendimentoId || '') === pending.atendimentoId) await gmDelete(LIVE_STORE_KEY);
      if (image && String(image.meta?.atendimentoId || '') === pending.atendimentoId) await gmDelete(IMAGE_STORE_KEY);
      await gmDelete(PENDING_KEY);
    } catch (error) {
      diagnostic('ERROR', 'FORMULÁRIO SALVO', 'Falha ao registrar que o formulário foi salvo.', { error: errorText(error) });
      askBox('Não consegui registrar', 'O V-Drops não conseguiu guardar a confirmação. Tente de novo.', [['Tentar de novo', () => confirmSaved(pending), true]]);
      return;
    }
    diagnostic('SUCCESS', 'FORMULÁRIO SALVO', 'A pessoa confirmou que salvou; dados do voo limpos do V-Drops.');
    onSaved();
    if (pending.withX) { askBox('✓ Formulário salvo', 'Os dados deste voo já saíram do V-Drops. ' + X_TEXT, [['Entendi', closeAsk, true]]); return; }
    askBox('✓ Formulário salvo', 'Os dados deste voo já saíram do V-Drops. O V-OPS vai mostrar o dia e a hora em que foi salvo.', [
      ['Ficar aqui', closeAsk],
      ['Voltar ao V-OPS', () => backToVops(pending.atendimentoId), true]
    ]);
  }

  // Página nova com um formulário preenchido há pouco: o Teams trocou de página, quase sempre porque salvou.
  readPending().then(pending => { if (pending && !pending.no) scheduleAsk(1200); }).catch(() => {});

  const activeModecTarget = detectModecTarget() || await waitForModecForm();

  // O formulário pode trocar de endereço depois de aberto. Continua conferindo e, se houver dados do V-Drops
  // esperando e a página não for reconhecida, avisa na tela em vez de ficar calado.
  function waitForModecForm() {
    diagnostic('INFO', 'PÁGINA DO TEAMS', 'Página aberta ainda não é um formulário Novo item reconhecido.', pageAddressInfo());
    return new Promise(resolve => {
      const started = Date.now();
      let notice = null, dismissed = false, checking = false;
      const timer = setInterval(async () => {
        if (checking) return;
        checking = true;
        try {
          const found = detectModecTarget();
          if (found) { clearInterval(timer); if (notice) notice.remove(); resolve(found); return; }
          if (dismissed || Date.now() - started < 4000) return;
          const live = await gmGet(LIVE_STORE_KEY, null);
          const waiting = !!live && live.schema === 'vops-assistant-live/1' && live.mode === 'LIVE' && Number(live.expiresAt) > Date.now();
          if (!waiting || await readPending()) { if (notice) notice.remove(); notice = null; return; }
          if (!notice || !notice.isConnected) notice = showUnrecognizedNotice(String(live.target?.unit || ''), () => { dismissed = true; });
        } catch (error) {
          clearInterval(timer);
          diagnostic('ERROR', 'PÁGINA DO TEAMS', 'Falha ao procurar os dados do V-Drops.', { error: errorText(error) });
        } finally { checking = false; }
      }, 700);
    });
  }

  // Só caminho, nomes dos parâmetros e código da lista: nenhum valor do voo.
  function pageAddressInfo() {
    const params = new URL(location.href).searchParams;
    return {
      path: safeDecode(location.pathname).slice(0, 180), params: Array.from(params.keys()).slice(0, 12).join(','),
      listId: normalizeListId(params.get('ListId')).slice(0, 36), pageListId: listIdFromPage()
    };
  }

  function showUnrecognizedNotice(unit, onClose) {
    const host = document.createElement('div');
    host.id = 'vops-assistant-aviso';
    host.style.cssText = 'position:fixed;z-index:2147483647;right:12px;bottom:12px;width:min(370px,calc(100vw - 24px));';
    const box = host.attachShadow({ mode: 'open' });
    box.innerHTML = `<style>div{background:#211A2E;color:#fff;border:1px solid #A78BFA;border-radius:16px;padding:14px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 12px 36px #0005}p{margin:6px 0 12px}button{min-height:44px;border:0;border-radius:10px;padding:10px 14px;margin-right:8px;font:700 14px system-ui,sans-serif;background:#65DCC0;color:#211A2E}#x{background:#493c59;color:#fff}</style>
      <div role="status"><b>V-Drops ${VERSION}</b><p></p><button id="c" type="button">Copiar diagnóstico</button><button id="x" type="button">Fechar</button></div>`;
    box.querySelector('p').textContent = `Os dados${unit ? ' da ' + unit : ''} chegaram, mas não reconheci esta página como o formulário dela. Se este é o formulário certo, copie o diagnóstico e envie para o suporte do V-OPS.`;
    diagnostic('WARN', 'PÁGINA DO TEAMS', 'Há dados do V-Drops esperando, mas a página não foi reconhecida.', { unit, ...pageAddressInfo() });
    box.getElementById('c').addEventListener('click', async event => {
      const button = event.currentTarget;
      try { await copyDiagnosticText(diagnosticText()); button.textContent = 'Copiado!'; } catch (_) { button.textContent = 'Não consegui copiar'; }
    });
    box.getElementById('x').addEventListener('click', () => { onClose(); host.remove(); });
    (document.body || document.documentElement).appendChild(host);
    return host;
  }

  diagnostic('SUCCESS', 'PÁGINA DO TEAMS', 'Formulário Novo item da unidade MODEC reconhecido.', {
    unit: activeModecTarget.unit,
    browser: runtimeBrowser(), path: safeDecode(location.pathname).slice(0, 180)
  });

  async function readPayload() {
    diagnostic('INFO', 'PACOTE DEMO', 'Consultando pacote fictício armazenado.');
    try {
      const live = await gmGet(LIVE_STORE_KEY, null);
      const demo = await gmGet(STORE_KEY, null);
      const payload = live && live.schema === 'vops-assistant-live/1' && live.mode === 'LIVE' ? live : demo;
      if (!payload || !((payload.schema === 'vops-assistant-live/1' && payload.mode === 'LIVE') || (payload.schema === 'vops-assistant-demo/1' && payload.mode === 'DEMO'))) {
        diagnostic('WARN', 'PACOTE', 'Nenhum pacote LIVE ou DEMO válido foi encontrado.'); return null;
      }
      if (!payload.expiresAt || Date.now() > Number(payload.expiresAt)) {
        await gmDelete(payload.mode === 'LIVE' ? LIVE_STORE_KEY : STORE_KEY);
        diagnostic('WARN', 'PACOTE', 'Pacote expirado e removido.'); return null;
      }
      diagnostic('SUCCESS', payload.mode === 'LIVE' ? 'V-DROPS' : 'PACOTE DEMO', payload.mode === 'LIVE' ? 'Pacote real do V-OPS carregado.' : 'Pacote DEMO válido carregado.', {unit:payload.target?.unit||'indefinida',fieldCount:Object.keys(payload.fields||{}).length});
      return payload;
    } catch (error) {
      diagnostic('ERROR', 'PACOTE DEMO', 'Falha ao ler o armazenamento do Tampermonkey.', { error: errorText(error) });
      return null;
    }
  }

  const shadowHost = document.createElement('div');
  shadowHost.id = 'vops-assistant-beta-host';
  shadowHost.style.cssText = 'position:fixed;z-index:2147483647;right:12px;bottom:12px;width:min(390px,calc(100vw - 24px));font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;';
  (document.body || document.documentElement).appendChild(shadowHost);
  const root = shadowHost.attachShadow({ mode: 'open' });
  // Se o formulário redesenhar a página e levar a janela junto, ela volta.
  setInterval(() => { if (!shadowHost.isConnected) (document.body || document.documentElement).appendChild(shadowHost); }, 1000);

  // Altura que cabe na parte visível da tela: no tablet, 100vh conta também o que as barras do navegador escondem.
  const fitPanel = () => {
    const visible = Math.min(window.innerHeight || 640, window.visualViewport ? window.visualViewport.height : Infinity);
    const ask = askHost && askHost.isConnected ? askHost.offsetHeight + 10 : 0; // a pergunta fica embaixo; o painel sobe
    shadowHost.style.bottom = `${12 + ask}px`;
    shadowHost.style.setProperty('--vops-h', `${Math.max(ask ? 120 : 220, Math.min(620, Math.floor(visible - 24 - ask)))}px`);
  };
  onAskLayout = fitPanel;
  fitPanel();
  window.addEventListener('resize', fitPanel);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitPanel);

  root.innerHTML = `
    <style>
      *{box-sizing:border-box}.panel{background:#211A2E;color:#fff;border:1px solid #A78BFA;border-radius:16px;box-shadow:0 12px 36px #0005;overflow:hidden;font-size:14px;display:flex;flex-direction:column;max-height:var(--vops-h,80vh)}
      .head{padding:12px 14px;background:linear-gradient(110deg,#5426A8,#7041C6);display:flex;align-items:center;justify-content:space-between;gap:8px}
      .brand{font-weight:800;font-size:14px}.beta{font-size:10px;border:1px solid #ffffff80;border-radius:999px;padding:3px 7px}
      .head,.foot{flex:none}.foot{display:flex;flex-wrap:wrap;gap:8px;padding:10px 14px;border-top:1px solid #514064;background:#211A2E}.foot .btn{flex:1}.body{padding:13px 14px;overflow:auto;min-height:0;overscroll-behavior:contain}.dados{margin-top:10px}.dados summary{cursor:pointer;padding:10px 0;font-weight:700}.warning{background:#513d1d;color:#ffe5b5;border:1px solid #97713a;padding:8px 9px;border-radius:9px;font-weight:800;font-size:11px;letter-spacing:.02em}
      .muted{color:#d1c6e1;font-size:11px;margin:8px 0}.rows{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}.item{background:#342747;border:1px solid #514064;border-radius:8px;padding:7px;min-width:0}.k{color:#c0afd9;font-size:10px}.v{font-weight:700;overflow-wrap:anywhere;font-size:12px;margin-top:2px}
      .result{margin-top:10px;background:#173b32;color:#c7f6e8;border-radius:8px;padding:8px;font-size:11px}.actions{display:flex;gap:8px;margin-top:10px}.btn{border:0;border-radius:9px;padding:10px 12px;min-height:44px;font-weight:800;cursor:pointer;font-size:14px}.btn:disabled{opacity:.55;cursor:wait}.fill{background:#65DCC0;color:#211A2E;width:100%}.attach{background:#a78bfa;color:#211A2E;width:100%}.secondary{background:#493c59;color:#fff;width:100%}.hint{font-size:10px;color:#cfc4dc;line-height:1.45;margin-top:7px}.clear{background:#A78BFA;color:#211A2E}.close{background:#493c59;color:#fff}.fill-result{margin-top:8px;background:#30233e;border:1px solid #514064;border-radius:8px;padding:8px;color:#e8def6;font-size:13px;line-height:1.45}.preflight{margin-top:8px;border:1px solid #514064;border-radius:8px;padding:9px;font-size:13px;line-height:1.5;white-space:pre-line;color:#e8def6;background:#241c30}.preflight-ready{border-color:#65DCC0;background:#173b32;color:#c7f6e8}.preflight-blocked{border-color:#d9a441;background:#3b2d18;color:#ffe3a8}.empty{padding:14px;color:#e1d9ec}.hidden{display:none!important}.reopen-wrap{display:flex;justify-content:flex-end}.reopen{background:#5426A8;color:#fff;border:1px solid #A78BFA;border-radius:10px;padding:11px 15px;font-weight:800;font-size:12px;box-shadow:0 8px 24px #0005;cursor:pointer;min-width:104px;min-height:42px}.reopen:focus-visible{outline:3px solid #65DCC0;outline-offset:2px}
      .diag{margin-top:10px;border:1px solid #514064;border-radius:9px;background:#191322;padding:8px}.diag-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:800;font-size:11px}.diag-count{color:#c0afd9;font-weight:500}.diag-log{margin:7px 0 0;max-height:135px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:10px/1.45 ui-monospace,Consolas,monospace;color:#ddd2eb}.diag-actions{display:flex;gap:6px;margin-top:7px}.diag-actions .btn{flex:1;font-size:10px;padding:7px 5px}
      .shot{display:flex;gap:10px;align-items:center;margin-top:10px;background:#30233e;border:1px solid #514064;border-radius:9px;padding:8px;font-size:13px;line-height:1.45;color:#e8def6}.shot.ok{border-color:#65DCC0}.shot-open{flex:0 0 42%;padding:0;border:0;border-radius:7px;background:#F2F4F7;overflow:hidden;cursor:zoom-in;line-height:0}.shot-open canvas{display:block;width:100%;height:auto;max-height:200px;object-fit:contain}.shot-text{min-width:0;overflow-wrap:anywhere}
      .zoom{position:fixed;inset:0;z-index:2;background:#090611f2;display:flex;flex-direction:column;align-items:center;gap:10px;padding:12px}.zoom-bar{flex:none;display:flex;gap:10px}.zoom-box{min-height:0;max-width:100%;overflow:auto;background:#F2F4F7;border-radius:9px;line-height:0}.zoom canvas{display:block;max-width:100%;max-height:calc(100vh - 90px);max-height:calc(100dvh - 90px);cursor:zoom-in}.zoom.real canvas{max-width:none;max-height:none;cursor:zoom-out}
    </style>
    <div class="panel" role="status" aria-live="polite">
      <div class="head"><span class="brand">V-Drops</span><span class="beta">V-OPS ${VERSION} · PRODUÇÃO</span></div>
      <div class="body" id="content"><div class="empty">Verificando se há um pacote aguardando…</div></div>
      <div class="foot hidden" id="foot"></div>
    </div>
    <div class="reopen-wrap hidden" id="reopen-wrap"><button class="reopen" id="reopen" type="button" aria-label="Reexibir V-Drops">Reexibir</button></div>`;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function normalizeLabel(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\*/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*:\s*$/, '')
      .trim()
      .toLocaleLowerCase('pt-BR');
  }

  function isVisibleElement(element) {
    if (!element || !element.isConnected) return false;
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0;
  }

  function isTextEntry(element) {
    if (!element || element.disabled || element.readOnly) return false;
    if (element.tagName === 'TEXTAREA') return true;
    if (element.tagName !== 'INPUT') return false;
    return ['text', 'search', 'email', 'tel', 'url'].includes(String(element.type || 'text').toLowerCase());
  }

  const FIELD_CONTROL_SELECTOR = 'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]), textarea, select, [role="combobox"], [contenteditable="true"]';

  function findControlForLabel(labelText) {
    const expected = normalizeLabel(labelText);

    // 1) Associação HTML padrão: <label for="...">.
    const labels = Array.from(document.querySelectorAll('label, [data-automation-id*="Label"], [class*="ms-Label"], [role="label"], span, div'))
      .filter(node => normalizeLabel(node.innerText || node.textContent) === expected && isVisibleElement(node));

    for (const label of labels) {
      const forId = label.htmlFor || label.getAttribute('for');
      if (forId) {
        const linked = document.getElementById(forId);
        if (linked && isVisibleElement(linked)) return linked;
      }

      // 2) Procura o controle no contêiner mais próximo que tenha apenas um campo.
      let parent = label;
      for (let depth = 0; parent && depth < 8; depth++, parent = parent.parentElement) {
        const controls = Array.from(parent.querySelectorAll(FIELD_CONTROL_SELECTOR)).filter(isVisibleElement);
        if (controls.length === 1) return controls[0];
        if (controls.length > 1) break;
      }
    }

    // 3) Alternativa para controles Fluent/SharePoint ligados por aria-label.
    const controls = Array.from(document.querySelectorAll(FIELD_CONTROL_SELECTOR)).filter(isVisibleElement);
    for (const control of controls) {
      const aria = normalizeLabel(control.getAttribute('aria-label'));
      const placeholder = normalizeLabel(control.getAttribute('placeholder'));
      const labelledBy = String(control.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)
        .map(id => document.getElementById(id))
        .filter(Boolean)
        .map(node => normalizeLabel(node.innerText || node.textContent));
      if (aria === expected || placeholder === expected || labelledBy.includes(expected)) return control;
    }

    return null;
  }

  function markControl(control) {
    control.style.outline = '2px solid #65DCC0';
    control.style.outlineOffset = '1px';
    control.setAttribute('data-vops-assistant-filled', 'true');
  }

  function nativeSetValue(control, value) {
    if (control.isContentEditable) {
      control.textContent = value;
    } else {
      const proto = control.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype
        : control.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && typeof descriptor.set === 'function') descriptor.set.call(control, value);
      else control.value = value;
    }
    control.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    control.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    control.dispatchEvent(new Event('blur', { bubbles: false }));
    markControl(control);
  }

  // Pacotes de versões antigas do V-Drops podem trazer DD/MM/AAAATHH:MM.
  function toIsoDateTime(value) {
    return String(value == null ? '' : value).replace(/^(\d{2})\/(\d{2})\/(\d{4})(?=T\d{2}:\d{2})/, '$3-$2-$1');
  }

  function displayValue(value) {
    const m = toIsoDateTime(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}` : value;
  }

  function isoToUsDateTime(value) {
    const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) return String(value || '');
    const hour24 = Number(m[4]);
    const suffix = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = (hour24 % 12) || 12;
    return `${m[2]}/${m[3]}/${m[1]} ${String(hour12).padStart(2, '0')}:${m[5]} ${suffix}`;
  }

  function textForControl(control, value) {
    const iso = toIsoDateTime(value);
    if (control.tagName === 'INPUT' && control.type === 'date') return iso.slice(0, 10);
    if (control.tagName === 'INPUT' && control.type === 'datetime-local') return iso.slice(0, 16);
    if (control.tagName === 'INPUT' && control.type === 'time') return iso.slice(11, 16);
    return isoToUsDateTime(iso);
  }

  // Último valor escrito pelo Assistant em cada controle: distingue o que é dele do que já estava no formulário.
  const writtenValues = new WeakMap();

  function setTextControlValue(control, value) {
    nativeSetValue(control, textForControl(control, value));
    writtenValues.set(control, readFieldValue(control));
  }

  // Devolve o valor que já está no campo e não veio do Assistant; '' quando o campo pode ser preenchido.
  function existingValue(control, wanted) {
    const current = readFieldValue(control);
    if (isPlaceholderFieldValue(current)) return '';
    if (normalizeLabel(current) === normalizeLabel(wanted)) return '';
    if (writtenValues.has(control) && writtenValues.get(control) === current) return '';
    return current;
  }

  // O formulário novo já abre com a hora atual em Decolagem e Pouso ([today] na lista do Teams). Isso não foi digitado
  // por ninguém: guarda o que havia nas datas antes do primeiro toque ou tecla da pessoa, para saber o que pode trocar.
  const DATE_FIELD_LABELS = ['Data e Horário do Voo', 'Horário Decolagem', 'Horário Pouso'];
  const datesBeforeTouch = new Map();

  function rememberDateDefaults(event) {
    if (!event.isTrusted || datesBeforeTouch.size === DATE_FIELD_LABELS.length) return;
    for (const label of DATE_FIELD_LABELS) {
      if (datesBeforeTouch.has(label)) continue;
      const control = getLabelledControl(label);
      if (control) datesBeforeTouch.set(label, readFieldValue(control));
    }
  }

  function automaticDates() {
    const automatic = new Set();
    // Só em registro novo: num registro já salvo, o valor que está lá é de verdade.
    if (!/\/NewForm\.aspx$/i.test(location.pathname) && !/[?&]PageType=8(&|$)/i.test(location.search)) return automatic;
    const current = {};
    for (const label of DATE_FIELD_LABELS) {
      const control = getLabelledControl(label);
      current[label] = control ? readFieldValue(control) : '';
      if (!datesBeforeTouch.has(label) || datesBeforeTouch.get(label) === current[label]) automatic.add(label);
    }
    // Nenhum voo pousa no minuto em que decola: iguais, são a hora automática.
    if (current['Horário Decolagem'] && current['Horário Decolagem'] === current['Horário Pouso']) automatic.add('Horário Decolagem').add('Horário Pouso');
    return automatic;
  }

  document.addEventListener('pointerdown', rememberDateDefaults, true);
  document.addEventListener('keydown', rememberDateDefaults, true);

  function selectedPersonText(control) {
    let parent = control.parentElement;
    for (let depth = 0; parent && depth < 5; depth++, parent = parent.parentElement) {
      if (Array.from(parent.querySelectorAll(FIELD_CONTROL_SELECTOR)).filter(isVisibleElement).length > 1) break;
      const token = parent.querySelector('[class*="ms-PickerPersona"], [class*="ms-Persona"], [class*="pickerItem"]');
      if (token) return String(token.innerText || token.textContent || '').trim();
    }
    return '';
  }

  function getLabelledControl(labelText) {
    return findControlForLabel(labelText);
  }

  function isWritableTextControl(element) {
    if (!element || element.disabled || element.readOnly) return false;
    if (element.isContentEditable || element.tagName === 'TEXTAREA') return true;
    if (element.tagName !== 'INPUT') return false;
    return ['text', 'search', 'email', 'tel', 'url', 'date', 'datetime-local', 'time'].includes(String(element.type || 'text').toLowerCase());
  }

  function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

  const TEXT_FIELD_LABELS = ['Aeronave', 'Nº Atendimento do Voo', 'Cia Aérea', 'Tipo de Aeronave e Modelo', 'Troca de Passageiros',
    'Descrição do Malote', 'Descrição do No Show', 'Descrição do Material', 'Desembarque', 'Observações'];

  // Enquanto o V-Drops preenche, entrar num campo não pode abrir o teclado do celular ou do tablet: ele ficava
  // abrindo e fechando a cada campo. inputmode="none" vale para todos os campos da página, também os que o
  // formulário criar ou trocar no meio do caminho, e volta ao que era no fim.
  const EDITABLE_SELECTOR = 'input, textarea, [contenteditable]:not([contenteditable="false"])';
  let keyboardHolds = 0;
  let releaseKeyboard = null;

  function holdKeyboard() {
    const previous = new Map();
    const quiet = element => {
      if (!element || !element.matches || !element.matches(EDITABLE_SELECTOR)) return;
      const mode = element.getAttribute('inputmode');
      if (mode === 'none') return;
      if (!previous.has(element)) previous.set(element, mode);
      element.setAttribute('inputmode', 'none');
    };
    const quietAll = () => document.querySelectorAll(EDITABLE_SELECTOR).forEach(quiet);
    const onFocus = event => quiet(event.target);
    const observer = new MutationObserver(quietAll);
    // Se o teclado já estava aberto, fecha uma vez só, aqui.
    const active = document.activeElement;
    if (active && active.matches(EDITABLE_SELECTOR)) active.blur();
    quietAll();
    document.addEventListener('focus', onFocus, true);
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['contenteditable', 'inputmode'] });
    return () => {
      observer.disconnect();
      document.removeEventListener('focus', onFocus, true);
      // Sai do último campo antes de devolver o teclado; senão ele abriria sozinho no fim.
      const last = document.activeElement;
      if (last && previous.has(last)) last.blur();
      previous.forEach((mode, element) => {
        if (element.getAttribute('inputmode') !== 'none') return;
        if (mode == null) element.removeAttribute('inputmode');
        else element.setAttribute('inputmode', mode);
      });
    };
  }

  async function withoutKeyboard(task) {
    if (++keyboardHolds === 1) releaseKeyboard = holdKeyboard();
    try { return await task(); }
    finally {
      if (--keyboardHolds === 0) { releaseKeyboard(); releaseKeyboard = null; }
    }
  }

  // O formulário só guarda o texto quando a pessoa entra no campo e sai dele. Sem isso o texto aparece,
  // mas ao salvar o campo conta como vazio. Aqui fazemos o mesmo gesto; com value, escreve com o campo aberto.
  // Um campo por vez: dois gestos juntos tirariam o foco um do outro.
  let textFieldQueue = Promise.resolve();
  function commitTextField(labelText, control, value) {
    const run = textFieldQueue.then(() => withoutKeyboard(() => commitTextFieldNow(labelText, control, value)));
    textFieldQueue = run.catch(() => {});
    return run;
  }

  async function commitTextFieldNow(labelText, control, value) {
    let current = control, entered = false, left = false;
    const onIn = () => { entered = true; }, onOut = () => { left = true; };
    try {
      control.addEventListener('focusin', onIn);
      if (document.activeElement === control) control.blur();
      try { control.focus({ preventScroll: true }); } catch (_) { control.focus(); }
      if (!entered) control.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
      await wait(60);
      // Ao ganhar foco, o formulário pode trocar o controle por outro.
      const replaced = getLabelledControl(labelText);
      if (replaced && replaced !== control && isWritableTextControl(replaced)) {
        current = replaced;
        try { current.focus({ preventScroll: true }); } catch (_) {}
      }
      if (value != null) setTextControlValue(current, String(value));
      await wait(60);
      current.addEventListener('focusout', onOut);
      current.blur();
      if (!left) current.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
      await wait(60);
    } finally {
      control.removeEventListener('focusin', onIn);
      current.removeEventListener('focusout', onOut);
    }
  }

  // Refaz o gesto só nos campos de texto que têm conteúdo e mesmo assim mostram erro.
  async function recommitTextFields() {
    let count = 0;
    for (const label of TEXT_FIELD_LABELS) {
      const control = getLabelledControl(label);
      if (!control || !isWritableTextControl(control) || !readFieldValue(control)) continue;
      if (!genericFieldValidationState(control, label).errorVisible) continue;
      await commitTextField(label, control);
      count++;
    }
    if (count) diagnostic('INFO', 'CAMPO', 'Campos de texto preenchidos que mostravam erro foram confirmados de novo.', { count });
    return count;
  }

  // Rede de segurança: se a pessoa tocar em Salvar e o aviso aparecer em campo preenchido, confirma o campo.
  // Só reage ao toque dela; o Assistant nunca salva.
  let saveWatchReady = false;
  function watchSaveClick() {
    if (saveWatchReady) return;
    saveWatchReady = true;
    document.addEventListener('click', event => {
      const button = event.target && event.target.closest ? event.target.closest('button, [role="button"], [role="menuitem"]') : null;
      if (!button || !/^(salvar|save)$/.test(normalizeLabel(button.innerText || button.getAttribute('aria-label')))) return;
      setTimeout(async () => {
        try {
          const count = await recommitTextFields();
          const output = root.getElementById('fill-result');
          if (count && output) output.textContent = 'O formulário mostrou aviso em campos que já estavam preenchidos. Eles foram confirmados de novo: confira e toque em Salvar outra vez.';
        } catch (error) {
          diagnostic('WARN', 'CAMPO', 'Não foi possível confirmar os campos depois do Salvar.', { error: errorText(error) });
        }
        scheduleAsk(ASK_DELAY_MS - 900);
      }, 900);
    }, true);
  }

  function visibleOptions() {
    return Array.from(document.querySelectorAll('[role="option"], [role="menuitem"], option'))
      .filter(isVisibleElement);
  }

  async function chooseDropdown(labelText, value) {
    const control = getLabelledControl(labelText);
    if (!control || !value) return { ok: false, reason: 'controle não localizado' };

    if (control.tagName === 'SELECT') {
      const wanted = normalizeLabel(value);
      const option = Array.from(control.options).find(o => normalizeLabel(o.textContent) === wanted || normalizeLabel(o.value) === wanted);
      if (!option) return { ok: false, reason: `opção "${value}" não encontrada` };
      nativeSetValue(control, option.value);
      writtenValues.set(control, readFieldValue(control));
      return { ok: true };
    }

    try { control.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (_) {}
    control.click();
    await wait(350);

    const wanted = normalizeLabel(value);
    const options = visibleOptions();
    const option = options.find(o => normalizeLabel(o.innerText || o.textContent) === wanted)
      || options.find(o => normalizeLabel(o.innerText || o.textContent).startsWith(wanted));

    if (option) {
      option.click();
      await wait(250);
      markControl(control);
      writtenValues.set(control, readFieldValue(control));
      return { ok: true };
    }

    // Não digita às cegas nem escolhe a primeira opção. A seleção deve ser confirmada pelo texto real do menu.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return { ok: false, reason: `opção "${value}" não apareceu no menu` };
  }

  function peoplePickerValidationState(control, labelText) {
    const errorPattern = /(you can.?t leave this blank|you cannot leave this blank|can.?t be blank|this field is required|is required|não pode deixar.*em branco|campo obrigatório|é obrigatório)/i;
    const describedBy = String(control.getAttribute('aria-describedby') || '')
      .split(/\s+/).filter(Boolean)
      .map(id => document.getElementById(id)).filter(Boolean);
    const describedText = describedBy.map(node => node.innerText || node.textContent || '').join(' ');
    let nearbyError = false;
    let current = control;
    const expectedLabel = normalizeLabel(labelText);

    // Examina apenas o contêiner do campo e seus ancestrais próximos para não
    // confundir a mensagem deste campo com erros de outros campos obrigatórios.
    for (let depth = 0; current && depth < 7; depth++, current = current.parentElement) {
      const text = String(current.innerText || current.textContent || '');
      const hasLabel = normalizeLabel(text).includes(expectedLabel);
      if (hasLabel && errorPattern.test(text)) {
        const errorNodes = Array.from(current.querySelectorAll(
          '[role="alert"], [aria-live="assertive"], [class*="error"], [data-automation-id*="error"]'
        ));
        nearbyError = errorNodes.some(node =>
          isVisibleElement(node) && errorPattern.test(node.innerText || node.textContent || '')
        ) || errorPattern.test(text);
        if (nearbyError) break;
      }
    }

    const ariaInvalid = control.getAttribute('aria-invalid') === 'true';
    const valueMissing = Boolean(control.validity && control.validity.valueMissing);
    const describedError = errorPattern.test(describedText);
    return {
      ariaInvalid,
      valueMissing,
      describedError,
      nearbyError,
      errorVisible: ariaInvalid || valueMissing || describedError || nearbyError
    };
  }

  async function commitPeoplePicker(control, labelText, expectedValue) {
    // Simula o gesto manual que o usuário confirmou: entrar no campo e sair dele.
    // Isso aciona o ciclo real de foco/blur usado pelo formulário moderno do SharePoint.
    try { control.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (_) {}
    try { control.click(); } catch (_) {}
    try { control.focus({ preventScroll: true }); } catch (_) {
      try { control.focus(); } catch (_) {}
    }
    await wait(180);

    let currentControl = getLabelledControl(labelText) || control;
    let currentValue = String(currentControl.value || '').trim();

    // Reafirma o texto somente se o SharePoint não o tiver transformado em token/pessoa.
    if (currentValue && normalizeLabel(currentValue) !== normalizeLabel(expectedValue)) {
      diagnostic('WARN', 'PREPOSTO', 'O texto do preposto mudou após a interação de foco.', {
        valueRetained: false
      });
    }

    try { currentControl.blur(); } catch (_) {}
    await wait(180);

    // Alguns formulários Fluent atualizam a mensagem de obrigatório de forma assíncrona.
    let state = peoplePickerValidationState(currentControl, labelText);
    for (let attempt = 0; attempt < 6 && state.errorVisible; attempt++) {
      await wait(220);
      currentControl = getLabelledControl(labelText) || currentControl;
      state = peoplePickerValidationState(currentControl, labelText);
    }

    currentValue = String(currentControl.value || '').trim();
    const parentText = normalizeLabel(currentControl.parentElement?.innerText || '');
    const retained = normalizeLabel(currentValue) === normalizeLabel(expectedValue)
      || parentText.includes(normalizeLabel(expectedValue));

    return { control: currentControl, retained, state };
  }

  async function fillPeoplePicker(labelText, value) {
    let control = getLabelledControl(labelText);
    if (!control || !value) return { ok: false, reason: 'controle não localizado' };
    if (!isWritableTextControl(control)) return { ok: false, reason: 'controle não é editável' };

    diagnostic('INFO', 'PREPOSTO', 'Iniciando preenchimento do preposto.');
    try { control.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (_) {}
    try { control.focus({ preventScroll: true }); } catch (_) {}
    setTextControlValue(control, String(value));

    // Espera a lista de pessoas responder; em rede lenta ela demora mais de um segundo.
    const wanted = normalizeLabel(value);
    let options = [], match = null;
    for (let attempt = 0; attempt < 10 && !match; attempt++) {
      await wait(300);
      options = visibleOptions();
      match = options.find(o => normalizeLabel(o.innerText || o.textContent).includes(wanted)) || null;
    }

    if (match) {
      diagnostic('INFO', 'PREPOSTO', 'Sugestão correspondente localizada no diretório MODEC.');
      match.click();
      await wait(300);
      control = getLabelledControl(labelText) || control;
    } else {
      diagnostic('WARN', 'PREPOSTO', 'Nenhuma sugestão correspondente foi detectada; confirmando o nome pela entrada e saída do campo.', {
        suggestionCount: options.length
      });
    }

    // Tanto com sugestão quanto sem sugestão, executa o ciclo de foco/saída.
    // É justamente a ação manual que estava removendo o alerta no formulário.
    const committed = await commitPeoplePicker(control, labelText, String(value));
    if (!committed.retained) {
      diagnostic('ERROR', 'PREPOSTO', 'O formulário do Teams não manteve o texto do preposto após a saída do campo.', {
        suggestionClicked: Boolean(match),
        ariaInvalid: committed.state.ariaInvalid,
        valueMissing: committed.state.valueMissing,
        validationErrorVisible: committed.state.errorVisible
      });
      return { ok: false, reason: 'o formulário do Teams não reteve o valor do preposto após a confirmação do campo' };
    }

    if (committed.state.errorVisible) {
      diagnostic('ERROR', 'PREPOSTO', 'O texto permaneceu, mas a validação de campo obrigatório continua ativa.', {
        suggestionClicked: Boolean(match),
        ariaInvalid: committed.state.ariaInvalid,
        valueMissing: committed.state.valueMissing,
        validationErrorVisible: true
      });
      return { ok: false, reason: 'o aviso de campo obrigatório continuou visível após a saída do campo' };
    }

    markControl(committed.control);
    diagnostic('SUCCESS', 'PREPOSTO', 'Campo confirmado após saída de foco.', {
        suggestionClicked: Boolean(match),
        valueRetained: true,
        validationErrorVisible: false
      });
    return {
      ok: true,
      fromDirectory: Boolean(match)
    };
  }

  // Sem replaceExisting, um campo que já tem outro valor fica como está e entra em "preserved".
  function fillAllRequiredFields(fields, replaceExisting = false) {
    return withoutKeyboard(() => fillAllRequiredFieldsNow(fields, replaceExisting));
  }

  async function fillAllRequiredFieldsNow(fields, replaceExisting) {
    const preserved = [];
    const keepExisting = (label, control, wanted) => {
      if (replaceExisting) return false;
      const current = existingValue(control, wanted);
      if (!current) return false;
      preserved.push(`${label}: no formulário "${current}", no V-OPS "${wanted}"`);
      diagnostic('WARN', 'CAMPO', `Campo já preenchido, mantido sem alteração: ${label}.`);
      return true;
    };
    diagnostic('INFO', 'PREENCHIMENTO', 'Iniciando preenchimento dos campos mapeados.');
    const textMappings = [
      { label: 'Aeronave', key: 'aeronave' },
      { label: 'Nº Atendimento do Voo', key: 'atendimento' },
      { label: 'Cia Aérea', key: 'companhia' },
      { label: 'Tipo de Aeronave e Modelo', key: 'modelo' },
      { label: 'Troca de Passageiros', key: 'troca' },
      { label: 'Descrição do Malote', key: 'descMalote' },
      { label: 'Descrição do No Show', key: 'descNoShow' },
      { label: 'Descrição do Material', key: 'descMaterial' },
      { label: 'Desembarque', key: 'desembarque' },
      { label: 'Observações', key: 'observacoes' }
    ];
    const filled = [], missing = [], manual = [], notes = [];

    const personControl = getLabelledControl('Preposto Responsável 1');
    const personToken = personControl ? selectedPersonText(personControl) : '';
    let person = { ok: false, kept: true };
    if (personToken) {
      // Pessoa já selecionada: nunca digita por cima; troca só manual.
      if (normalizeLabel(personToken).includes(normalizeLabel(fields.preposto))) person = { ok: true };
      else manual.push(`Preposto Responsável 1: já há uma pessoa selecionada ("${personToken}"); confira e troque manualmente se precisar`);
    } else if (!(personControl && keepExisting('Preposto Responsável 1', personControl, String(fields.preposto || '')))) {
      person = await fillPeoplePicker('Preposto Responsável 1', fields.preposto);
    }
    if (person.kept) {
      diagnostic('WARN', 'CAMPO', 'Preposto já informado no formulário; mantido sem alteração.');
    } else if (person.ok) {
      filled.push('Preposto Responsável 1');
      diagnostic('SUCCESS', 'CAMPO', 'Preposto selecionado e ciclo de foco concluído: Preposto Responsável 1.');
    } else {
      manual.push(`Preposto Responsável 1: ${person.reason}`);
      diagnostic('WARN', 'CAMPO', 'Revisão manual necessária: Preposto Responsável 1.', { reason: person.reason });
    }

    const dateMappings = [
      { label: 'Data e Horário do Voo', key: 'dataVoo' },
      { label: 'Horário Decolagem', key: 'decolagem' },
      { label: 'Horário Pouso', key: 'pouso' }
    ];
    const automatic = automaticDates();
    const datesWritten = [];
    for (const mapping of dateMappings) {
      const value = fields && fields[mapping.key];
      const control = getLabelledControl(mapping.label);
      if (!value) {
        missing.push(`${mapping.label} (sem dado${control && readFieldValue(control) && automatic.has(mapping.label) ? '; o formulário pôs a hora de agora, corrija antes de salvar' : ''})`);
        diagnostic('WARN', 'CAMPO', `Campo sem dado: ${mapping.label}.`);
        continue;
      }
      if (!control) {
        missing.push(mapping.label);
        diagnostic('ERROR', 'CAMPO', `Controle não localizado: ${mapping.label}.`);
        continue;
      }
      if (!isWritableTextControl(control)) {
        manual.push(`${mapping.label}: tipo de controle não reconhecido`);
        diagnostic('WARN', 'CAMPO', `Tipo de controle não reconhecido: ${mapping.label}.`);
        continue;
      }
      if (!automatic.has(mapping.label) && keepExisting(mapping.label, control, textForControl(control, String(value)))) continue;
      setTextControlValue(control, String(value));
      datesWritten.push({ label: mapping.label, wanted: textForControl(control, String(value)) });
      filled.push(mapping.label);
      diagnostic('SUCCESS', 'CAMPO', `Campo preenchido: ${mapping.label}.`);
    }

    for (const mapping of textMappings) {
      const value = fields && fields[mapping.key];
      if (value == null || String(value).trim() === '') {
        missing.push(`${mapping.label} (sem dado)`);
        diagnostic('WARN', 'CAMPO', `Campo sem dado: ${mapping.label}.`);
        continue;
      }
      const control = getLabelledControl(mapping.label);
      if (!control) {
        missing.push(mapping.label);
        diagnostic('ERROR', 'CAMPO', `Controle não localizado: ${mapping.label}.`);
        continue;
      }
      if (!isWritableTextControl(control)) {
        manual.push(`${mapping.label}: controle não editável`);
        diagnostic('WARN', 'CAMPO', `Controle não editável: ${mapping.label}.`);
        continue;
      }
      if (keepExisting(mapping.label, control, textForControl(control, String(value)))) continue;
      await commitTextField(mapping.label, control, value);
      filled.push(mapping.label);
      diagnostic('SUCCESS', 'CAMPO', `Campo preenchido: ${mapping.label}.`);
    }

    const dropdownMappings = [
      { label: 'Tipo do Voo', key: 'tipoVoo' },
      { label: 'Malote?', key: 'malote' },
      { label: 'No Show?', key: 'noShow' },
      { label: 'Material?', key: 'material' },
      { label: 'Voo Transferido?', key: 'transferido' }
    ];
    for (const mapping of dropdownMappings) {
      const value = fields && fields[mapping.key];
      if (!value) {
        missing.push(`${mapping.label} (sem dado)`);
        diagnostic('WARN', 'LISTA', `Sem valor para selecionar: ${mapping.label}.`);
        continue;
      }
      const dropdown = getLabelledControl(mapping.label);
      if (dropdown && keepExisting(mapping.label, dropdown, String(value))) continue;
      const result = await chooseDropdown(mapping.label, String(value));
      if (result.ok) {
        filled.push(mapping.label);
        diagnostic('SUCCESS', 'LISTA', `Opção selecionada: ${mapping.label}.`);
      } else {
        manual.push(`${mapping.label}: ${result.reason}`);
        diagnostic('WARN', 'LISTA', `Seleção exige revisão: ${mapping.label}.`, { reason: result.reason });
      }
    }

    diagnostic(filled.length === 19 ? 'SUCCESS' : 'WARN', 'PREENCHIMENTO', `Preenchimento concluído: ${filled.length}/19 campos reconhecidos.`, {
      filled: filled.length, missing: missing.length, manual: manual.length, preserved: preserved.length
    });
    await recommitTextFields();
    for (const { label, wanted } of datesWritten) {
      const control = getLabelledControl(label);
      if (control && normalizeLabel(readFieldValue(control)) === normalizeLabel(wanted)) continue;
      filled.splice(filled.indexOf(label), 1);
      manual.push(`${label}: o formulário não ficou com o horário do voo (${wanted}); confira antes de salvar`);
    }
    // Preencher os outros campos pode fazer o aviso de "em branco" voltar no preposto: confirma de novo no fim.
    if (person.ok && !personToken) {
      const last = getLabelledControl('Preposto Responsável 1');
      if (last && peoplePickerValidationState(last, 'Preposto Responsável 1').errorVisible) {
        const again = await commitPeoplePicker(last, 'Preposto Responsável 1', String(fields.preposto || ''));
        if (again.state.errorVisible) {
          filled.splice(filled.indexOf('Preposto Responsável 1'), 1);
          manual.push('Preposto Responsável 1: o aviso de campo em branco voltou; toque no campo e depois fora dele');
        }
      }
    }
    if (person.ok && person.fromDirectory === false) notes.push('Preposto: o nome foi escrito, mas não apareceu na lista de pessoas da MODEC. Confira antes de salvar.');
    return { total: 19, filled, missing, manual, preserved, notes };
  }

  function findAttachmentInput() {
    const inputs = Array.from(document.querySelectorAll('input[type="file"]'))
      .filter(input => !shadowHost.contains(input));
    if (!inputs.length) return null;
    return inputs.find(input => /image|png|jpe?g/i.test(input.accept || '')) || inputs[inputs.length - 1];
  }

  function findAddAttachmentsAction() {
    const candidates = Array.from(document.querySelectorAll('button, a, [role="button"]')).filter(isVisibleElement);
    return candidates.find(el => {
      const text = normalizeLabel(el.innerText || el.textContent || el.getAttribute('aria-label'));
      return text === 'add attachments' || text === 'adicionar anexos' || text === 'adicionar anexo';
    }) || null;
  }

  function downloadImageFallback(file) {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  // Texto do campo Desembarque depois do anexo: no voo transferido, mantém o do retorno ao hotel.
  let textAfterAttach = 'Anexado, demais informações no print';

  const clock = ts => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  // Mostra a imagem no painel. Desenha em canvas porque a página do Teams pode bloquear imagem por endereço.
  async function showShot(file, text, done) {
    const box = root.getElementById('shot');
    if (!box) return;
    const canvas = await imageFileToCanvas(file);
    box.textContent = '';
    box.className = `shot${done ? ' ok' : ''}`;
    const open = document.createElement('button');
    open.type = 'button'; open.className = 'shot-open'; open.setAttribute('aria-label', 'Ampliar a imagem');
    open.appendChild(canvas);
    open.addEventListener('click', () => openZoom(canvas));
    const label = document.createElement('div');
    label.className = 'shot-text';
    label.textContent = `${text} Toque na imagem para ampliar.`;
    box.append(open, label);
  }

  function showShotText(text) {
    const box = root.getElementById('shot');
    if (!box) return;
    box.className = 'shot';
    box.textContent = text;
  }

  function openZoom(source) {
    const layer = document.createElement('div');
    layer.className = 'zoom';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', 'Imagem ampliada');
    layer.innerHTML = '<div class="zoom-bar"><button class="btn close" type="button" id="zoom-size">Tamanho real</button><button class="btn clear" type="button" id="zoom-close">Fechar</button></div><div class="zoom-box"></div>';
    const copy = document.createElement('canvas');
    copy.width = source.width; copy.height = source.height;
    copy.getContext('2d').drawImage(source, 0, 0);
    layer.querySelector('.zoom-box').appendChild(copy);
    const size = layer.querySelector('#zoom-size');
    const toggle = () => { size.textContent = layer.classList.toggle('real') ? 'Caber na tela' : 'Tamanho real'; };
    size.addEventListener('click', toggle);
    copy.addEventListener('click', toggle);
    layer.querySelector('#zoom-close').addEventListener('click', () => layer.remove());
    layer.addEventListener('click', event => { if (event.target === layer) layer.remove(); });
    root.appendChild(layer);
    layer.querySelector('#zoom-close').focus();
  }

  // Imagem guardada do V-Drops, já conferida: mesmo atendimento, mesma unidade e dentro do prazo.
  async function receivedImage(payload) {
    const image = await gmGet(IMAGE_STORE_KEY, null);
    if (!image || image.schema !== 'vops-assistant-image/1') throw new Error('Nenhuma imagem válida do V-Drops foi encontrada. Gere e envie novamente pelo V-OPS.');
    if (!Number.isFinite(Number(image.expiresAt)) || Number(image.expiresAt) <= Date.now()) {
      await gmDelete(IMAGE_STORE_KEY);
      throw new Error('A imagem do V-Drops expirou. Gere e envie novamente pelo V-OPS.');
    }
    const imageAttendance = String(image.meta?.atendimentoId || '');
    const packageAttendance = String(payload.meta?.atendimentoId || '');
    if (!imageAttendance || !packageAttendance || imageAttendance !== packageAttendance) throw new Error('Não foi possível confirmar que a imagem pertence a este atendimento. Volte ao V-OPS e envie a imagem do atendimento atual.');
    const imageUnit = String(image.meta?.unit || '').trim().toUpperCase();
    const targetUnit = String(payload.target?.unit || '').trim().toUpperCase();
    const fieldUnit = String(payload.fields?.unidade || '').trim().toUpperCase();
    if (!imageUnit || !targetUnit || !fieldUnit || imageUnit !== targetUnit || imageUnit !== fieldUnit) throw new Error('Não foi possível confirmar que a imagem pertence a esta unidade. Volte ao V-OPS e envie a imagem do atendimento atual.');
    const comma = image.dataUrl.indexOf(',');
    const binary = atob(image.dataUrl.slice(comma+1));
    const bytes = new Uint8Array(binary.length); for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
    const file = new File([bytes], image.fileName || downloadFileName(payload.fields?.atendimento), {type:'image/png',lastModified:Date.now()});
    return { file, createdAt: Number(image.createdAt) || 0, key: `${imageAttendance}|${image.createdAt}` };
  }

  let shownImage = '';
  let attachedNow = false;
  let filledOnce = false;
  // O botão de anexar sozinho só aparece quando a imagem ficou de fora do preenchimento.
  const showAttachButton = show => root.getElementById('attach-vdrops-image')?.classList.toggle('hidden', !show);

  // Roda também ao voltar para a aba: a imagem pode ter sido enviada depois dos dados.
  async function refreshReceivedImage(payload) {
    if (!payload || payload.meta?.disembarkKind === 'nao' || !root.getElementById('shot')) return;
    try {
      const image = await gmGet(IMAGE_STORE_KEY, null);
      if (!image) {
        if (!attachedNow) { shownImage = ''; showShotText('Nenhuma imagem do V-Drops esperando. Envie pelo V-OPS ou escolha um print do aparelho.'); }
        return;
      }
      const received = await receivedImage(payload);
      if (received.key === shownImage) return;
      await showShot(received.file, `Imagem recebida do V-Drops às ${clock(received.createdAt)}. Ainda não foi anexada.`, false);
      shownImage = received.key;
      attachedNow = false;
      if (filledOnce) showAttachButton(true);
    } catch (error) {
      if (!attachedNow) { shownImage = ''; showShotText(errorText(error)); }
    }
  }

  async function attachImageFile(file, downloadIfUnavailable = false) {
    diagnostic('INFO', 'ANEXO', 'Iniciando transferência do arquivo para Attachments.', {
      fileName: file?.name || 'sem nome', type: file?.type || 'desconhecido',
      sizeKB: file?.size ? Math.round(file.size / 1024) : 0
    });
    if (!file || !/^image\/(png|jpeg)$/i.test(file.type)) {
      diagnostic('ERROR', 'ANEXO', 'Formato recusado. Somente PNG ou JPG são aceitos.', { type: file?.type || 'ausente' });
      throw new Error('Selecione um arquivo PNG ou JPG.');
    }

    const input = findAttachmentInput();
    if (!input) {
      diagnostic('ERROR', 'ANEXO', 'Controle input[type=file] não localizado no formulário do Teams.');
      if (downloadIfUnavailable) downloadImageFallback(file);
      const fallback = downloadIfUnavailable ? ` O print foi baixado como ${file.name}; clique em “Add attachments” e selecione esse arquivo na pasta Downloads.` : ' O print recortado continua preparado no painel. Abra “Add attachments” no formulário do Teams, feche o seletor se ele abrir e depois toque em “Tentar anexar print preparado”.';
      throw new Error('O controle de anexos ainda não está disponível no formulário.' + fallback);
    }

    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    await wait(1200);

    if (!input.files || !Array.from(input.files).some(f => f.name === file.name)) {
      diagnostic('ERROR', 'ANEXO', 'Teams/navegador não confirmou o arquivo no controle de anexos.', { type: file.type || 'desconhecido', sizeKB: Math.round(file.size / 1024) });
      throw new Error('O navegador não confirmou a seleção do arquivo no controle de anexos.');
    }
    diagnostic('SUCCESS', 'ANEXO', 'Arquivo confirmado no controle Attachments.', {
      fileName: file.name, sizeKB: Math.round(file.size / 1024)
    });
    // Lê de volta o arquivo que ficou no formulário: o que aparece no painel é o que foi anexado de verdade.
    try {
      const inForm = Array.from(input.files).find(f => f.name === file.name);
      attachedNow = true;
      await showShot(inForm, `✓ Esta é a imagem que entrou no formulário às ${clock(Date.now())}.`, true);
    } catch (error) {
      diagnostic('WARN', 'ANEXO', 'Não foi possível mostrar a imagem anexada.', { error: errorText(error) });
      showShotText('A imagem foi anexada, mas não consegui mostrá-la aqui. Abra o anexo no formulário para conferir.');
    }
    const visibleOnForm = (document.body.innerText || '').includes(file.name);
    const desembarqueControl = getLabelledControl('Desembarque');
    if (desembarqueControl && isWritableTextControl(desembarqueControl)) {
      await commitTextField('Desembarque', desembarqueControl, textAfterAttach);
      await recommitTextFields();
    }
    return { name: file.name, size: file.size, visibleOnForm };
  }

  function downloadFileName(attendance) {
    const safe = String(attendance || 'DESEMBARQUE').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 48);
    return `Desembarque_${safe}_${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}.png`;
  }

  async function openCropDialog(sourceCanvas, attendance) {
    return new Promise(resolve => {
      const cropHost = document.createElement('div');
      cropHost.style.cssText = 'position:fixed;inset:0;z-index:2147483647;';
      const cropRoot = cropHost.attachShadow({ mode: 'open' });
      const preview = document.createElement('canvas');
      preview.width = sourceCanvas.width;
      preview.height = sourceCanvas.height;
      const ctx = preview.getContext('2d');
      ctx.drawImage(sourceCanvas, 0, 0);
      let start = null, selection = null, dragging = false;

      cropRoot.innerHTML = `
        <style>
          *{box-sizing:border-box} .back{position:fixed;inset:0;background:#090611ed;color:#fff;display:flex;align-items:center;justify-content:center;padding:18px;font-family:system-ui,Segoe UI,Arial,sans-serif}
          .card{width:min(1200px,96vw);max-height:96vh;overflow:auto;background:#211A2E;border:1px solid #A78BFA;border-radius:16px;padding:16px;box-shadow:0 15px 55px #0009}
          h2{margin:0 0 6px;font-size:18px}.help{font-size:13px;color:#ddd1ee;margin-bottom:12px}.canvasbox{display:flex;justify-content:center;align-items:center;background:#100d16;border-radius:10px;min-height:120px;padding:8px;overflow:auto}
          canvas{display:block;max-width:92vw;max-height:68vh;width:auto;height:auto;cursor:crosshair;touch-action:none}.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
          button{border:0;border-radius:9px;padding:10px 14px;font-weight:800;cursor:pointer}.primary{background:#65DCC0;color:#211A2E}.secondary{background:#A78BFA;color:#211A2E}.cancel{background:#51445f;color:#fff}.primary:disabled{opacity:.45;cursor:not-allowed}
        </style>
        <div class="back"><section class="card">
          <h2>Recortar print do desembarque</h2>
          <div class="help">Arraste sobre a imagem para selecionar a área que deve ser anexada. Selecione apenas o trecho necessário, evitando dados que não pertencem ao desembarque.</div>
          <div class="canvasbox" id="canvasbox"></div>
          <div class="actions"><button class="primary" id="use" disabled>Anexar área selecionada</button><button class="secondary" id="full">Anexar imagem inteira</button><button class="cancel" id="cancel">Cancelar</button></div>
        </section></div>`;
      cropRoot.getElementById('canvasbox').appendChild(preview);
      document.body.appendChild(cropHost);

      function position(event) {
        const rect = preview.getBoundingClientRect();
        return {
          x: Math.max(0, Math.min(preview.width, (event.clientX - rect.left) * preview.width / rect.width)),
          y: Math.max(0, Math.min(preview.height, (event.clientY - rect.top) * preview.height / rect.height))
        };
      }
      function redraw() {
        ctx.clearRect(0, 0, preview.width, preview.height);
        ctx.drawImage(sourceCanvas, 0, 0);
        if (selection) {
          const {x, y, w, h} = selection;
          ctx.fillStyle = 'rgba(0,0,0,.42)';
          ctx.fillRect(0, 0, preview.width, preview.height);
          ctx.clearRect(x, y, w, h);
          ctx.drawImage(sourceCanvas, x, y, w, h, x, y, w, h);
          ctx.strokeStyle = '#65DCC0'; ctx.lineWidth = Math.max(3, preview.width / 600);
          ctx.strokeRect(x, y, w, h);
        }
      }
      preview.addEventListener('pointerdown', event => {
        event.preventDefault();
        preview.setPointerCapture(event.pointerId);
        start = position(event); dragging = true; selection = {x:start.x,y:start.y,w:0,h:0}; redraw();
      });
      preview.addEventListener('pointermove', event => {
        if (!dragging || !start) return;
        const p = position(event);
        selection = {x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(p.x-start.x),h:Math.abs(p.y-start.y)};
        redraw();
      });
      preview.addEventListener('pointerup', event => {
        if (!dragging || !start) return;
        const p = position(event);
        selection = {x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(p.x-start.x),h:Math.abs(p.y-start.y)};
        dragging = false;
        cropRoot.getElementById('use').disabled = selection.w < 12 || selection.h < 12;
        redraw();
      });

      function finish(blob) { cropHost.remove(); resolve(blob); }
      cropRoot.getElementById('cancel').addEventListener('click', () => finish(null));
      cropRoot.getElementById('use').addEventListener('click', () => {
        if (!selection || selection.w < 12 || selection.h < 12) return;
        const cropped = document.createElement('canvas');
        cropped.width = Math.round(selection.w); cropped.height = Math.round(selection.h);
        cropped.getContext('2d').drawImage(sourceCanvas, selection.x, selection.y, selection.w, selection.h, 0, 0, cropped.width, cropped.height);
        cropped.toBlob(blob => finish(blob), 'image/png');
      });
      cropRoot.getElementById('full').addEventListener('click', () => {
        sourceCanvas.toBlob(blob => finish(blob), 'image/png');
      });
    });
  }

  async function captureAndAttach(attendance) {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      throw new Error('A captura de tela do navegador não está disponível. Use “Anexar imagem existente”.');
    }
    // A chamada ocorre diretamente após o clique do usuário para respeitar a permissão do navegador.
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    try {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const capture = document.createElement('canvas');
      capture.width = video.videoWidth;
      capture.height = video.videoHeight;
      if (!capture.width || !capture.height) throw new Error('A captura não retornou uma imagem válida.');
      capture.getContext('2d').drawImage(video, 0, 0, capture.width, capture.height);
      video.pause();
      video.srcObject = null;
      stream.getTracks().forEach(track => track.stop());
      const blob = await openCropDialog(capture, attendance);
      if (!blob) return { cancelled: true };
      const file = new File([blob], downloadFileName(attendance), { type: 'image/png', lastModified: Date.now() });
      return await attachImageFile(file, true);
    } finally {
      stream.getTracks().forEach(track => track.stop());
    }
  }

  async function imageFileToCanvas(file) {
    if (!file || !String(file.type || '').startsWith('image/')) {
      throw new Error('O arquivo escolhido não foi reconhecido como imagem. Escolha um print em PNG ou JPG.');
    }

    let source = null;
    let bitmap = null;
    let objectUrl = null;
    try {
      if (typeof createImageBitmap === 'function') {
        try { bitmap = await createImageBitmap(file); source = bitmap; } catch (_) { /* tenta o decodificador HTMLImageElement */ }
      }
      if (!source) {
        objectUrl = URL.createObjectURL(file);
        const image = new Image();
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = () => reject(new Error('Este navegador não conseguiu abrir essa imagem. Escolha um print em PNG ou JPG.'));
          image.src = objectUrl;
        });
        source = image;
      }

      let width = Number(source.width || source.naturalWidth || 0);
      let height = Number(source.height || source.naturalHeight || 0);
      if (!width || !height) throw new Error('A imagem escolhida está vazia ou não pôde ser lida.');
      // Limite para evitar consumo excessivo de memória em telefones; mantém a resolução normal de prints.
      const maxSide = 6000;
      const scale = Math.min(1, maxSide / Math.max(width, height));
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Não foi possível preparar a imagem para recorte.');
      context.drawImage(source, 0, 0, width, height);
      return canvas;
    } finally {
      if (bitmap && typeof bitmap.close === 'function') bitmap.close();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
  }

  function setupImagePicker(button, attendance, output, retryButton, downloadButton, onAttached) {
    const picker = document.createElement('input');
    picker.type = 'file';
    // Sem atributo capture: permite escolher entre Fotos/Galeria, Arquivos/Downloads ou câmera, conforme o aparelho.
    picker.accept = 'image/*';
    picker.style.cssText = 'position:fixed;left:-10000px;top:-10000px;width:1px;height:1px;opacity:0;';
    root.appendChild(picker);

    let pendingFile = null;
    async function attachPreparedFile() {
      if (!pendingFile) return;
      retryButton.disabled = true;
      retryButton.textContent = 'Anexando…';
      try {
        const result = await attachImageFile(pendingFile, false);
        output.textContent = `Print preparado e selecionado no controle Attachments: ${result.name} (${Math.max(1, Math.round(result.size / 1024))} KB). ${result.visibleOnForm ? 'O nome do arquivo aparece no formulário.' : 'Confira visualmente se o formulário do Teams listou o arquivo.'} O item ainda não foi salvo.`;
        pendingFile = null;
        onAttached();
        retryButton.classList.add('hidden');
        downloadButton.classList.add('hidden');
      } catch (error) {
        diagnostic('ERROR', 'ANEXO', 'Falha ao colocar o PNG no controle Attachments.', { error: errorText(error) });
        output.textContent = `O print foi recortado e continua preparado. O navegador/Teams não confirmou o anexo direto: ${String(error?.message || error)}. Você pode tentar novamente ou baixar o PNG e anexá-lo pelo botão Add attachments do próprio formulário.`;
        retryButton.classList.remove('hidden');
        downloadButton.classList.remove('hidden');
      } finally {
        retryButton.disabled = false;
        retryButton.textContent = 'Tentar anexar print preparado';
      }
    }

    button.addEventListener('click', () => {
      diagnostic('INFO', 'ANEXO', 'Usuário abriu o seletor de imagens.');
      picker.click();
    });
    retryButton.addEventListener('click', attachPreparedFile);
    downloadButton.addEventListener('click', () => {
      if (!pendingFile) return;
      downloadImageFallback(pendingFile);
      diagnostic('WARN', 'ANEXO', 'Arquivo baixado para anexação manual pelo formulário do Teams.', { sizeKB: Math.round(pendingFile.size / 1024) });
      output.textContent = `PNG ${pendingFile.name} baixado. No formulário do Teams, toque em Add attachments e selecione o arquivo na pasta Downloads/Arquivos. Depois confira se o nome aparece no formulário. O item não foi salvo.`;
    });
    picker.addEventListener('change', async () => {
      const file = picker.files && picker.files[0];
      if (!file) {
        diagnostic('WARN', 'ANEXO', 'Seletor fechado sem escolher arquivo.');
        return;
      }
      diagnostic('INFO', 'ANEXO', 'Imagem selecionada no dispositivo.', {
        type: file.type || 'desconhecido', sizeKB: Math.round(file.size / 1024)
      });
      button.disabled = true;
      button.textContent = 'Abrindo imagem…';
      try {
        diagnostic('INFO', 'RECORTE', 'Preparando imagem para recorte.');
        const sourceCanvas = await imageFileToCanvas(file);
        diagnostic('SUCCESS', 'RECORTE', 'Imagem aberta para recorte.', { width: sourceCanvas.width, height: sourceCanvas.height });
        const blob = await openCropDialog(sourceCanvas, attendance);
        if (!blob) {
          output.textContent = 'Recorte cancelado. Nenhum arquivo foi anexado.';
          diagnostic('WARN', 'RECORTE', 'Recorte cancelado pelo usuário.');
          return;
        }
        pendingFile = new File([blob], downloadFileName(attendance), { type: 'image/png', lastModified: Date.now() });
        diagnostic('SUCCESS', 'RECORTE', 'PNG recortado e preparado.', { sizeKB: Math.round(pendingFile.size / 1024) });
        output.textContent = 'Recorte pronto. Encaminhando ao campo Attachments…';
        await attachPreparedFile();
      } catch (error) {
        diagnostic('ERROR', 'RECORTE/ANEXO', 'Falha ao preparar ou anexar imagem.', { error: errorText(error) });
        output.textContent = `Não foi possível preparar o print: ${String(error?.message || error)}. Tente uma captura em PNG ou JPG.`;
      } finally {
        picker.value = '';
        button.disabled = false;
        button.textContent = 'Selecionar print do aparelho/computador e recortar';
      }
    });
  }

  const REQUIRED_SHAREPOINT_FIELDS = [
    'Preposto Responsável 1',
    'Data e Horário do Voo',
    'Tipo do Voo',
    'Aeronave',
    'Nº Atendimento do Voo',
    'Cia Aérea',
    'Tipo de Aeronave e Modelo',
    'Troca de Passageiros',
    'Malote?',
    'Descrição do Malote',
    'No Show?',
    'Descrição do No Show',
    'Material?',
    'Descrição do Material',
    'Desembarque',
    'Horário Decolagem',
    'Horário Pouso',
    'Observações',
    'Voo Transferido?'
  ];

  function readFieldValue(control) {
    if (!control) return '';
    if (control.tagName === 'SELECT') {
      const option = control.selectedOptions && control.selectedOptions[0];
      return String(option?.textContent || control.value || '').trim();
    }
    if (control.isContentEditable) return String(control.textContent || '').trim();
    return String(
      control.value ||
      control.getAttribute('aria-valuetext') ||
      control.getAttribute('data-value') ||
      control.innerText ||
      control.textContent ||
      ''
    ).trim();
  }

  function isPlaceholderFieldValue(value) {
    const normalized = normalizeLabel(value);
    return !normalized ||
      /^(—|-|select|select an option|choose|choose an option|selecione|selecione uma opcao|escolha|enter a date|enter value here|digite|selecione\.\.\.)$/.test(normalized);
  }

  function genericFieldValidationState(control, labelText) {
    const state = control ? peoplePickerValidationState(control, labelText) : {
      ariaInvalid: false, valueMissing: false, describedError: false,
      nearbyError: false, errorVisible: false
    };
    const invalid = Boolean(control && (
      control.getAttribute('aria-invalid') === 'true' ||
      (control.validity && control.validity.valid === false)
    ));
    return { ...state, errorVisible: state.errorVisible || invalid };
  }

  function detectAttachmentOnForm() {
    const fileInput = findAttachmentInput();
    const selectedFiles = fileInput && fileInput.files ? Array.from(fileInput.files) : [];
    if (selectedFiles.length) {
      return { present: true, source: 'controle de anexos', count: selectedFiles.length };
    }

    // Fallback para formulários SharePoint que limpam input.files depois de
    // converter o arquivo em item visual na lista Attachments.
    const bodyText = String(document.body?.innerText || '');
    const attachmentIndex = Math.max(
      bodyText.toLowerCase().lastIndexOf('attachments'),
      bodyText.toLowerCase().lastIndexOf('anexos')
    );
    if (attachmentIndex >= 0) {
      const attachmentArea = bodyText.slice(attachmentIndex, attachmentIndex + 1800);
      const hasImageName = /\.(png|jpe?g|webp)\b/i.test(attachmentArea);
      if (hasImageName) return { present: true, source: 'nome de imagem visível em Attachments', count: 1 };
    }
    return { present: false, source: 'nenhum arquivo detectado', count: 0 };
  }

  async function validateFormBeforeSave() {
    diagnostic('INFO', 'CONFERÊNCIA FINAL', 'Usuário iniciou a conferência dos campos antes de salvar.');
    await wait(180);
    await recommitTextFields();

    const checks = [];
    const blockers = [];
    const warnings = [];

    for (const label of REQUIRED_SHAREPOINT_FIELDS) {
      const control = getLabelledControl(label);
      if (!control) {
        const item = { label, status: 'missing-control', message: 'Controle não localizado no formulário.' };
        checks.push(item);
        blockers.push(item);
        diagnostic('ERROR', 'CONFERÊNCIA', `Controle obrigatório não localizado: ${label}.`);
        continue;
      }

      const value = readFieldValue(control) || (label === 'Preposto Responsável 1' ? selectedPersonText(control) : '');
      const empty = isPlaceholderFieldValue(value);
      const validation = genericFieldValidationState(control, label);

      if (empty || validation.errorVisible) {
        const reason = empty
          ? 'Campo vazio ou ainda na opção padrão.'
          : 'O formulário do Teams ainda indica erro de validação.';
        const item = { label, status: 'pending', message: reason };
        checks.push(item);
        blockers.push(item);
        diagnostic('ERROR', 'CONFERÊNCIA', `Pendência no campo obrigatório: ${label}.`, {
          empty, ariaInvalid: validation.ariaInvalid,
          valueMissing: validation.valueMissing,
          validationErrorVisible: validation.errorVisible
        });
      } else {
        const item = { label, status: 'ok', message: 'Preenchido e sem erro visível.' };
        checks.push(item);
      }
    }

    const desembarqueControl = getLabelledControl('Desembarque');
    const desembarqueValue = readFieldValue(desembarqueControl);
    const attachment = detectAttachmentOnForm();

    if (/anex(o|ad)/i.test(desembarqueValue) && !attachment.present) {
      const item = {
        label: 'Anexo do desembarque',
        status: 'warning',
        message: 'O campo Desembarque indica que há anexo, mas nenhum arquivo foi detectado em Attachments.'
      };
      warnings.push(item);
      diagnostic('WARN', 'CONFERÊNCIA', item.message);
    } else if (attachment.present) {
      diagnostic('SUCCESS', 'CONFERÊNCIA', 'Arquivo de imagem detectado na área Attachments.', {
        source: attachment.source, count: attachment.count
      });
    }

    const passed = checks.filter(item => item.status === 'ok').length;
    const result = {
      ready: blockers.length === 0 && warnings.length === 0,
      passed,
      total: REQUIRED_SHAREPOINT_FIELDS.length,
      blockers,
      warnings,
      checks,
      attachment
    };

    if (result.ready) {
      diagnostic('SUCCESS', 'CONFERÊNCIA FINAL', `Conferência concluída: ${passed}/${REQUIRED_SHAREPOINT_FIELDS.length} campos obrigatórios preenchidos, sem pendências detectadas.`);
    } else {
      diagnostic('WARN', 'CONFERÊNCIA FINAL', `Conferência concluída com ${blockers.length} pendência(s) e ${warnings.length} atenção(ões).`, {
        passed, total: REQUIRED_SHAREPOINT_FIELDS.length,
        blockers: blockers.length, warnings: warnings.length
      });
    }
    return result;
  }

  function renderPreflightResult(output, result) {
    const lines = [];
    lines.push(result.ready
      ? `PRONTO PARA REVISÃO FINAL: ${result.passed}/${result.total} campos obrigatórios sem pendências detectadas.`
      : `NÃO PRONTO: ${result.passed}/${result.total} campos obrigatórios sem pendências.`);
    if (result.blockers.length) {
      lines.push('', 'PENDÊNCIAS OBRIGATÓRIAS:');
      result.blockers.forEach(item => lines.push(`• ${item.label}: ${item.message}`));
    }
    if (result.warnings.length) {
      lines.push('', 'ATENÇÕES:');
      result.warnings.forEach(item => lines.push(`• ${item.label}: ${item.message}`));
    }
    if (result.ready) {
      lines.push('', 'Confira visualmente os dados e os anexos. O botão Salvar continua manual.');
    } else {
      lines.push('', 'Corrija os itens indicados e execute a conferência novamente. Nada foi salvo.');
    }
    output.textContent = lines.join('\n');
    output.classList.remove('preflight-ready', 'preflight-blocked');
    output.classList.add(result.ready ? 'preflight-ready' : 'preflight-blocked');
  }

  function diagnosticText() {
    const header = [
      `V-Drops ${VERSION}`,
      `Navegador: ${runtimeBrowser()}`,
      `Dispositivo: ${runtimeDeviceInfo().formFactor}`,
      `Sistema operacional: ${runtimeDeviceInfo().os}`,
      `Modelo do dispositivo: ${runtimeDeviceInfo().model}`,
      `Pontos de toque: ${runtimeDeviceInfo().touchPoints}`,
      `Plataforma: ${navigator.platform || 'indisponível'}`,
      `User-Agent: ${navigator.userAgent || 'indisponível'}`,
      `Página: ${location.hostname}${location.pathname}`,
      `Data/hora: ${new Date().toISOString()}`,
      'Observação: os logs não incluem valores dos campos do voo.'
    ];
    return header.concat(diagnosticLog.map(formatDiagnosticEntry)).join('\n');
  }

  function renderDiagnosticPanel() {
    const output = root.getElementById('diag-output');
    const count = root.getElementById('diag-count');
    if (!output || !count) return;
    const visible = diagnosticLog.slice(-18);
    output.textContent = visible.length
      ? visible.map(formatDiagnosticEntry).join('\n')
      : 'Nenhum evento registrado ainda.';
    count.textContent = `${diagnosticLog.length} eventos`;
    output.scrollTop = output.scrollHeight;
  }

  function bindDiagnosticPanel() {
    diagnosticRender = renderDiagnosticPanel;
    const copyButton = root.getElementById('copy-log');
    const clearButton = root.getElementById('clear-log');
    if (copyButton) copyButton.addEventListener('click', async () => {
      copyButton.disabled = true;
      try {
        await copyDiagnosticText(diagnosticText());
        copyButton.textContent = 'Copiado!';
        diagnostic('SUCCESS', 'DIAGNÓSTICO', 'Log copiado para a área de transferência.');
      } catch (error) {
        diagnostic('ERROR', 'DIAGNÓSTICO', 'Não foi possível copiar o log.', { error: errorText(error) });
        copyButton.textContent = 'Falha ao copiar';
      } finally {
        setTimeout(() => { copyButton.disabled = false; copyButton.textContent = 'Copiar log'; }, 1600);
      }
    });
    if (clearButton) clearButton.addEventListener('click', () => {
      diagnosticLog.length = 0;
      diagnostic('INFO', 'DIAGNÓSTICO', 'Log limpo pelo usuário.');
    });
    renderDiagnosticPanel();
  }

  let renderedPackage = null;
  let collapseOnAsk = false;
  onAskOpen = () => { if (collapseOnAsk) hidePanel(); };
  onSaved = () => { hidePanel(); render(); };
  const hidePanel = () => {
    root.querySelector('.panel').classList.add('hidden');
    root.getElementById('reopen-wrap').classList.remove('hidden');
  };

  async function render() {
    const box = root.getElementById('content');
    diagnostic('INFO', 'TELA DO TEAMS', 'Painel do assistente carregando.');
    const payload = await readPayload();

    // Voltar à aba com o mesmo pacote não redesenha o painel: preserva resultados e print em andamento.
    const packageKey = payload ? [payload.mode, payload.createdAt, payload.meta?.atendimentoId || ''].join('|') : 'none';
    if (packageKey === renderedPackage) { await refreshReceivedImage(payload); return; }
    renderedPackage = packageKey;
    shownImage = ''; attachedNow = false; filledOnce = false;
    const isLive = !!payload && payload.mode === 'LIVE';
    const kind = payload?.meta?.disembarkKind || '';
    const noImage = kind === 'nao';
    textAfterAttach = kind === 'hotel' && payload.fields?.desembarque ? String(payload.fields.desembarque) : 'Anexado, demais informações no print';
    const foot = root.getElementById('foot');
    foot.classList.toggle('hidden', !payload);

    if (!payload) {
      box.innerHTML = `
        <div class="empty">Nenhum pacote V-Drops ou DEMO disponível, ou o pacote expirou. Volte ao V-OPS, abra V-Drops e transfira os dados; para testes, use o V-OPS Beta.</div>
        <section class="diag" aria-label="Diagnóstico do V-Drops">
          <div class="diag-head"><span>Log de diagnóstico</span><span class="diag-count" id="diag-count">0 eventos</span></div>
          <pre class="diag-log" id="diag-output">Consultando pacote…</pre>
          <div class="diag-actions"><button class="btn secondary" id="copy-log">Copiar log</button><button class="btn secondary" id="clear-log">Limpar log</button></div>
        </section>`;
      bindDiagnosticPanel();
      return;
    }

    const match = !!activeModecTarget && String(payload.target?.unit || '').trim().toUpperCase() === activeModecTarget.unit && normalizeListId(payload.target?.listId) === activeModecTarget.listId;
    diagnostic(match ? 'SUCCESS' : 'WARN', 'DESTINO', match ? 'Destino MODEC confirmado.' : 'Destino do pacote não corresponde ao formulário atual.', {
      unit: payload.target?.unit || 'indefinida', activeUnit: activeModecTarget?.unit, listMatch: match
    });
    const labels = {
      atendimento: 'Atendimento', dataVoo: 'Data/hora do voo', tipoVoo: 'Tipo do voo', unidade: 'Unidade',
      aeronave: 'Aeronave', companhia: 'Cia aérea', modelo: 'Modelo', troca: 'Troca de passageiros',
      malote: 'Malote?', descMalote: 'Descrição do malote', noShow: 'No show?', descNoShow: 'Descrição do no show',
      material: 'Material?', descMaterial: 'Descrição do material', decolagem: 'Decolagem', pouso: 'Pouso',
      preposto: 'Preposto', observacoes: 'Observações', transferido: 'Voo transferido?', desembarque: 'Desembarque'
    };
    const rows = Object.entries(payload.fields || {}).map(([key, value]) =>
      `<div class="item"><div class="k">${esc(labels[key] || key)}</div><div class="v">${esc(displayValue(value))}</div></div>`
    ).join('');

    const ua = navigator.userAgent || '';
    const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const canCaptureDesktop = !isMobileDevice && !!(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
    const captureAction = canCaptureDesktop
      ? '<div class="actions"><button class="btn secondary" id="capture">Capturar tela do computador</button></div>'
      : '';
    const captureHint = isMobileDevice
      ? 'No celular: faça a captura de tela pelos botões do aparelho, volte ao formulário e escolha o print em Fotos/Galeria/Arquivos. Depois recorte a parte do desembarque dentro do V-Drops.'
      : 'No computador: use “Capturar tela do computador” ou escolha um print salvo. Depois recorte a área do desembarque.';

    box.innerHTML = `
      <div class="warning">${isLive ? 'DADOS REAIS DO V-OPS · CONFIRA TUDO ANTES DE SALVAR' : 'DADOS FICTÍCIOS · PREENCHIMENTO SOB COMANDO · NÃO ENVIAR'}</div>
      <div class="muted">${match ? 'Lista '+esc(activeModecTarget.unit)+' reconhecida. Pacote completo recebido.' : 'A lista aberta não corresponde ao destino do pacote recebido.'}</div>
      <div class="result">${match ? '✓ Comunicação V-OPS → assistente → formulário do Teams confirmada para '+esc(activeModecTarget.unit)+'.' : '⚠ Confira se abriu a lista correta para '+esc(payload.target?.unit || 'a unidade')+'.'}<br>O preenchimento e o anexo só acontecem quando você toca no botão. O assistente nunca clica em Salvar.</div>
      <div class="actions"><button class="btn fill" id="fill" ${match ? '' : 'disabled'}>${noImage ? 'Preencher campos' : 'Preencher campos e anexar imagem'}</button></div>
      <div class="fill-result" id="fill-result">Pronto para preencher os 19 campos mapeados. Depois execute a conferência final.</div>
      <details class="dados"><summary>Ver os dados recebidos</summary><div class="rows">${rows}</div></details>
      <div class="actions"><button class="btn secondary hidden" id="replace-existing" ${match ? '' : 'disabled'}>Substituir os campos mantidos pelos dados do V-OPS</button></div>
      <div class="actions"><button class="btn secondary" id="preflight" ${match ? '' : 'disabled'}>Conferir formulário antes de salvar</button></div>
      <div class="preflight" id="preflight-result">A conferência verifica os 19 campos obrigatórios, mensagens de validação e a consistência do anexo de desembarque. Não salva o formulário.</div>
      ${noImage ? '<div class="fill-result">Voo sem desembarque MODEC: não precisa anexar imagem.</div>' : ''}
      <div class="${noImage ? 'hidden' : ''}">
      <div class="shot" id="shot">Conferindo se há imagem do V-Drops…</div>
      <div class="actions"><button class="btn attach hidden" id="attach-vdrops-image" ${match ? '' : 'disabled'}>Anexar imagem recebida do V-Drops</button></div>
      <div class="actions"><button class="btn secondary" id="pick-image" ${match ? '' : 'disabled'}>Selecionar print do aparelho/computador e recortar</button></div>
      ${captureAction}
      <div class="hint">${captureHint} O arquivo é encaminhado ao controle Attachments desta lista; o item continua sem ser salvo.</div>
      <div class="actions"><button class="btn secondary hidden" id="retry-attach">Tentar anexar print preparado</button></div>
      <div class="actions"><button class="btn secondary hidden" id="download-prepared">Baixar PNG para anexar manualmente</button></div>
      <div class="fill-result" id="attach-result">Nenhum print anexado nesta sessão.</div>
      </div>
      <section class="diag" aria-label="Diagnóstico do V-Drops">
        <div class="diag-head"><span>Log de diagnóstico</span><span class="diag-count" id="diag-count">0 eventos</span></div>
        <pre class="diag-log" id="diag-output">Inicializando diagnóstico…</pre>
        <div class="diag-actions"><button class="btn secondary" id="copy-log">Copiar log</button><button class="btn secondary" id="clear-log">Limpar log</button></div>
      </section>`;
    // Fora da parte que rola, para os dois botões ficarem sempre à vista.
    foot.innerHTML = `<button class="btn clear" id="clear">${isLive ? 'Limpar dados recebidos' : 'Limpar dados de teste'}</button><button class="btn close" id="hide">Ocultar</button><button class="btn close" id="back" style="flex-basis:100%">Voltar ao V-OPS</button>`;
    root.getElementById('back').addEventListener('click', () => backToVops(payload.meta?.atendimentoId, payload.meta?.janelaComX === true));

    bindDiagnosticPanel();
    const replaceButton = root.getElementById('replace-existing');
    // Guarda de qual voo é o preenchimento; a pergunta pode ter de aparecer já na página seguinte.
    const markPending = async () => {
      const atendimentoId = String(payload.meta?.atendimentoId || '');
      if (!isLive || !atendimentoId) return;
      filledHere = true;
      await gmSet(PENDING_KEY, { atendimentoId, at: Date.now(), withX: payload.meta?.janelaComX === true, label: `${payload.target?.unit || 'Voo'}, atendimento ${payload.fields?.atendimento || ''}` });
    };
    // Campos prontos e imagem no lugar (ou sem imagem neste voo): pergunta em 3 segundos. Com sobra para ver o formulário,
    // o painel se recolhe quando não ficou nada para a pessoa resolver nele.
    const fillDone = (allRight) => {
      if (!isLive || !filledOnce || !(noImage || detectAttachmentOnForm().present)) return;
      scheduleAsk(ASK_DELAY_MS);
      collapseOnAsk = allRight;
    };
    const runFill = async replaceExisting => {
      closeAsk(); clearTimeout(askTimer);
      const button = root.getElementById('fill');
      const output = root.getElementById('fill-result');
      button.disabled = true;
      replaceButton.disabled = true;
      button.textContent = 'Preenchendo…';
      watchSaveClick();
      diagnostic('INFO', 'PREENCHIMENTO', 'Usuário iniciou o preenchimento manual.');
      try {
        // Campos e imagem num toque só. A imagem vai por último: ela muda o texto do campo Desembarque.
        const { result, imageLine } = await withoutKeyboard(async () => {
          const filledFields = await fillAllRequiredFields(payload.fields || {}, replaceExisting);
          filledOnce = true;
          button.textContent = noImage ? 'Preenchendo…' : 'Anexando a imagem…';
          return { result: filledFields, imageLine: noImage ? '' : await attachWithFill() };
        });
        const lines = [`Campos preenchidos/localizados: ${result.filled.length} de ${result.total}.`];
        if (result.filled.length) lines.push(`✓ ${result.filled.join(' · ')}`);
        if (result.preserved.length) lines.push(`Já estavam preenchidos e NÃO foram alterados: ${result.preserved.join(' · ')}`);
        replaceButton.classList.toggle('hidden', !result.preserved.length);
        if (result.missing.length) lines.push(`Sem dado ou não localizados: ${result.missing.join(' · ')}`);
        if (result.manual.length) lines.push(`Revisão manual necessária: ${result.manual.join(' · ')}`);
        lines.push(...(result.notes || []));
        if (imageLine) lines.push(imageLine);
        lines.push('Datas, horários, listas e textos foram apenas preparados para revisão. Nenhum salvamento foi realizado.');
        output.textContent = lines.join('\n');
        output.style.whiteSpace = 'pre-line';
        button.textContent = result.filled.length ? 'Preenchimento executado' : 'Tentar novamente';
        if (result.filled.length || result.preserved.length) {
          await markPending();
          fillDone(!result.missing.length && !result.manual.length && !result.preserved.length && !result.notes.length && (noImage || imageLine.startsWith('✓')));
        }
      } catch (error) {
        diagnostic('ERROR', 'PREENCHIMENTO', 'Erro não tratado durante o preenchimento.', { error: errorText(error) });
        output.textContent = `Não foi possível completar o preenchimento: ${String(error?.message || error)}. Nenhum envio foi realizado.`;
        button.textContent = 'Tentar novamente';
      } finally {
        button.disabled = false;
        replaceButton.disabled = false;
      }
    };
    root.getElementById('fill').addEventListener('click', () => runFill(false));
    replaceButton.addEventListener('click', () => runFill(true));

    const preflightButton = root.getElementById('preflight');
    const preflightOutput = root.getElementById('preflight-result');
    if (preflightButton && preflightOutput) {
      preflightButton.addEventListener('click', async () => {
        preflightButton.disabled = true;
        preflightButton.textContent = 'Conferindo formulário…';
        preflightOutput.textContent = 'Verificando campos obrigatórios, alertas do formulário do Teams e anexos…';
        try {
          const result = await validateFormBeforeSave();
          renderPreflightResult(preflightOutput, result);
          preflightButton.textContent = result.ready ? 'Conferência concluída · pronto para revisar' : 'Conferência concluída · corrigir pendências';
        } catch (error) {
          diagnostic('ERROR', 'CONFERÊNCIA FINAL', 'Falha inesperada durante a conferência.', { error: errorText(error) });
          preflightOutput.textContent = `Não foi possível concluir a conferência: ${errorText(error)}. Nenhum salvamento foi realizado.`;
          preflightOutput.classList.remove('preflight-ready');
          preflightOutput.classList.add('preflight-blocked');
          preflightButton.textContent = 'Tentar conferência novamente';
        } finally {
          preflightButton.disabled = false;
        }
      });
    }

    const attachOutput = root.getElementById('attach-result');
    const retryButton = root.getElementById('retry-attach');
    const downloadButton = root.getElementById('download-prepared');
    const pickButton = root.getElementById('pick-image');
    setupImagePicker(pickButton, payload.fields?.atendimento, attachOutput, retryButton, downloadButton, () => fillDone(false));
    const vDropsImageButton = root.getElementById('attach-vdrops-image');
    const attachReceived = async () => {
      vDropsImageButton.disabled = true; vDropsImageButton.textContent = 'Preparando anexo…';
      try {
        const { file } = await receivedImage(payload);
        const result = await attachImageFile(file, false);
        await gmDelete(IMAGE_STORE_KEY);
        await gmSet(IMAGE_DONE_KEY, { atendimentoId: String(payload.meta?.atendimentoId || ''), at: Date.now() });
        showAttachButton(false);
        attachOutput.textContent = `Imagem do V-Drops encaminhada ao formulário do Teams: ${result.name} (${Math.max(1,Math.round(result.size/1024))} KB). Confira se o arquivo aparece em Attachments. O item ainda não foi salvo.`;
        diagnostic('SUCCESS','ANEXO V-DROPS','Imagem transferida do V-OPS e anexada ao controle do formulário do Teams.',{fileName:result.name,sizeKB:Math.round(result.size/1024)});
        return true;
      } catch(error) {
        showAttachButton(true);
        attachOutput.textContent = `Não foi possível anexar a imagem do V-Drops: ${errorText(error)}. A imagem temporária será mantida até expirar; você pode tentar novamente.`;
        diagnostic('ERROR','ANEXO V-DROPS','Falha ao anexar imagem recebida.',{error:errorText(error)});
        return false;
      } finally { vDropsImageButton.disabled=false; vDropsImageButton.textContent='Anexar imagem recebida do V-Drops'; }
    };
    vDropsImageButton.addEventListener('click', async () => { if (await attachReceived()) fillDone(false); });

    // Parte da imagem no botão único: devolve a linha do resultado. Nunca põe um segundo anexo sozinho.
    const attachWithFill = async () => {
      const waiting = await gmGet(IMAGE_STORE_KEY, null);
      if (detectAttachmentOnForm().present) {
        // "Substituir" reescreve o campo Desembarque; com a imagem no formulário, o texto volta a ser o do anexo.
        const field = attachedNow && getLabelledControl('Desembarque');
        if (field && isWritableTextControl(field)) await commitTextField('Desembarque', field, textAfterAttach);
        if (!waiting) return '✓ Imagem: já está no formulário.';
        showAttachButton(true);
        return 'Imagem: o formulário já tem um anexo, então a imagem recebida NÃO foi anexada. Para pôr mesmo assim, use “Anexar imagem recebida do V-Drops” abaixo.';
      }
      if (!waiting) return 'Imagem: nenhuma recebida do V-Drops. Envie pelo V-OPS ou escolha um print abaixo.';
      try { await receivedImage(payload); } catch (error) { return `⚠ Imagem NÃO anexada. ${errorText(error)}`; }
      return await attachReceived() ? '✓ Imagem anexada.' : `⚠ Imagem NÃO anexada. ${attachOutput.textContent}`;
    };

    const captureButton = root.getElementById('capture');
    if (captureButton) {
      captureButton.addEventListener('click', async () => {
        captureButton.disabled = true;
        captureButton.textContent = 'Aguardando captura…';
        try {
          diagnostic('INFO', 'CAPTURA', 'Usuário iniciou captura da tela do computador.');
          const result = await captureAndAttach(payload.fields?.atendimento);
          if (!result.cancelled) fillDone(false);
          if (result.cancelled) {
            attachOutput.textContent = 'Captura cancelada. Nenhum arquivo foi anexado.';
            diagnostic('WARN', 'CAPTURA', 'Captura cancelada pelo usuário.');
          } else {
            diagnostic('SUCCESS', 'CAPTURA', 'Captura preparada e encaminhada ao anexo.', { sizeKB: Math.round(result.size / 1024) });
            attachOutput.textContent = `Print encaminhado ao controle Attachments: ${result.name} (${Math.max(1, Math.round(result.size / 1024))} KB). ${result.visibleOnForm ? 'O nome do arquivo aparece no formulário.' : 'Confira visualmente se o formulário do Teams listou o arquivo.'} O item ainda não foi salvo.`;
          }
        } catch (error) {
          diagnostic('ERROR', 'CAPTURA/ANEXO', 'Falha na captura ou anexação.', { error: errorText(error) });
          attachOutput.textContent = `Falha na captura/anexo: ${String(error?.message || error)}. Use “Selecionar print do aparelho/computador e recortar”.`;
        } finally {
          captureButton.disabled = false;
          captureButton.textContent = 'Capturar tela do computador';
        }
      });
    }

    refreshReceivedImage(payload);

    root.getElementById('clear').addEventListener('click', async () => {
      diagnostic('INFO', 'PACOTE', 'Usuário solicitou limpeza do pacote recebido.');
      await gmDelete(isLive ? LIVE_STORE_KEY : STORE_KEY);
      if (isLive) { clearTimeout(askTimer); closeAsk(); await gmDelete(PENDING_KEY); }
      diagnostic('SUCCESS', 'PACOTE', 'Pacote removido do armazenamento.');
      renderedPackage = 'none';
      root.getElementById('clear').classList.add('hidden');
      box.innerHTML = `<div class="empty">${isLive ? 'Dados do V-OPS removidos do V-Drops.' : 'Pacote fictício removido.'} Nenhuma informação foi enviada.</div>`;
    });
    root.getElementById('hide').addEventListener('click', () => {
      hidePanel();
      diagnostic('INFO', 'TELA DO TEAMS', 'Painel recolhido pelo usuário; botão Reexibir disponível.');
    });
    root.getElementById('reopen').addEventListener('click', () => {
      root.querySelector('.panel').classList.remove('hidden');
      root.getElementById('reopen-wrap').classList.add('hidden');
      diagnostic('INFO', 'TELA DO TEAMS', 'Painel reexibido pelo usuário.');
    });
  }

  diagnostic('INFO', 'INICIALIZAÇÃO', 'V-Drops iniciado no formulário do Teams.', {
    version: VERSION, manager: handlerName(), browser: runtimeBrowser()
  });
  window.addEventListener('error', event => {
    diagnostic('ERROR', 'ERRO JAVASCRIPT', event.message || 'Erro de execução na página.', {
      file: event.filename ? String(event.filename).split('/').pop() : 'indisponível',
      line: event.lineno || 0, column: event.colno || 0
    });
  });
  window.addEventListener('unhandledrejection', event => {
    diagnostic('ERROR', 'PROMISE', errorText(event.reason), { origin: String(event.reason?.stack || '') });
  });
  render().catch(error => diagnostic('ERROR', 'RENDERIZAÇÃO', 'Falha ao montar o painel.', { error: errorText(error) }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  window.addEventListener('focus', render);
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
