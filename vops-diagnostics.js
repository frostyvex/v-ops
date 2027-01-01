/* V-OPS Diagnostics 1.0 · painel de diagnóstico global.
   Persistência local por dispositivo; os erros também passam por vops-uso.js, que limpa e envia ao administrador; não registra manifesto, nomes, documentos, contatos ou valores de campos.
   O app pode registrar eventos explícitos por window.VOPSDiagnostics.log(...).
*/
(function (root, doc) {
  'use strict';
  if (root.VOPSDiagnostics && root.VOPSDiagnostics.version) return;

  const KEY = 'vops_diagnostics_v1';
  const MAX = 400;
  const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
  const levels = ['DEBUG', 'INFO', 'SUCCESS', 'WARN', 'ERROR'];
  let entries = [];
  let panel = null;
  let list = null;
  let errorOnly = false;

  function redact(value) {
    return String(value == null ? '' : value)
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[e-mail ocultado]')
      .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[documento ocultado]')
      .replace(/\b\+?\d[\d\s().-]{8,}\d\b/g, '[telefone ocultado]')
      .replace(/(https?:\/\/[^\s?#]+)[?#][^\s]*/gi, '$1')
      .slice(0, 700);
  }

  function safeDetails(value) {
    if (!value || typeof value !== 'object') return '';
    const allowed = ['file', 'path', 'expectedPath', 'version', 'manager', 'browser', 'device', 'os', 'status', 'code', 'error', 'message', 'sizeKB', 'sizeBytes', 'ttlMinutes', 'source', 'event', 'line', 'column', 'unit', 'fieldCount', 'missing', 'reason'];
    const output = {};
    Object.keys(value).forEach(key => {
      if (!allowed.includes(key)) return;
      let v = value[key];
      if (Array.isArray(v)) v = v.slice(0, 12).map(x => redact(x));
      else if (typeof v === 'object' && v !== null) return;
      else if (typeof v === 'string') v = redact(v);
      output[key] = v;
    });
    try { return Object.keys(output).length ? JSON.stringify(output) : ''; } catch (_) { return ''; }
  }

  function save() {
    const cutoff = Date.now() - MAX_AGE;
    entries = entries.filter(item => item && Number(item.time) >= cutoff).slice(-MAX);
    try { root.localStorage.setItem(KEY, JSON.stringify(entries)); } catch (_) {}
    updateBadge();
  }

  function load() {
    try {
      const raw = root.localStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      entries = Array.isArray(parsed) ? parsed.slice(-MAX) : [];
    } catch (_) { entries = []; }
    save();
  }

  /* A mesma coisa repetida em seguida vira uma linha só, com quantas vezes: as 400 linhas não se enchem de repetição. */
  function repetida(item) {
    if (!/^(ERROR|WARN)$/.test(item.level) && !/^(NUVEM|REDE)$/.test(item.area)) return null;   /* aberturas e toques ficam um a um: contam a história */
    for (let i = entries.length - 1; i >= 0 && i >= entries.length - 4; i--) {
      const e = entries[i];
      if (e.level === item.level && e.area === item.area && e.message === item.message && e.details === item.details && e.page === item.page && item.time - (e.fim || e.time) < 600000) return e;
    }
    return null;
  }
  const vezes = item => item.n > 1 ? ' (' + item.n + ' vezes, a última às ' + new Date(item.fim).toLocaleTimeString('pt-BR') + ')' : '';

  function log(level, area, message, details) {
    const item = {
      time: Date.now(),
      level: levels.includes(String(level).toUpperCase()) ? String(level).toUpperCase() : 'INFO',
      area: redact(area || 'Aplicação'),
      message: redact(message || ''),
      details: safeDetails(details),
      page: location.pathname || '/'
    };
    const antes = repetida(item);
    if (antes) { antes.n = (antes.n || 1) + 1; antes.fim = item.time; } else entries.push(item);
    save();
    try { if (root.VOPSUso) root.VOPSUso.registra(item); } catch (_) {}
    if (panel && !panel.hidden) render();
    return item;
  }

  function formatTime(ms) {
    try { return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' }); }
    catch (_) { return new Date(ms).toISOString(); }
  }

  function reportText() {
    const ua = navigator.userAgent || 'não informado';
    const heading = [
      'V-OPS · RELATÓRIO DE DIAGNÓSTICO',
      'Versão: ' + (root.VOPS_VERSAO || 'não identificada'),
      'Página: ' + location.origin + location.pathname,
      'Navegador/dispositivo (User-Agent): ' + ua,
      'Online: ' + (navigator.onLine === false ? 'não' : 'sim'),
      'Eventos: ' + entries.length,
      'Gravações pedidas à nuvem hoje por este aparelho: ' + (root.VOPSCloud && root.VOPSCloud.gastoHoje ? root.VOPSCloud.gastoHoje() : 'não sei'),
      'Observação: este relatório não armazena conteúdo de manifestos nem valores dos campos operacionais.',
      '------------------------------------------------------------'
    ].join('\n');
    const body = entries.map(item => {
      const line = '[' + formatTime(item.time) + '] [' + item.level + '] [' + item.area + '] ' + item.message + vezes(item);
      return line + (item.details ? ' | ' + item.details : '') + ' | Página: ' + item.page;
    }).join('\n');
    return heading + '\n' + body;
  }

  async function copyReport() {
    const text = reportText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        log('SUCCESS', 'DIAGNÓSTICO', 'Relatório copiado para a área de transferência.');
        return true;
      }
    } catch (_) {}
    try {
      const area = doc.createElement('textarea');
      area.value = text; area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;opacity:0;pointer-events:none;left:-9999px;top:0';
      doc.body.appendChild(area); area.select();
      const ok = doc.execCommand('copy'); area.remove();
      if (ok) log('SUCCESS', 'DIAGNÓSTICO', 'Relatório copiado pelo método alternativo.');
      return ok;
    } catch (_) { return false; }
  }

  function updateBadge() {
    const badge = doc.getElementById('vops-diag-count');
    if (!badge) return;
    const count = entries.filter(item => item.level === 'ERROR' && Date.now() - item.time < 24 * 60 * 60 * 1000).length;
    badge.hidden = count === 0;
    badge.textContent = count > 99 ? '99+' : String(count);
  }

  function addStyle() {
    if (doc.getElementById('vops-diagnostics-style')) return;
    const style = doc.createElement('style');
    style.id = 'vops-diagnostics-style';
    style.textContent = `
      #vops-diag-open{position:relative;font-size:21px;line-height:1;min-width:42px}
      #vops-diag-count{position:absolute;top:1px;right:0;min-width:16px;height:16px;border-radius:10px;background:#b3263e;color:#fff;font:700 10px/16px system-ui;text-align:center;padding:0 3px}
      #vops-diag-panel{position:fixed;inset:0;z-index:1000000;background:rgba(16,11,29,.68);display:flex;align-items:center;justify-content:center;padding:12px;font:14px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:#211a2e}
      #vops-diag-panel[hidden]{display:none}
      #vops-diag-panel .vdg-card{width:min(900px,100%);max-height:94vh;display:flex;flex-direction:column;background:#fff;border:1px solid #dacfee;border-radius:18px;box-shadow:0 18px 55px #100b1d55;overflow:hidden}
      #vops-diag-panel .vdg-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;background:#f1ebff;border-bottom:1px solid #dacfee}
      #vops-diag-panel .vdg-head h2{font-size:18px;margin:0;color:#211a2e}
      #vops-diag-panel .vdg-meta{padding:10px 16px;color:#5c5270;font-size:12px;border-bottom:1px solid #eee8f8}
      #vops-diag-panel .vdg-actions{display:flex;flex-wrap:wrap;gap:8px;padding:10px 16px;border-bottom:1px solid #eee8f8}
      #vops-diag-panel button{border:1px solid #bba5df;background:#fff;color:#39205f;border-radius:10px;padding:9px 12px;font:600 13px system-ui;cursor:pointer}
      #vops-diag-panel button.vdg-primary{background:#5426a8;color:#fff;border-color:#5426a8}
      #vops-diag-panel .vdg-list{overflow:auto;padding:10px 12px;min-height:100px}
      #vops-diag-panel .vdg-entry{border:1px solid #e7def3;border-left:4px solid #9a83bd;border-radius:9px;padding:9px 10px;margin-bottom:7px;overflow-wrap:anywhere;background:#fff}
      #vops-diag-panel .vdg-entry[data-level="ERROR"]{border-left-color:#b3263e;background:#fff8f8}
      #vops-diag-panel .vdg-entry[data-level="WARN"]{border-left-color:#b7791f;background:#fffdf6}
      #vops-diag-panel .vdg-entry[data-level="SUCCESS"]{border-left-color:#23845d}
      #vops-diag-panel .vdg-line{display:flex;flex-wrap:wrap;gap:7px;align-items:center;font-size:11px;color:#665b75;margin-bottom:4px}
      #vops-diag-panel .vdg-level{font-weight:800;letter-spacing:.03em}
      #vops-diag-panel .vdg-message{font-size:13px;color:#211a2e;white-space:pre-wrap}
      #vops-diag-panel .vdg-detail{font-size:11px;color:#625b70;margin-top:4px;white-space:pre-wrap}
      #vops-diag-panel .vdg-foot{padding:10px 16px;border-top:1px solid #eee8f8;color:#625b70;font-size:11px}
      @media(max-width:520px){#vops-diag-panel{padding:0}#vops-diag-panel .vdg-card{max-height:100vh;height:100vh;border-radius:0}#vops-diag-panel .vdg-head{padding-top:calc(12px + env(safe-area-inset-top))}#vops-diag-panel .vdg-list{padding-bottom:calc(16px + env(safe-area-inset-bottom))}}
    `;
    (doc.head || doc.documentElement).appendChild(style);
  }

  function createPanel() {
    if (panel) return;
    panel = doc.createElement('div');
    panel.id = 'vops-diag-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Diagnóstico do V-OPS');
    panel.innerHTML = `<section class="vdg-card"><header class="vdg-head"><h2>🐞 Diagnóstico do V-OPS</h2><button type="button" data-vdg-close>Fechar</button></header><div class="vdg-meta" id="vops-diag-meta"></div><div class="vdg-actions"><button type="button" class="vdg-primary" data-vdg-copy>Copiar relatório</button><button type="button" data-vdg-filter>Mostrar apenas erros</button><button type="button" data-vdg-clear>Limpar log</button></div><div class="vdg-list" id="vops-diag-list" aria-live="polite"></div><footer class="vdg-foot">O log registra eventos técnicos e falhas. Não registra o conteúdo do manifesto nem valores dos campos operacionais. Os registros ficam neste dispositivo por até 7 dias. Com a conta conectada, os erros também vão para o administrador, sem nomes nem documentos de passageiros.</footer></section>`;
    doc.body.appendChild(panel);
    list = panel.querySelector('#vops-diag-list');
    panel.addEventListener('click', e => { if (e.target === panel) close(); });
    panel.querySelector('[data-vdg-close]').addEventListener('click', close);
    panel.querySelector('[data-vdg-copy]').addEventListener('click', async () => {
      const ok = await copyReport();
      panel.querySelector('[data-vdg-copy]').textContent = ok ? 'Relatório copiado ✓' : 'Não foi possível copiar';
      setTimeout(() => { if (panel) panel.querySelector('[data-vdg-copy]').textContent = 'Copiar relatório'; }, 1800);
    });
    panel.querySelector('[data-vdg-filter]').addEventListener('click', e => { errorOnly = !errorOnly; e.currentTarget.textContent = errorOnly ? 'Mostrar todos' : 'Mostrar apenas erros'; render(); });
    panel.querySelector('[data-vdg-clear]').addEventListener('click', () => {
      if (!root.confirm('Limpar os registros de diagnóstico deste dispositivo?')) return;
      entries = []; save(); render(); log('INFO', 'DIAGNÓSTICO', 'Registro limpo pelo usuário.');
    });
  }

  function render() {
    if (!panel || !list) return;
    const meta = panel.querySelector('#vops-diag-meta');
    meta.textContent = 'Versão ' + (root.VOPS_VERSAO || 'não identificada') + ' · ' + (navigator.onLine === false ? 'offline' : 'online') + ' · ' + entries.length + ' evento(s)';
    list.replaceChildren();
    const shown = entries.slice().reverse().filter(item => !errorOnly || item.level === 'ERROR' || item.level === 'WARN');
    if (!shown.length) { const empty = doc.createElement('p'); empty.textContent = errorOnly ? 'Nenhum erro ou aviso registrado.' : 'Nenhum evento registrado.'; list.appendChild(empty); return; }
    shown.forEach(item => {
      const card = doc.createElement('article'); card.className = 'vdg-entry'; card.dataset.level = item.level;
      const top = doc.createElement('div'); top.className = 'vdg-line';
      const level = doc.createElement('b'); level.className = 'vdg-level'; level.textContent = item.level;
      const time = doc.createElement('span'); time.textContent = formatTime(item.time);
      const area = doc.createElement('span'); area.textContent = '· ' + item.area;
      top.append(level, time, area);
      const message = doc.createElement('div'); message.className = 'vdg-message'; message.textContent = item.message + vezes(item);
      card.append(top, message);
      if (item.details) { const d = doc.createElement('div'); d.className = 'vdg-detail'; d.textContent = item.details; card.appendChild(d); }
      list.appendChild(card);
    });
  }

  function open() { createPanel(); panel.hidden = false; render(); const closeBtn = panel.querySelector('[data-vdg-close]'); if (closeBtn) closeBtn.focus(); }
  function close() { if (panel) panel.hidden = true; }

  function installButton() {
    const button = doc.getElementById('vops-diag-open');
    if (!button || button.dataset.bound === '1') return;
    button.dataset.bound = '1'; button.addEventListener('click', open);
    button.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    updateBadge();
  }

  const assistantSeen = new Set();
  let assistantBridgeObserved = null;
  function observeAssistantBridge() {
    const bridge = doc.getElementById('vops-assistant-bridge-v1');
    if (!bridge || bridge === assistantBridgeObserved) return;
    assistantBridgeObserved = bridge;
    const ingest = () => {
      const readyRaw = bridge.getAttribute('data-vops-userscript-ready');
      if (readyRaw && !assistantSeen.has('ready:' + readyRaw)) {
        assistantSeen.add('ready:' + readyRaw);
        try {
          const info = JSON.parse(readyRaw);
          log('SUCCESS', 'ASSISTANT', 'Userscript ativo nesta página.', { version: info.version || '', manager: info.manager || '' });
        } catch (_) { log('INFO', 'ASSISTANT', 'Sinal de inicialização do userscript recebido.'); }
      }
      const raw = bridge.getAttribute('data-vops-diagnostics');
      if (!raw) return;
      let events = [];
      try { events = JSON.parse(raw); } catch (_) { return; }
      if (!Array.isArray(events)) return;
      events.slice(-100).forEach(item => {
        if (!item || !item.id || assistantSeen.has(String(item.id))) return;
        assistantSeen.add(String(item.id));
        const level = String(item.level || 'INFO').toUpperCase();
        const allowedLevel = levels.includes(level) ? level : 'INFO';
        const stage = String(item.stage || 'GERAL').slice(0, 70);
        const message = String(item.message || 'Evento do script do V-Drops').slice(0, 500).replace(/\bpágina Beta\b/g, 'página do V-OPS');   /* texto antigo do script */
        log(allowedLevel, 'ASSISTANT · ' + stage, message, item.details || {});
      });
      if (assistantSeen.size > 500) assistantSeen.clear();
    };
    ingest();
    const observer = new MutationObserver(ingest);
    observer.observe(bridge, { attributes: true, attributeFilter: ['data-vops-userscript-ready', 'data-vops-diagnostics'] });
  }

  load(); addStyle();
  root.VOPSDiagnostics = { version: '1.0.0', log, open, close, copy: copyReport, getEntries: () => entries.slice(), clear: () => { entries = []; save(); } };

  root.addEventListener('error', event => {
    const target = event.target;
    if (target && target !== root) {
      const file = target.src || target.href || target.currentSrc || '';
      if (file) log('ERROR', 'RECURSO', 'Falha ao carregar arquivo da aplicação.', { file: new URL(file, location.href).pathname });
      return;
    }
    log('ERROR', 'JAVASCRIPT', event.message || 'Erro JavaScript não identificado.', { file: event.filename ? new URL(event.filename, location.href).pathname : '', line: event.lineno, column: event.colno });
  }, true);

  root.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    const message = reason && reason.message ? reason.message : String(reason || 'Promise rejeitada sem detalhe');
    log('ERROR', 'PROMISE', message);
  });

  /* Junta tudo o que foi escrito no console. Antes ia só o primeiro pedaço, e o do Firebase é só hora e nome: o motivo ficava de fora.
     O que vem depois do primeiro pedaço passa pela limpeza do vops-uso.js, e caminhos da nuvem (têm o código da conta) saem. */
  function textoConsole(args) {
    const um = v => {
      if (v instanceof Error) return (v.code ? '[' + v.code + '] ' : '') + v.name + ': ' + v.message;
      if (v && typeof v === 'object') return ['code', 'status', 'message'].filter(k => /^(string|number)$/.test(typeof v[k])).map(k => k + ' ' + v[k]).join(', ');
      return v == null ? '' : String(v);
    };
    const limpo = v => {
      const t = um(v).replace(/RPC '(\w+)'/g, 'RPC $1').replace(/\b0x[0-9a-f]+\s*/gi, '').replace(/\b(users|contas|equipe|admins|perfis|vinculos|acesso|uso|pax|empresas|etiquetas|mensalidade)\/[^\s,;)"']+/g, '$1/…');
      return root.VOPSUso && root.VOPSUso.limpa ? root.VOPSUso.limpa(t) : t.slice(0, 240);
    };
    return args.slice(0, 5).map((v, i) => i ? limpo(v) : um(v).replace(/^\[\d{4}-\d\d-\d\dT[\d:.]+Z\]\s*/, '')).filter(Boolean).join(' ').trim();
  }

  /* Pedido cortado porque a página fechou, recarregou ou o celular pôs o app para dormir não é falha: fica como informação, com o motivo. */
  let saindo = 0, escondeu = doc.hidden ? Date.now() : 0, voltou = 0;
  const sai = () => { saindo = Date.now(); };
  root.addEventListener('beforeunload', sai); root.addEventListener('pagehide', sai);
  root.addEventListener('pageshow', () => { saindo = 0; });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) escondeu = Date.now(); else { escondeu = 0; voltou = Date.now(); } });
  function cortado(error, inicio) {
    if (Date.now() - saindo < 10000) return 'a página foi recarregada ou fechada';
    if (escondeu || voltou > inicio || Date.now() - voltou < 3000) return 'o app estava em segundo plano';
    return error && error.name === 'AbortError' ? 'o V-OPS desistiu de esperar' : '';
  }
  const canalFirestore = path => /\/google\.firestore\.v1\.Firestore\/(Listen|Write)\/channel$/.test(path);

  ['error', 'warn'].forEach(method => {
    const original = console[method];
    if (typeof original !== 'function') return;
    console[method] = function (...args) {
      try { original.apply(console, args); } catch (_) {}
      const message = textoConsole(args) || 'Mensagem de console ' + method;
      /* queda da conexão contínua do Firestore: ele religa sozinho. Se não conseguir, ele mesmo avisa com outro texto, que continua como erro. */
      const religa = /@firebase\/firestore/.test(message) && /transport errored/.test(message);
      log(religa ? 'INFO' : method === 'error' ? 'ERROR' : 'WARN', religa ? 'NUVEM' : 'CONSOLE', message);
    };
  });

  if (typeof root.fetch === 'function') {
    const originalFetch = root.fetch;
    root.fetch = async function (...args) {
      const input = args[0], inicio = Date.now();
      let url = '';
      try { url = new URL(typeof input === 'string' ? input : input.url, location.href).href; } catch (_) {}
      try {
        const response = await originalFetch.apply(this, args);
        if (!response.ok) {
          let path = ''; try { path = new URL(url).pathname; } catch (_) {}
          /* a conferência da versão das regras usa o 404 como "está em dia" (vops-contas.js) */
          if (response.status === 404 && /\/documents\/regras\/[\d.]+$/.test(path)) return response;
          if (response.status === 400 && canalFirestore(path)) log('INFO', 'NUVEM', 'A conexão com a nuvem expirou e é refeita sozinha.', { file: path, status: 400 });
          else log(response.status >= 500 ? 'ERROR' : 'WARN', 'REDE', 'Requisição retornou HTTP ' + response.status + '.', { file: path, status: response.status });
        }
        return response;
      } catch (error) {
        let path = ''; try { path = new URL(url).pathname; } catch (_) {}
        const motivo = cortado(error, inicio);
        if (motivo) log('INFO', 'REDE', 'Pedido interrompido: ' + motivo + '.', { file: path });
        else if (canalFirestore(path)) log('INFO', 'NUVEM', 'A conexão com a nuvem caiu e é refeita sozinha.', { file: path });
        else log('ERROR', 'REDE', error && error.message ? error.message : 'Falha na requisição.', { file: path });
        throw error;
      }
    };
  }

  root.addEventListener('online', () => log('SUCCESS', 'CONEXÃO', 'Conexão com a internet restabelecida.'));
  root.addEventListener('offline', () => log('WARN', 'CONEXÃO', 'Dispositivo ficou sem conexão com a internet.'));
  root.addEventListener('hashchange', () => log('INFO', 'NAVEGAÇÃO', 'Tela/atendimento alterado na aplicação.'));
  doc.addEventListener('click', event => {
    const button = event.target && event.target.closest ? event.target.closest('button,a') : null;
    if (!button) return;
    const label = redact((button.innerText || button.getAttribute('aria-label') || button.title || '').trim());
    if (/v-drops|sharepoint|copiar imagem|imagem para o teams|colar imagem|anexar imagem|transferir imagem/i.test(label)) {
      log('INFO', 'AÇÃO', 'Usuário acionou: ' + label.slice(0, 100));
    }
  }, true);

  installButton();
  observeAssistantBridge();
  const observer = new MutationObserver(() => { installButton(); observeAssistantBridge(); });
  observer.observe(doc.documentElement, { childList: true, subtree: true });
  log('SUCCESS', 'DIAGNÓSTICO', 'Painel global de diagnóstico inicializado.', { version: root.VOPS_VERSAO || 'unknown' });
})(window, document);
