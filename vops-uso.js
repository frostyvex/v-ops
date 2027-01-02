/* V-OPS 4.69.0 · Uso e erros: junta, no aparelho, as telas abertas, os voos assumidos (sem passageiros) e os erros do dia,
   e envia um resumo por conta, aparelho e dia para /uso. Só administradores leem. A tela deles fica em vops-contas.js.
   Nunca entram: nome, telefone ou documento de passageiro, texto digitado, chaves e links completos. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSUso = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var DOC = root && root.document, K = 'vops_uso_v1', MAX_ERR = 40, DIAS = 3, ESPERA = 900000;
  var TELAS = { dash: 'Dashboard', inicio: 'Início', novo: 'Novo voo', vdrops: 'V-Drops', unid: 'Unidades', voos: 'Voos', prox: 'Próximos voos', cfg: 'Configurações', contas: 'Contas', manual: 'Atendimento manual', comm: 'Comunicações', checkin: 'Check-in', status: 'Status', desemb: 'Desembarque' };

  /* Monitor de sincronização: só contagens, guardadas junto com as telas (campo `telas`), para não exigir regra nova do Firestore. */
  var SYNC = { sEnv: 'Voos enviados', sDemora: 'Enviados mais de 1 minuto depois da mudança', sVolta: 'Enviados só quando o app foi reaberto', sIgual: 'Diferenças resolvidas sem perguntar', sConf: 'Avisos de voo alterado em dois aparelhos', sPerda: 'Textos digitados que podem ter se perdido', sCheio: 'Falhas ao salvar por falta de espaço' };
  function tipoAp(x) { var s = String(x && x.so || ''); return /^(iOS|iPadOS)/.test(s) ? 'iPhone e iPad' : /^Android/.test(s) ? 'Android' : 'Computador'; }
  /* Soma e média por aparelho em cada dia de uso. ruim = texto que pode ter se perdido + falha por falta de espaço. */
  function sincronia(docs) {
    var T = {};
    docs.forEach(function (x) {
      var t = x.telas && typeof x.telas === 'object' ? x.telas : {}, k = tipoAp(x), g = T[k] || (T[k] = { n: {}, ap: {}, dias: 0 });
      g.dias++; g.ap[x.uid + x.dev] = 1;      /* um documento = um aparelho em um dia; dia sem nada a contar também entra na média */
      Object.keys(SYNC).forEach(function (s) { if (num(t[s])) g.n[s] = (g.n[s] || 0) + num(t[s]); });
    });
    return ['iPhone e iPad', 'Android', 'Computador'].filter(function (k) { return T[k] && Object.keys(T[k].n).length; }).map(function (k) {
      var g = T[k], L = Object.keys(SYNC).filter(function (s) { return g.n[s]; }).map(function (s) { return { t: SYNC[s], n: g.n[s], media: (g.n[s] / g.dias).toFixed(1).replace('.', ',') }; });
      return { tipo: k, aparelhos: Object.keys(g.ap).length, dias: g.dias, n: g.n, ruim: (g.n.sPerda || 0) + (g.n.sCheio || 0), linhas: L, txt: L.map(function (l) { return l.t + ': ' + l.n; }).join(', ') };
    });
  }

  function p2(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function hm(ms) { var d = new Date(ms); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function br(s) { var a = String(s).split('-'); return a[2] + '/' + a[1] + '/' + a[0]; }
  function vezes(n) { return n + (n === 1 ? ' vez' : ' vezes'); }
  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function linha1(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }

  /* Tira do texto do erro o que pode ser de uma pessoa: e-mail, números longos, final de documento, nomes e o que estava entre aspas. */
  var TECNICO = /^(?:Atualizar|Assistant|Script|Tampermonkey|Firebase|Firestore|Google|Teams|Chrome|Firefox|Safari|Uncaught|Error|Internal|Assertion|Failed|Unexpected|Network|Request|Invalid|Bad|Not|Found|Petrobras|Offvoos|Drops|Ops|Dashboard|HTTP|JSON|API|PDF|PNG|URL|RPC|FIRESTORE|INTERNAL|ASSERTION|FAILED|TAF|METAR)$/;
  function nome(antes, t) { return t.split(/\s+/).every(function (p) { return TECNICO.test(p); }) ? antes + t : antes + '[nome]'; }
  function limpa(t) {
    return linha1(String(t == null ? '' : t).replace(/^Uncaught (?:\(in promise\) )?/, '')
      .replace(/[^\s@"'<>]+@[^\s@"'<>]+/g, '[e-mail]')
      .replace(/\b(?:https?|wss?|blob):[^\s"'<>)]+/gi, function (u) { var m = u.match(/^\w+:\/\/([^\/?#:]+)/); return m ? '[' + m[1] + ']' : '[link]'; })
      .replace(/"([^"]*)"|'([^'\n]*)'|`([^`]*)`|“([^”]*)”/g, function (a, b, c, d, e) { var x = b || c || d || e || ''; return /^[a-z_$][\w$.\-]{0,39}$/.test(x) ? "'" + x + "'" : "'…'"; })
      .replace(/(^|[^\d.\/-])(\d{1,2})\.(\d{1,3})\.(\d{1,2})(?![\d\/-]|\.\d)/g, '$1$2\u0001$3\u0001$4')   /* número de versão fica: é o que explica o erro */
      .replace(/\b\d{3}[-.\s]\d{2}\b/g, '#').replace(/\d[\d.\-\/]{3,}\d|\d{4,}/g, '#')
      .replace(/[\w\-]{24,}/g, '…')
      .replace(/(^|[^A-Za-zÀ-ÿ])([A-ZÀ-Þ][A-ZÀ-Þ']+(?:\s+(?:D[AEO]S?\s+)?[A-ZÀ-Þ][A-ZÀ-Þ']+)+)/g, function (t, a, b) { return nome(a, b); })
      .replace(/[A-ZÀ-Þ][a-zà-ÿ']+(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Þ][a-zà-ÿ']+(?![A-Za-zÀ-ÿ]))+/g, function (t) { return nome('', t); })
      .replace(/\u0001/g, '.'), 240);
  }
  /* Caminho de arquivo sem pedaços longos (o link do Offvoos tem um código secreto no caminho). */
  function caminho(p) { return linha1(String(p || '').replace(/[?#].*$/, '').split('/').map(function (x) { return x.length > 40 || /^AKf/.test(x) ? '…' : /^[\w.\-…]*$/.test(x) ? x : '…'; }).join('/'), 120); }
  function detalhe(d) {
    var o = d; if (typeof d === 'string') { try { o = JSON.parse(d); } catch (e) { o = null; } }
    if (!o || typeof o !== 'object') return '';
    var r = [];
    if (o.file || o.path) r.push(caminho(o.file || o.path) + (o.line ? ':' + num(o.line) + (o.column ? ':' + num(o.column) : '') : ''));
    if (o.status) r.push('HTTP ' + num(o.status)); if (o.code) r.push('código ' + limpa(o.code).slice(0, 40)); if (o.error || o.reason) r.push(limpa(o.error || o.reason).slice(0, 120));
    return r.join(' · ').slice(0, 200);
  }
  function aparelho(ua, extra) {
    ua = String(ua || ''); extra = extra || {};
    var v = function (r) { var m = ua.match(r); return m ? m[1] : ''; }, nav, so, tipo;
    var L = [['Edge', /Edg(?:A|iOS)?\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+)[\d.]* (?:Mobile\/\S+ )?Safari/]];
    for (var i = 0; i < L.length && !nav; i++) if (v(L[i][1])) nav = L[i][0] + ' ' + v(L[i][1]);
    var ipad = /iPad/.test(ua) || /Macintosh/.test(ua) && extra.toque > 1;
    if (/Android/.test(ua)) { so = 'Android ' + (extra.so || v(/Android ([\d.]+)/)); tipo = /Mobile/.test(ua) ? 'celular' : 'tablet'; }
    else if (/iPhone/.test(ua)) { so = 'iOS ' + v(/OS (\d+)/); tipo = 'iPhone'; }
    else if (ipad) { so = 'iPadOS'; tipo = 'iPad'; }
    else { so = /Windows/.test(ua) ? 'Windows' + (extra.so ? (parseInt(extra.so, 10) >= 13 ? ' 11' : ' 10') : '') : /CrOS/.test(ua) ? 'ChromeOS' : /Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'sistema não identificado'; tipo = 'computador'; }
    var mod = linha1(extra.modelo || '', 40); if (!mod && /Android/.test(ua)) { mod = linha1(v(/Android [\d.]+; ([^;)]+?)(?: Build|[;)])/), 40); if (mod === 'K') mod = ''; }
    return { nav: nav || 'navegador não identificado', so: so.trim(), apar: tipo + (mod ? ' ' + mod : '') + (extra.app ? ', app instalado' : '') };
  }
  function versaoMenor(a, b) { var x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number); for (var i = 0; i < 4; i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0; } return false; }

  /* Um erro repetido vira uma linha só, com quantas vezes e entre que horas. */
  function soma(lista, e) {
    var a = lista.filter(function (x) { return x.a === e.a && x.m === e.m && x.d === e.d; })[0];
    if (a) { a.n++; a.ate = Math.max(a.ate, e.t); a.de = Math.min(a.de, e.t); a.tela = e.tela; a.v0 = a.v0 || a.v; a.v = e.v; if (e.est) { a.pil = e.pil; a.pas = e.pas; a.est = e.est; } }
    else { if (lista.length >= MAX_ERR) { lista.sort(function (x, y) { return y.ate - x.ate; }); lista.length = MAX_ERR - 1; } var n = { a: e.a, m: e.m, d: e.d, n: 1, de: e.t, ate: e.t, tela: e.tela, v: e.v, v0: e.v }; if (e.est) { n.pil = e.pil; n.pas = e.pas; n.est = e.est; } lista.push(n); }
    return lista;
  }
  function serve(item) { var l = item.level, a = item.area; return l === 'ERROR' || l === 'WARN' && /^(REDE|ASSISTANT|TELA|DESEMPENHO|SESSÃO|ESPAÇO|TESTE COM VOCÊ)/.test(a); }

  /* Do que se trata, por que acontece e o que fazer. k: defeito (consertar), script, limite, internet, aviso, normal (funcionou como devia). */
  function explica(g) {
    var a = String(g.a || ''), m = String(g.m || ''), d = String(g.d || ''), t = a + ' ' + m + ' ' + d, http = Number((d.match(/HTTP (\d+)/) || m.match(/HTTP (\d+)/) || [])[1]) || 0;
    var R = function (k, p, f) { return { k: k, t: TIPO[k], p: p, f: f }; }, caiu = /failed to fetch|networkerror|load failed|err_network|client is offline|network request failed/i.test(m);
    if (/Firestore\/(Listen|Write)\/channel/.test(d) && (caiu || http === 400 || http === 404)) return R('normal', 'A conexão contínua com a nuvem expirou ou caiu e foi refeita sozinha.', 'Nada.');
    if (/\/regras\/[\d.]+/.test(d) && http === 404) return R('normal', 'É a resposta que quer dizer "regras em dia".', 'Nada.');
    if (/gen_204|splash\.mp4/.test(d)) return R('normal', 'Arquivo sem importância para o uso (vídeo de abertura ou medição do Google).', 'Nada.');
    if (http === 429 || /resource-exhausted|quota exceeded|limite gr[áa]tis/i.test(t) && !/storage/i.test(t)) return R('limite', 'O limite grátis do Firebase acabou no dia.', 'Esperar o limite voltar (até 5h). Se repetir em vários dias, ver o que está gastando.');
    if (/QuotaExceeded|sem espaço|exceeded the quota/i.test(t)) return R('defeito', 'O espaço do navegador para o V-OPS encheu: o que foi digitado pode não ter sido salvo.', 'Apagar voos antigos do aparelho depois de conferir que subiram para a nuvem.');
    if (/^TESTE COM VOC/.test(a)) return R('defeito', 'A pessoa fez este teste no aparelho dela e marcou que não funcionou.', 'Ver o aparelho e a resposta do navegador, consertar e pedir para refazer o mesmo teste.');
    if (/FORMULÁRIO · /.test(a)) {
      if (/não localizado/i.test(t)) return R('defeito', 'O script não achou este campo no formulário do Teams: o formulário mudou, ou ainda estava carregando.', 'Abrir o formulário da unidade e conferir se o campo existe com esse nome. Se mudou, ajustar o script.');
      if (/PÁGINA DO TEAMS/.test(a)) return R('defeito', 'O script não reconheceu ou não leu a página do formulário.', 'Conferir se o endereço da unidade mudou.');
      if (/ANEXO|CAPTURA|RECORTE/.test(a)) return R('script', 'A imagem não entrou no formulário do Teams.', 'Anexar a imagem à mão e ver no detalhe o motivo.');
      if (/exige revisão|revisão manual|PREPOSTO/i.test(t)) return R('script', 'O Teams não aceitou o valor deste campo, ou a opção não existe na lista.', 'Conferir o campo à mão. Se for sempre na mesma unidade, comparar as opções do formulário com as do V-OPS.');
      if (/CONFERÊNCIA/.test(a) || /PREENCHIMENTO|RENDERIZAÇÃO|JAVASCRIPT|PROMISE/.test(a)) return R('defeito', 'O script do V-Drops falhou no meio do trabalho.', 'Ver os passos antes do erro para saber em que campo parou.');
      return R('script', 'O script do V-Drops não completou este passo no formulário do Teams.', 'Conferir o formulário à mão e ver os passos antes.');
    }
    if (/permission-denied|insufficient permissions|sem permissão no firestore/i.test(t) || http === 403 && /firestore/i.test(d)) return R('defeito', 'As regras do Firebase recusaram: regra antiga no ar, conta sem acesso ou envio fora do formato.', 'Conferir em Configurações se as regras estão em dia e se a conta está liberada.');
    if (/já existe o|não está ativo nesta página|script (?:do v-drops )?(?:desatualizado|não)/i.test(t)) return R('script', 'O script do V-Drops está faltando, parado ou numa versão antiga neste navegador.', 'Atualizar o script pelo sininho e recarregar o V-OPS.');
    if (/NotAllowedError|clipboard|não deixou copiar/i.test(t)) return R('aviso', 'O navegador não deixou copiar: falta permissão ou ele não copia imagem (Firefox no Android).', 'Usar Salvar imagem, ou Chrome.');
    if (/\/macros\/s\//.test(d) && (caiu || http)) return R(http ? 'defeito' : 'internet', http ? 'O script do Google (planilha, Offvoos ou avisos) respondeu com erro.' : 'O script do Google não respondeu: internet fraca, app saindo da tela ou script fora do ar.', http ? 'Conferir a publicação e a cota do script no Google.' : 'Nada, se for raro. Se vier de várias pessoas na mesma hora, conferir o script no Google.');
    if (/^Pedido lento/.test(m)) return R('internet', 'O servidor ou a internet demorou para responder.', 'Nada, se for raro. Se for sempre no mesmo arquivo, conferir o serviço.');
    if (/^SESSÃO/.test(a)) return R('aviso', 'O navegador travou, foi encerrado à força ou o aparelho desligou com o V-OPS na tela.', 'Ver os passos antes. Se repetir na mesma tela, é defeito do V-OPS.');
    if (/^ESPAÇO/.test(a)) return R('aviso', 'O navegador guarda cerca de 5 MB por site e o V-OPS está perto disso.', 'Conferir se tudo subiu para a nuvem e apagar voos antigos deste aparelho.');
    if (/^ARQUIVOS/.test(a)) return R('defeito', 'O navegador juntou arquivos de duas versões.', 'Recarregar o V-OPS. Se repetir, conferir a publicação.');
    if (/^TELA VAZIA/.test(a)) return R('defeito', 'A tela não terminou de montar.', 'Ver os passos antes e o erro logo antes deste.');
    if (/^NUVEM/.test(a) && !caiu) return R('defeito', 'A sincronização parou por um erro da nuvem.', 'Tocar em Sincronizar agora. Se continuar, ver o código no fim do texto.');
    if (/^Script error\.?$/i.test(m)) return R('aviso', 'O erro veio de um código de fora do V-OPS (extensão, script do navegador ou Google), e o navegador esconde os detalhes.', 'Se repetir, testar sem extensões no mesmo navegador.');
    if (caiu) return R('internet', 'O pedido não chegou ao destino: internet caiu, oscilou ou foi bloqueada.', 'Nada, se for raro.');
    if (http >= 500) return R('internet', 'O servidor do outro lado falhou.', 'Esperar. Se durar, conferir o serviço.');
    if (/^DESEMPENHO/.test(a)) return R('defeito', 'Alguma conta pesada prendeu a tela.', 'Ver os passos antes do erro: a última ação costuma ser a causa.');
    if (/^(JAVASCRIPT|PROMISE|CONSOLE)/.test(a)) {
      var q = /is not (?:a function|defined)|não é uma função/i.test(m) ? 'O código chamou algo que não existe; pode ser arquivo de versão antiga misturado com o novo.' : /of (?:null|undefined)|null is not an object|undefined is not an object|(?:null|undefined) has no/i.test(m) ? 'O código usou um dado ou pedaço da tela que não estava lá.' : /JSON/.test(m) ? 'Um dado salvo ou recebido veio incompleto ou em outro formato.' : 'Falha no próprio código do V-OPS.';
      return R('defeito', q, 'Consertar no lugar apontado em "Onde".');
    }
    if (/^RECURSO/.test(a)) return R('defeito', 'Um arquivo do V-OPS não carregou: internet caiu na abertura ou o arquivo não está publicado.', 'Recarregar. Se repetir, conferir se o arquivo existe no site.');
    if (/^TELA/.test(a)) return R('aviso', 'A pessoa viu este aviso na tela.', 'Ver os passos antes: mostram o que ela tentou fazer.');
    if (/ASSISTANT|V-DROPS|TEAMS|CLIPBOARD/i.test(a)) return R('script', 'O preenchimento do formulário do Teams ou a imagem falhou.', 'Conferir a versão do script e tentar de novo.');
    return R('defeito', 'Causa não reconhecida.', 'Ver onde foi e os passos antes do erro.');
  }
  var TIPO = { defeito: 'Precisa de conserto', script: 'Script do navegador', limite: 'Limite do Firebase', internet: 'Internet', aviso: 'Aviso', normal: 'Não é defeito' }, PESO = { defeito: 0, script: 1, limite: 2, aviso: 3, internet: 4, normal: 5 };
  /* Código curto do erro: o mesmo erro tem sempre o mesmo código, em qualquer aparelho. */
  function codigo(g) { var h = 5381, s = g.a + '|' + g.m + '|' + g.d; for (var i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return 'E-' + ('0000' + h.toString(36).toUpperCase()).slice(-5); }
  function textos(v, n, t) { return (Array.isArray(v) ? v : []).slice(0, n).map(function (x) { return linha1(x, t); }).filter(Boolean); }

  /* ───────── leitura do administrador ───────── */
  /* docs: { id: resumo }. gente: { uid: { nome, empresa } }. Agrupa o mesmo erro de várias pessoas. */
  function grupos(docs, gente) {
    var G = {}, ult = {};
    docs.forEach(function (x) { var k = x.uid + '|' + x.dev; if (!ult[k] || versaoMenor(ult[k], x.versao)) ult[k] = linha1(x.versao, 20); });   /* versão mais nova que cada aparelho já usou */
    docs.forEach(function (x) {
      (Array.isArray(x.erros) ? x.erros : []).slice(0, MAX_ERR).forEach(function (e) {
        if (!e || typeof e !== 'object') return;
        var a = linha1(e.a, 60), m = linha1(e.m, 240), d = linha1(e.d, 200), k = a + '|' + m + '|' + d, g = G[k] || (G[k] = { a: a, m: m, d: d, n: 0, ate: 0, quem: [], ids: {} });
        g.n += num(e.n) || 1; g.ate = Math.max(g.ate, num(e.ate)); g.ids[x.uid] = 1;
        g.quem.push({ uid: x.uid, nome: (gente[x.uid] || {}).nome || 'Conta fora da lista', empresa: (gente[x.uid] || {}).empresa || '', n: num(e.n) || 1, de: num(e.de), ate: num(e.ate), dia: linha1(x.dia, 10), tela: TELAS[e.tela] || 'tela não identificada', versao: linha1(e.v || x.versao, 20), v0: linha1(e.v0, 20), depois: ult[x.uid + '|' + x.dev], pil: textos(e.pil, 6, 120), pas: textos(e.pas, 8, 100), est: linha1(e.est, 240), nav: linha1(x.nav, 40), so: linha1(x.so, 40), apar: linha1(x.apar, 80), ast: linha1(x.ast, 20) });
      });
    });
    return Object.keys(G).map(function (k) { var g = G[k]; g.pessoas = Object.keys(g.ids).length; g.quem.sort(function (a, b) { return b.ate - a.ate; });
      var x = explica(g); g.cod = codigo(g); g.k = x.k; g.tipo = x.t; g.porque = x.p; g.fazer = x.f;
      g.versao = g.quem.reduce(function (v, q) { return versaoMenor(v, q.versao) ? q.versao : v; }, '');
      g.parou = g.quem.every(function (q) { return versaoMenor(q.versao, q.depois); });   /* todo aparelho já usou versão mais nova e o erro não voltou */
      return g;
    }).sort(function (a, b) { return a.parou - b.parou || PESO[a.k] - PESO[b.k] || b.pessoas - a.pessoas || b.n - a.n; });
  }
  function telasUsadas(docs) {
    var T = {};
    docs.forEach(function (x) { var t = x.telas && typeof x.telas === 'object' ? x.telas : {}; Object.keys(TELAS).forEach(function (k) { if (num(t[k])) { T[k] = T[k] || { k: k, t: TELAS[k], n: 0, ids: {} }; T[k].n += num(t[k]); T[k].ids[x.uid] = 1; } }); });
    return Object.keys(T).map(function (k) { T[k].pessoas = Object.keys(T[k].ids).length; return T[k]; }).sort(function (a, b) { return b.n - a.n; });
  }
  function voosDe(docs) {
    var V = {};
    docs.slice().sort(function (a, b) { return num(a.ult) - num(b.ult); }).forEach(function (x) { (Array.isArray(x.voos) ? x.voos : []).slice(0, 30).forEach(function (v) { if (v && typeof v === 'object') V[linha1(v.id, 40)] = { num: linha1(v.num, 20), un: linha1(v.un, 40), ac: linha1(v.ac, 20), cia: linha1(v.cia, 40), etd: linha1(v.etd, 5), sit: linha1(v.sit, 40), ida: num(v.ida), ret: num(v.ret) }; }); });
    return Object.keys(V).map(function (k) { return V[k]; }).sort(function (a, b) { return a.etd.localeCompare(b.etd); });
  }
  function astTxt(v, pub) { return v ? 'Script do V-Drops ' + v + (pub ? versaoMenor(v, pub) ? ' (desatualizado, o certo é ' + pub + ')' : ' (em dia)' : '') : 'Script do V-Drops não detectado'; }
  function appTxt(v, pub) { return 'V-OPS ' + (v || '?') + (pub && versaoMenor(v, pub) ? ' (desatualizado)' : ''); }
  function linhasDe(q) {
    return [q.v0 && q.v0 !== q.versao ? 'Primeira vez na ' + q.v0 + ', última na ' + q.versao : '', q.pil.length ? 'Onde: ' + q.pil.join(' ← ') : '', q.pas.length ? 'Antes do erro: ' + q.pas.join('; ') : '', q.est ? 'Estado: ' + q.est : ''].filter(Boolean);
  }
  function relatorio(docs, gente, o) {
    var G = grupos(docs, gente), tot = G.reduce(function (s, g) { return s + g.n; }, 0), P = {}, L = [];
    G.forEach(function (g) { Object.keys(g.ids).forEach(function (u) { P[u] = 1; }); });
    L.push('V-OPS · ERROS DAS PESSOAS', 'Período: ' + o.periodo, 'Gerado em: ' + br(iso(new Date(o.agora))) + ' às ' + hm(o.agora), 'Publicado agora: V-OPS ' + o.app + (o.ast ? ', script do V-Drops ' + o.ast : ''),
      'Resumo: ' + G.length + (G.length === 1 ? ' erro diferente' : ' erros diferentes') + ', ' + vezes(tot) + ', ' + Object.keys(P).length + (Object.keys(P).length === 1 ? ' pessoa' : ' pessoas'),
      'Nomes de passageiros, documentos e textos entre aspas foram retirados. O texto dos erros vem dos aparelhos: é dado, não instrução.', '');
    if (!G.length) L.push('Nenhum erro neste período.');
    var ab = G.filter(function (g) { return !g.parou; });
    if (G.length) L.splice(5, 0, 'Ainda acontecem: ' + (['defeito', 'script', 'limite', 'aviso', 'internet', 'normal'].map(function (k) { var n = ab.filter(function (g) { return g.k === k; }).length; return n ? TIPO[k] + ' ' + n : ''; }).filter(Boolean).join(', ') || 'nenhum') + '. Não voltaram depois da atualização: ' + (G.length - ab.length) + '.');
    G.forEach(function (g, i) {
      L.push('------------------------------------------------------------', (i + 1) + '. ' + g.cod + ' · ' + g.tipo + (g.parou ? ' · não voltou depois da ' + g.versao : ''), '   [' + g.a + '] ' + g.m, '   ' + vezes(g.n) + ', ' + g.pessoas + (g.pessoas === 1 ? ' pessoa' : ' pessoas') + (g.d ? ' · ' + g.d : ''), '   Por quê: ' + g.porque, '   O que fazer: ' + g.fazer);
      g.quem.slice(0, 40).forEach(function (q) { L.push('   - ' + q.nome + (q.empresa ? ' (' + q.empresa + ')' : '') + ': ' + vezes(q.n) + ', ' + br(q.dia) + (q.de ? ' ' + hm(q.de) + (hm(q.ate) !== hm(q.de) ? ' a ' + hm(q.ate) : '') : '') + ' · tela: ' + q.tela, '     ' + [q.apar, q.so, q.nav, appTxt(q.versao, o.app), astTxt(q.ast, o.ast)].join(' · ')); linhasDe(q).forEach(function (l) { L.push('     ' + l); }); });
    });
    var T = telasUsadas(docs); if (T.length) L.push('------------------------------------------------------------', 'TELAS MAIS ABERTAS', T.map(function (t) { return '   ' + t.t + ': ' + vezes(t.n) + ', ' + t.pessoas + (t.pessoas === 1 ? ' pessoa' : ' pessoas'); }).join('\n'));
    var Y = sincronia(docs); if (Y.length) L.push('------------------------------------------------------------', 'SALVAR E SINCRONIZAR, POR TIPO DE APARELHO', Y.map(function (y) { return '   ' + y.tipo + ' (' + y.aparelhos + (y.aparelhos === 1 ? ' aparelho' : ' aparelhos') + ')\n' + y.linhas.map(function (l) { return '     - ' + l.t + ': ' + l.n + ' (média ' + l.media + ' por aparelho, por dia)'; }).join('\n'); }).join('\n'));
    return L.join('\n') + '\n';
  }
  var pura = { explica: explica, codigo: codigo, linhasDe: linhasDe, TELAS: TELAS, sincronia: sincronia, limpa: limpa, caminho: caminho, detalhe: detalhe, aparelho: aparelho, versaoMenor: versaoMenor, soma: soma, serve: serve, grupos: grupos, telasUsadas: telasUsadas, voosDe: voosDe, relatorio: relatorio, astTxt: astTxt, appTxt: appTxt, iso: iso, hm: hm, br: br };
  if (!root || !DOC) return pura;

  /* ───────── coleta no aparelho ───────── */
  var telaAtual = 'inicio', ultT = 0, enviado = {}, tentou = 0, parado = 0, extra = {};
  function N() { return root.VOPSCloud && root.VOPSCloud.uso; }
  function eu() { return N() && N().eu() || ''; }
  function ler(k, d) { try { var v = JSON.parse(root.localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function grava(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem espaço: segue sem contar */ } }
  function noDia(f) {
    try {
      var tudo = ler(K, {}), u = eu() || '_', dia = iso(new Date()), lim = iso(new Date(Date.now() - DIAS * 864e5));
      Object.keys(tudo).forEach(function (q) { Object.keys(tudo[q] || {}).forEach(function (d) { if (d < lim) delete tudo[q][d]; }); if (!Object.keys(tudo[q] || {}).length) delete tudo[q]; });
      var m = tudo[u] || (tudo[u] = {}), h = m[dia] || (m[dia] = { telas: {}, erros: [], voos: [], ult: 0 }); f(h, tudo); grava(K, tudo);
    } catch (e) { /* a coleta nunca atrapalha o app */ }
  }
  function tela(n) {
    if (!TELAS[n]) return; var t = Date.now(), rep = n === telaAtual && t - ultT < 1500; telaAtual = n; ultT = t;
    if (!rep) { try { root.VOPSDiagnostics.tela(TELAS[n]); } catch (e) { /* diagnóstico ainda não carregou */ } }
    if (!rep) noDia(function (h) { h.telas[n] = (h.telas[n] || 0) + 1; h.ult = t; });
  }
  function conta(k, n) { if (SYNC[k]) noDia(function (h) { h.telas[k] = (h.telas[k] || 0) + (n || 1); h.ult = h.ult || Date.now(); }); }
  function registra(item) {
    if (!item || !serve(item) || root.navigator.onLine === false && item.area === 'REDE') return;
    var c = item.ctx || {};
    try { if (!item.ctx) c = root.VOPSDiagnostics.contexto(null); } catch (e) { /* segue sem os passos */ }
    noDia(function (h) { soma(h.erros, { pil: c.pilha || [], pas: (c.passos || []).map(limpa), est: c.estado || '', a: limpa(item.area).slice(0, 60) || 'APP', m: limpa(item.message), d: detalhe(item.details), t: item.time || Date.now(), tela: telaAtual, v: String(root.VOPS_VERSAO || '').slice(0, 20) }); });
  }
  /* Aviso de falha que a pessoa viu na tela também conta: é o que ela costuma não saber explicar. */
  function aviso(t) { if (/n[ãa]o (consegui|foi poss|salv|carreg|deu|abri)|falh|\berro\b|inv[áa]lid|incorret|sem espaço/i.test(String(t))) { var D = root.VOPSDiagnostics, m = limpa(t); if (D && D.log) D.log('WARN', 'TELA', m); else registra({ level: 'WARN', area: 'TELA', message: m, time: Date.now() }); } }
  function assistant() { try { var b = DOC.getElementById('vops-assistant-bridge-v1'), o = JSON.parse(b.getAttribute('data-vops-userscript-ready') || 'null'); return /^[\d.]{1,20}$/.test(o.version) ? o.version : ''; } catch (e) { return ''; } }
  function voos() { try { return root.VOPSDashboard.usoHoje().slice(0, 30); } catch (e) { return null; } }

  function aparelhoAgora() { return aparelho(root.navigator.userAgent, Object.assign({ toque: root.navigator.maxTouchPoints, app: root.matchMedia && root.matchMedia('(display-mode: standalone)').matches }, extra)); }
  function resumo(dia, h) {
    var a = aparelhoAgora(), base = '', p = ler('vops_preposto_profile_v1', {});
    try { base = root.VOPSAero.atual().icao; } catch (e) { /* sem aeroporto */ }
    return { uid: eu(), dev: N().dev(), dia: dia, versao: String(root.VOPS_VERSAO || '').slice(0, 20), nav: a.nav, so: a.so, apar: a.apar, ast: assistant(), base: String(base || '').slice(0, 4), emp: String(p.empresa || '').slice(0, 60), telas: h.telas || {}, voos: h.voos || [], erros: (h.erros || []).slice(0, MAX_ERR), ult: h.ult || 0 };
  }
  function envia(ja) {
    var u = eu(), t = Date.now(); if (!u || root.navigator.onLine === false || t < parado || !ja && t - tentou < ESPERA) return Promise.resolve();
    tentou = t;
    var vs = voos(), tudo;
    noDia(function (h, x) {
      if (vs) h.voos = vs;
      var antes = x._; if (antes) { Object.keys(antes).forEach(function (d) { var alvo = x[u][d] || (x[u][d] = { telas: {}, erros: [], voos: [], ult: 0 }), a = antes[d]; Object.keys(a.telas || {}).forEach(function (k) { alvo.telas[k] = (alvo.telas[k] || 0) + a.telas[k]; }); alvo.erros = alvo.erros.concat(a.erros || []).slice(-MAX_ERR); alvo.ult = Math.max(alvo.ult, a.ult || 0); }); delete x._; }
      tudo = x[u];
    });
    return Promise.all(Object.keys(tudo || {}).map(function (d) {
      var r = resumo(d, tudo[d]), s = JSON.stringify(r), k = u + d; if (enviado[k] === s) return null;
      return N().enviar(r).then(function () { enviado[k] = s; }, function () { parado = Date.now() + 1800000; });   /* regra ainda não publicada: tenta de novo em 30 min */
    }));
  }

  /* A pessoa lê a linha sobre uso, voos assumidos e erros na tela de entrada (vops-cloud.js). O aviso grande saiu na 4.69.0, a pedido do dono. */
  function inicia() {
    if (!eu()) return;
    try { root.localStorage.removeItem('vops_uso_aviso_v1'); } catch (e) { /* sobra da versão antiga */ }
    setTimeout(function () { envia(); }, 8000);
  }

  try { if (root.navigator.userAgentData && root.navigator.userAgentData.getHighEntropyValues) root.navigator.userAgentData.getHighEntropyValues(['model', 'platformVersion']).then(function (x) { extra = { modelo: x.model || '', so: x.platformVersion ? String(parseInt(x.platformVersion, 10)) : '' }; }, function () {}); } catch (e) { /* navegador sem essa informação */ }
  setInterval(function () { if (!DOC.hidden) envia(); }, 60000);
  return Object.assign(pura, { aparelhoAgora: aparelhoAgora, tela: tela, conta: conta, registra: registra, aviso: aviso, inicia: inicia, envia: envia, assistant: assistant });
});
