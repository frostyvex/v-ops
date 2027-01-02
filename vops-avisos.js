/* V-OPS 4.86.0 · Avisos no celular com o V-OPS fechado. O navegador dá um endereço de notificação para este aparelho; o script do Google
   (apps-script-offvoos.gs) guarda esse endereço e a agenda dos voos da pessoa, e manda na hora certa. Vão só unidade, aeronave e horários: nunca passageiros.
   O endereço do script e a chave pública ficam em /config/avisos, que só a equipe e os administradores leem. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSAvisos = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  /* Os três avisos com hora marcada. Mudança no voo (horário, aeronave, cancelado...) sai do próprio script, comparando o Offvoos. */
  var TIPO = /::(checkin_inicio::30|decolagem::0|desembarque_eta::30)$/, URLOK = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,200}\/exec$/;
  function texto(t, m) {
    var nome = t.voo + (m.prefix ? ' · ' + m.prefix : '');
    if (/::checkin/.test(t.id)) return { h: 'Check-in às ' + t.horarioPrevisto, x: nome };
    if (/::decolagem/.test(t.id)) return { h: 'O voo já decolou?', x: nome + '. Registre a decolagem.' };
    return { h: 'Organize o desembarque', x: nome + '. Chegada prevista às ' + t.horarioPrevisto };
  }
  function iso(d) { var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(d || '').trim()); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
  /* voos = { id: voo salvo }; o = { agora, montar(id, voo, quando), numero(id, voo, dia) }. Devolve a agenda (g) e os voos a vigiar (w). */
  function agenda(voos, o) {
    var g = [], w = [], de = o.agora - 864e5, ate = o.agora + 2 * 864e5;
    Object.keys(voos).sort().forEach(function (id) {
      var f = voos[id], m = f && f.m, dia = m && iso(m.date), h = m && /^(\d{1,2}):(\d{2})$/.exec(String(m.etd || '').trim()); if (!dia || !h || f.fin || f.tr || f.free || f.fl) return;
      var p = dia.split('-'), etd = new Date(+p[0], +p[1] - 1, +p[2], +h[1], +h[2]).getTime(); if (!(etd > de && etd < ate)) return;
      var nome = '';
      (o.montar(id, f, etd) || []).forEach(function (t) {
        nome = t.voo; if (!TIPO.test(t.id)) return;
        var q = t.horarioRelacionado, x = texto(t, m); if (q > o.agora - 12e5) g.push({ i: t.id, v: id, t: q, h: x.h, x: x.x, a: t.acao && t.acao.tab || 'st' });
      });
      var n = o.numero(id, f, dia); if (n) w.push({ n: String(n), d: dia, v: id, x: (nome || m.unit || 'Voo ' + n) + (m.prefix ? ' · ' + m.prefix : ''), p: String(m.prefix || '').toUpperCase().slice(0, 8), e: etd, m: o.minutos && o.minutos(f) || 0 });
    });
    g.sort(function (a, b) { return a.t - b.t; });
    return { g: g.slice(0, 30), w: w.slice(0, 30) };
  }
  function b64(b) { var s = ''; new Uint8Array(b).forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function de64(s) { var t = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(t, function (c) { return c.charCodeAt(0); }); }
  /* O que o radar sabe do voo, em palavras. c = resposta do script; o = { p, agora, ts, dep (decolagem já anotada no voo), voo (pode anotar) }. */
  function radarTexto(c, o) {
    c = c || {}; var hh = function (t) { var d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }, L = [], ap = function (x, a) { return (a ? 'perto de ' : 'às ') + hh(x); };
    if (c.dec) L.push('<b>Decolou ' + ap(c.dec, c.da) + '</b>' + (o.dep && o.dep !== hh(c.dec) ? ' (no voo está ' + o.dep + ')' : ''));
    if (c.pou) L.push('<b>Pousou de volta ' + ap(c.pou, c.pa) + '</b>'); else if (c.eta) L.push('<b>Está voltando:</b> pouso perto de ' + hh(c.eta) + (c.mi ? ', a ' + Math.round(c.mi) + ' milhas' : ''));
    if (c.cedo) L.push('<b>Voltou antes do previsto</b> (era perto de ' + hh(c.prev) + '). Confirme com a companhia.');
    if (c.apou || c.aeta) {
      L.push(c.apou ? 'A aeronave pousou do voo anterior às ' + hh(c.apou) + '.' : '<b>A aeronave está voltando do voo anterior:</b> pouso perto de ' + hh(c.aeta) + '.');
      L.push('Com 30 a 40 min em solo, fica pronta entre ' + hh(c.de) + ' e ' + hh(c.ate) + '.' + (c.risco ? ' <b>' + (c.risco > 1 ? 'Seu voo pode atrasar.' : 'Tempo apertado para a sua saída.') + '</b>' : ''));
    }
    if (!L.length) L.push('Sem sinal desta aeronave até agora. Em alto-mar e longe de Jacarepaguá é comum.');
    return { cedo: !!c.cedo, h: L.map(function (x) { return '<p>' + x + '</p>'; }).join('') + (c.dec && o.voo && o.dep !== hh(c.dec) ? '<button type="button" data-rad-dec="' + hh(c.dec) + '">Usar ' + hh(c.dec) + ' como decolagem</button><br>' : '')
      + '<small>Radar às ' + hh(o.ts) + '. Pode falhar: confirme antes de agir. Flight data: <a href="https://www.adsb.lol/" target="_blank" rel="noopener noreferrer">adsb.lol</a>, <a href="https://opendatacommons.org/licenses/odbl/1.0/" target="_blank" rel="noopener noreferrer">ODbL 1.0</a></small>' };
  }
  var puro = { agenda: agenda, TIPO: TIPO, radarTexto: radarTexto };
  if (!root || !root.document) return puro;

  var DOC = root.document, nav = root.navigator, K = 'vops_push_v1', K_OFF = 'vops_push_off';
  var cfg = null, cfgUid = '', st = { on: false, msg: '', semCfg: false, script: '' }, ocupado = null, testando = false, espera = 0;
  function jget(k) { try { var v = JSON.parse(root.localStorage.getItem(k)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function jset(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function C() { return root.VOPSCloud; }
  function uid() { try { return C().state().uid || ''; } catch (e) { return ''; } }
  function adm() { try { return C().isAdmin() === true; } catch (e) { return false; } }
  function dev() { return C().uso.dev(); }
  function desligado() { try { return root.localStorage.getItem(K_OFF) === '1'; } catch (e) { return false; } }
  function aceita() { return 'serviceWorker' in nav && 'PushManager' in root && typeof root.Notification !== 'undefined'; }
  function permitido() { return aceita() && root.Notification.permission === 'granted'; }
  function reg() { return nav.serviceWorker.ready; }

  function pede(corpo, url) {
    return C().avisos.token().then(function (t) {
      corpo.t = t; corpo.dev = dev(); var s = JSON.stringify(corpo);
      /* texto puro: o Apps Script não aceita o pedido de verificação que o navegador faz antes de mandar JSON */
      return root.fetch(url || cfg.url, { method: 'POST', body: s, credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: s.length < 6e4, headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
    }).then(function (r) { if (!r.ok) throw Error('http'); return r.json(); });
  }
  function situacao(u) { return root.fetch(u + '?avisos=1', { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { return r.json(); }).then(function (j) { return j && j.avisos || { velho: 1 }; }, function () { return null; }); }
  /* Endereço do script para a equipe. O administrador que tem o link do Offvoos publica sozinho, sem tocar em nada. */
  function carrega() {
    var u = uid(); if (!u) return Promise.resolve(null); if (cfgUid === u && cfg) return Promise.resolve(cfg);
    return C().avisos.ler().then(function (d) {
      var ok = d && URLOK.test(d.url || '') && /^[\w-]{87}$/.test(d.pub || ''); cfg = ok ? { url: d.url, pub: d.pub } : null;
      return adm() ? publica() : null;
    }).then(function () { cfgUid = cfg ? u : ''; st.semCfg = !cfg; return cfg; }, function () { st.semCfg = true; return null; });
  }
  function publica() {
    var l = ''; try { l = (root.localStorage.getItem('vops_offvoos_link') || '').split('?')[0]; } catch (e) {}
    if (!URLOK.test(l)) { if (!cfg) st.script = 'sem'; return Promise.resolve(); }
    return situacao(l).then(function (a) {
      st.script = !a ? 'rede' : a.velho || !a.pub ? 'velho' : a.gat ? 'ok' : 'instalar';
      if (st.script !== 'ok' || cfg && cfg.url === l && cfg.pub === a.pub) return;
      /* Dois administradores com scripts diferentes: fica o que já está valendo, enquanto responder. */
      return (cfg && cfg.url !== l ? situacao(cfg.url) : Promise.resolve(null)).then(function (b) {
        if (b && b.gat && b.pub === cfg.pub) return;
        return C().avisos.gravar({ url: l, pub: a.pub }).then(function () { cfg = { url: l, pub: a.pub }; });
      });
    });
  }

  function voos() {
    var o = {}, L = []; try { L = JSON.parse(root.localStorage.getItem('loc6i')) || []; } catch (e) {}
    L.forEach(function (x) { if (!x || !x.id || x.f) return; var f = jget('loc6_' + x.id); if (f.m) o[x.id] = f; }); return o;
  }
  function monta() {
    var un = {}, dis = jget('loc6_r21_dis'), P = root.VOPSProgramacao, A = root.VOPSAero;
    try { Object.keys(UN).forEach(function (k) { if (Number.isFinite(Number(UN[k][2]))) un[k] = Number(UN[k][2]); }); } catch (e) {} /* eslint-disable-line no-undef */
    return agenda(voos(), {
      agora: Date.now(),
      montar: function (id, f, t) { return VOPS21.buildFlight(id, f, { now: t, unitMinutesMap: un, dismissed: dis }); }, /* eslint-disable-line no-undef */
      minutos: function (f) { try { return radMin(f.m, f.orig) || 0; } catch (e) { return 0; } }, /* eslint-disable-line no-undef */
      numero: function (id, f, dia) {
        var n = f.orig && f.orig.num || (/^\d{6,}$/.test(String(f.m.atend || '').trim()) ? String(f.m.atend).trim() : ''); if (n) return n;
        try { A.bases().some(function (b) { var g = P.ler(b.icao, dia), v = g && g.flights.filter(function (x) { return P.mesmo(x, dia, f.m, f.orig); })[0]; n = v && v.num || ''; return n; }); } catch (e) {} return n;
      }
    });
  }
  /* Liga este aparelho. Só chama o servidor quando o endereço mudou, uma vez por dia ou se forçado. */
  function ligar(forca) {
    if (ocupado) return ocupado;
    if (!permitido() || desligado() || !uid() || nav.onLine === false) return Promise.resolve(false);
    ocupado = carrega().then(function (c) {
      if (!c) { st.on = false; return false; }
      return reg().then(function (r) {
        return r.pushManager.getSubscription().then(function (s) {
          var k = jget(K); if (!s) return null;
          var igual = s.options && s.options.applicationServerKey ? b64(s.options.applicationServerKey) === c.pub : k.pub === c.pub;
          return igual && (!k.uid || k.uid === uid()) ? s : s.unsubscribe().then(function () { return null; });
        }).then(function (s) { return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: de64(c.pub) }); });
      }).then(function (s) {
        var k = jget(K); if (!forca && k.uid === uid() && k.end === s.endpoint && k.url === c.url && Date.now() - k.em < 864e5) { st.on = true; st.msg = ''; return true; }
        var a = monta();
        return pede({ sub: { e: s.endpoint, p: b64(s.getKey('p256dh')), a: b64(s.getKey('auth')) }, g: a.g, w: a.w }).then(function (j) {
          if (!j.ok) throw Error(j.err);
          jset(K, { uid: uid(), end: s.endpoint, url: c.url, pub: c.pub, em: Date.now(), h: JSON.stringify(a), n: j.n, nEm: Date.now() }); st.on = true; st.msg = ''; return true;
        });
      });
    }).catch(function (e) {
      st.on = false; st.msg = /conta/.test(e && e.message) ? 'O script não reconheceu a sua conta. Confira se você está na equipe.' : e && (e.name === 'AbortError' || e.name === 'NotAllowedError') ? 'Este navegador não deixou ligar os avisos.' : 'Não consegui ligar agora. Tento de novo sozinho.'; return false;
    }).then(function (x) { ocupado = null; pinta(); return x; });
    return ocupado;
  }
  /* Algum voo mudou: manda a agenda nova. Serve também para o PC atualizar o celular da mesma conta. */
  function sincroniza() {
    if (!uid() || ocupado || nav.onLine === false || !cfg) return Promise.resolve(false);
    try { if (C().state().status === 'sync') return Promise.resolve(false); } catch (e) {}
    var k = jget(K), a = monta(), h = JSON.stringify(a), eu = k.uid === uid();
    if (eu && k.h === h || eu && k.n === 0 && Date.now() - k.nEm < 216e5) return Promise.resolve(false);   /* nenhum aparelho ligado: só pergunta de novo em 6 horas */
    ocupado = pede({ g: a.g, w: a.w }).then(function (j) {
      if (!j.ok) return false; if (!eu) k = { uid: uid(), em: 0 };
      k.h = h; k.n = j.n; k.nEm = Date.now(); jset(K, k); return true;
    }).catch(function () { return false; }).then(function (x) { ocupado = null; return x; });
    return ocupado;
  }
  function tira() {
    if (!aceita()) return Promise.resolve();
    return nav.serviceWorker.getRegistration().then(function (r) { return r && r.pushManager.getSubscription(); }).then(function (s) { return s ? s.unsubscribe() : null; }).catch(function () {});
  }
  function desligar() {
    try { root.localStorage.setItem(K_OFF, '1'); } catch (e) {}
    st.on = false; var e = jget(K).end; try { root.localStorage.removeItem(K); } catch (x) {}
    return Promise.all([tira(), cfg && uid() ? pede({ tira: e || 'x' }).catch(function () {}) : null]).then(function () { pinta(); if (root.toast) root.toast('Avisos com o V-OPS fechado desligados neste aparelho.'); });
  }
  /* Ao sair da conta: este aparelho para de receber os avisos dela. Se não der tempo de avisar o script, o endereço morre aqui mesmo. */
  function sair() { var e = jget(K).end; try { root.localStorage.removeItem(K); } catch (x) {} st.on = false; if (e && cfg && uid()) pede({ tira: e }).catch(function () {}); return tira(); }
  function religar() { try { root.localStorage.removeItem(K_OFF); } catch (e) {} st.msg = ''; return ligar(true); }
  function teste() {
    if (testando) return Promise.resolve(false); testando = true; pinta();
    return ligar(true).then(function (ok) { return ok ? pede({ teste: 1 }) : null; }).then(function (j) {
      st.teste = !j ? '' : j.ok ? 'Enviado. Se não chegou em 1 minuto, veja nas configurações do celular se as notificações do navegador estão ligadas e se a bateria dele está como "Sem restrições".' : 'O serviço de notificação recusou o envio (código ' + (j.cod || j.err) + ').'; return !!(j && j.ok);
    }, function () { st.teste = 'O teste não foi enviado. Confira a internet.'; return false; }).then(function (x) { testando = false; pinta(); return x; });
  }
  function html() {
    var p = function (t) { return '<p class="sm" style="margin:0 0 8px">' + t + '</p>'; }, b = function (f, t, c) { return '<button' + (c ? ' class="p"' : '') + ' onclick="VOPSAvisos.' + f + '()"' + (testando ? ' disabled' : '') + '>' + t + '</button>'; };
    var ip = /iPhone|iPad|iPod/i.test(nav.userAgent) || /Macintosh/i.test(nav.userAgent) && nav.maxTouchPoints > 1;
    if (!aceita()) return ip && nav.standalone !== true ? p('<b>No iPhone, os avisos só chegam pelo ícone da tela de início.</b> No Safari, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra o V-OPS por esse ícone e ligue os avisos lá.') : '';
    if (!permitido()) return '';
    var s = adm() ? { velho: 'Falta colocar o script novo no Google para os avisos chegarem com o V-OPS fechado.', instalar: 'O script novo está no Google, mas falta executar a função "instalar".', sem: 'Falta o link do script em Conexões, Offvoos automático.', rede: 'O script do Google não respondeu agora.' }[st.script] : '';
    var h = s ? p('<b>' + s + '</b>') : '';
    if (desligado()) return h + p('<b>Com o V-OPS fechado: desligado neste aparelho.</b>') + b('religar', 'Ligar', 1);
    if (st.on) return h + p('Chegam mesmo com o V-OPS fechado. Podem atrasar alguns minutos.') + (st.teste ? p(st.teste) : '') + (testando ? p('<b>Feche o V-OPS agora.</b> O aviso de teste chega em uns 20 segundos.') : '') + '<div class="row">' + b('teste', testando ? 'Enviando…' : 'Mandar um teste', 1) + b('desligar', 'Desligar') + '</div>';
    return h + p('Por enquanto os avisos chegam só com o V-OPS aberto.' + (st.msg ? ' ' + st.msg : st.semCfg && !adm() ? ' O envio com ele fechado ainda não foi liberado para a sua conta.' : '')) + b('religar', 'Tentar de novo');
  }
  function pinta() { var e = DOC.getElementById('av-st'); if (e) e.innerHTML = html(); }

  /* Toque na notificação: abre o voo certo, na aba certa. */
  function abre(v, a) {
    if (!/^[0-9A-Za-z][\w-]{0,79}$/.test(v || '')) return; var n = 0;
    (function vai() {
      var ok = jget('loc6_' + v).m && !DOC.documentElement.hasAttribute('data-vops-gate') && typeof root.abrirVoo === 'function';
      if (!ok) { if (n++ < 60) setTimeout(vai, 500); return; }   /* espera o login e a nuvem */
      if (root.closeSheet) root.closeSheet(); root.abrirVoo(v); setTimeout(function () { try { root.tab(a === 'md' ? 'md' : 'st'); } catch (e) {} }, 120);
    })();
  }
  /* Sem resposta ou sem script novo, só tenta de novo em 10 minutos. */
  function vez() {
    if (!uid() || ocupado) return; var liga1 = permitido() && !desligado() && !st.on;
    if (liga1 || !cfg) { if (Date.now() < espera) return; espera = Date.now() + 6e5; if (liga1) ligar(); else carrega().then(pinta); }
    else if (jget(K).uid === uid() && permitido() && Date.now() - jget(K).em > 864e5) ligar(); else sincroniza();
  }
  /* ---------- radar: só pergunta pelos voos que estão na tela, no máximo a cada 4 minutos ---------- */
  var rad = { em: 0, k: '', on: false, ts: 0, R: {} };
  function radChave(e) { return e.getAttribute('data-radar') + e.getAttribute('data-e') + '/' + e.getAttribute('data-m'); }
  function radPinta() {
    DOC.querySelectorAll('[data-radar]').forEach(function (e) {
      var c = rad.R[radChave(e)]; if (!c || !rad.ts) return;
      var id = e.getAttribute('data-voo'), f = id ? jget('loc6_' + id) : {}, t = radarTexto(c, { ts: rad.ts, voo: !!id, dep: f.op21 && f.op21.depReal || '' });
      if (e._h === t.h) return; e._h = t.h; e.innerHTML = t.h; e.hidden = false; e.classList.toggle('cedo', t.cedo);
    });
  }
  function radVez() {
    if (DOC.hidden) return; var E = [].filter.call(DOC.querySelectorAll('[data-radar]'), function (e) { return Math.abs(Date.now() - e.getAttribute('data-e')) < 216e5; }); if (!E.length) return; radPinta();
    var L = {}; E.forEach(function (e) { L[radChave(e)] = { p: e.getAttribute('data-radar'), e: +e.getAttribute('data-e'), m: +e.getAttribute('data-m') }; });
    var ks = Object.keys(L).sort().slice(0, 12), k = ks.join(); if (rad.on || !cfg || !uid() || nav.onLine === false || Date.now() - rad.em < (k === rad.k ? 24e4 : 5000)) return;
    rad.on = true; rad.em = Date.now(); rad.k = k;
    pede({ r: ks.map(function (x) { return L[x]; }) }).then(function (j) {
      if (!j || !j.ok || !j.radar || !j.radar.ts || j.radar.erro === 'sem') return;
      rad.ts = j.radar.ts; ks.forEach(function (x, i) { rad.R[x] = j.radar.L[i]; }); radPinta();
    }).catch(function () {}).then(function () { rad.on = false; });
  }
  function radUsa(e) {
    var b = e.target.closest && e.target.closest('[data-rad-dec]'), cx = b && b.closest('[data-voo]'); if (!cx || typeof root.setDecolagem !== 'function') return;
    var id = cx.getAttribute('data-voo'), h = b.getAttribute('data-rad-dec');
    if (root.setDecolagem(id, h)) { if (root.toast) root.toast('Decolagem anotada: ' + h + '.'); if (root.radarAnotou) root.radarAnotou(id); radPinta(); }
  }
  function liga() {
    DOC.addEventListener('click', radUsa); setInterval(radVez, 3000);
    var q = new URLSearchParams(root.location.search), v = q.get('aviso');
    if (v) { var a = q.get('aba'); q.delete('aviso'); q.delete('aba'); var r = String(q); try { root.history.replaceState(null, '', root.location.pathname + (r ? '?' + r : '') + root.location.hash); } catch (e) {} abre(v, a); }
    if ('serviceWorker' in nav) nav.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.vopsAviso) abre(e.data.vopsAviso, e.data.aba); });
    setTimeout(vez, 6000); setInterval(function () { if (!DOC.hidden) vez(); }, 20000);
    DOC.addEventListener('visibilitychange', function () { if (DOC.hidden) sincroniza(); });
  }
  if (DOC.readyState === 'complete') liga(); else root.addEventListener('load', liga);
  Object.assign(puro, { ligar: ligar, religar: religar, desligar: desligar, sair: sair, teste: teste, html: html, sincroniza: sincroniza, monta: monta, abre: abre,
    ativo: function () { return st.on && permitido(); }, scriptVelho: function () { return adm() && /^(velho|instalar)$/.test(st.script) ? st.script : ''; } });
  return puro;
});
