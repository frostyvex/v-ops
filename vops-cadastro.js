/* V-OPS 4.37.0 · Quem é quem em cada unidade: contratante, operadora, empresa de prepostos e logística.
   Os papéis são diferentes e ficam separados. Cada relação tem grau de certeza e vigência: trocar a atual não muda o passado.
   Compartilhado pela nuvem (campo "relacoes" das listas); só o administrador edita. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.VOPSCadastro = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var CERTEZA = { confirmado: 'Confirmado', informado: 'Informado, a confirmar', pendente: 'Não confirmado' };
  var CAMPOS = [['contratante', 'Dono do poço (contratante)'], ['operadora', 'Operadora da unidade'], ['prepostos', 'Empresa de prepostos'], ['logistica', 'Transporte terrestre (padrão)'], ['logistica2', 'Transporte terrestre (2ª opção)']];
  /* Informado pelo Caio em 31/12/2026: a Locatrans atende todas as unidades MODEC e SBM; o poço dos voos regulares é da Petrobras. */
  /* Desembarque: a 3Marc é da MODEC; na SBM o carro é da Oliveira Transportes. Plataformas próprias da Petrobras (P-68, P-71...) não têm preposto de unidade. */
  var CARRO = { MODEC: '3Marc', SBM: 'Oliveira Transportes' };
  /* Informado pelo Caio em 01/01/2027: a MODEC também usa carros da Locatrans. O padrão continua sendo a 3Marc. */
  var CARRO2 = { MODEC: 'Locatrans' }, OBS_NO = 'MMS a confirmar. Não é atendida pela Locatrans.';
  /* Unidades que apareceram na rotina pública do Offvoos (https://offvoos.com.br/rotina, nove semanas até 01/01/2027), menos as MODEC e SBM. Nome só quando o Offvoos traz. */
  var OFF = 'AKSA|ATLA|BAE1|CDAN:FPSO Cidade de Anchieta|FPAD:FPSO Alexandre de Gusmão|FPAN:FPSO Anna Nery|FPAT:FPSO Almirante Tamandaré|FPDC:FPSO Marechal Duque de Caxias|FPMQ:FPSO Maria Quitéria|FPPL:FPSO Pioneiro de Libra|FPSE:FPSO Sepetiba|MOP1|NS28:West Polaris|NS31:Petrobras 10000|NS32:Norbe VIII|NS33:Norbe IX|NS38:Etesco Takatsugu J|NS40:Deepwater Corcovado|NS41:ODN I|NS42:ODN II|NS43:Amaralina Star|NS44:Laguna Star|NS45:Brava Star|NS47:West Tellus|NS51:Siem Helix 1|NS52:Siem Helix 2|NS54:Valaris DS-4|NS55:West Jupiter|NS56:Deepwater Orion|NS58:Valaris DS-8|NS60:Deepwater Aquila|NS61:Atlantic Zonda|NS62:West Auriga|NS63:Tidal Action|P-09|P-18|P-19|P-20|P-25|P-31|P-38|P-40|P-43|P-47|P-48|P-51|P-52|P-53|P-54|P-55|P-56|P-57|P-58|P-62|P-66|P-67|P-68|P-69|P-70|P-71|P-74|P-75|P-76|P-77|P-78|P-79|P-80|P-82|PA38|PA39|PAT-03|PCM-9|PCR-01|PGP1:Plataforma de Garoupa|PMLZ1|PMNT1:Plataforma de Manati|PMXL:Plataforma de Mexilhão|PNA1|PNA2|PRA-1|PXA-01|RESA|SADI:Sapura Diamante|SAES:Sapura Esmeralda|SAJA:Sapura Jade|SAON:Sapura Ônix|SARU:Sapura Rubi|SATO:Sapura Topázio|SECR:Seven Cruzeiro|SEME|SEOC:Seven Oceans|SESU|SKAU:Skandi Açu|SKBU:Skandi Búzios|SKNT:Skandi Niterói|SKOL|SKRE|SKVI:Skandi Vitória|SRIO|SS73:Gold Star|SS75:Ocean Courage|SS81:Norbe VI|SS83:Alpha Star|SS92:Nan Hai Ba Hao|UMAC|UMAR:UM Araruama|UMCP:UM Carapebus|UMGR:UM Guarapari|UMLI|UMMA:UM Maracanã|UMPA|UMPC|UMPT:UM Praia da Tartaruga|UMTJ:UM Tijuca|UMVT:UMS Venus|UMVV:UM Vila Velha|WAVE'
    .split('|').reduce(function (o, x) { var p = x.split(':'); o[p[0]] = p[1] || ''; return o; }, {});
  /* De onde a unidade normalmente sai: aeroporto com mais voos na mesma rotina do Offvoos (o segundo entra a partir de 30%). Não é regra: VIP e comitiva podem sair de outro.
     BAC, MV27, West Saturn e North Ocean não estão no Offvoos; vêm dos voos do Aerojac. Sem informação, não aparece nada. */
  var SAI = {}; [['Jacarepaguá', 'AKSA BAC MV27 MV20 MV22 MV23 MV24 MV26 MV30 FPIB FPMR FPPA FPSA NS33 NS41 NS45 NS47 NS54 NS55 NS61 P-66 P-67 P-68 P-69 P-70 P-71 PMLZ1 PMXL SKAU UMAR SAJA SAON'],
    ['Maricá', 'AKSA ATLA MV32 FPAT NS28 NS32 NS38 NS40 NS43 NS44 NS56 NS58 NS62 P-74 P-75 P-76 P-77 P-78 P-79 P-80 P-82 SEOC UMAC UMPT UMTJ'],
    ['Macaé', 'MV29 NS52 P-09 PGP1 PNA1 PNA2 RESA SARU SATO SECR SESU SKNT SKRE SKVI SRIO SS73 SS81 SS92 SAON'],
    ['Cabo Frio', 'FPAD FPDC MV31 FPPL FPSE SADI SAES SEME SKBU SKOL UMCP UMPA WAVE SAJA SATO SECR'],
    ['São Tomé', 'MV15 MV18 MV33 FPAN NS51 NS60 NS63 P-18 P-19 P-20 P-25 P-31 P-38 P-40 P-43 P-47 P-48 P-51 P-52 P-53 P-54 P-55 P-56 P-62 PRA-1 SS75 SS83 UMLI UMMA UMPC UMVT UMVV'],
    ['Vitória', 'CDAN FPMQ MOP1 NS31 P-57 P-58 UMGR'], ['Aracaju', 'BAE1 PA38 PA39 PCM-9'], ['Fortaleza', 'NS42 PAT-03 PCR-01 PXA-01'], ['Salvador', 'PMNT1']]
    .forEach(function (x) { x[1].split(' ').forEach(function (k) { SAI[k] = SAI[k] ? SAI[k] + ' ou ' + x[0] : x[0]; }); });
  SAI['WEST SATURN'] = SAI['NORTH OCEAN'] = 'Jacarepaguá';
  /* Tempo aproximado, ida e volta, em minutos: mediana de (pouso - decolagem) dos voos de um destino só no Offvoos, de 25/12/2026 a 01/01/2027, arredondada a 5 min.
     Só unidades que não têm tempo no V-OPS (UN) e com pelo menos dois voos medidos. Navios e UMs mudam de lugar, e o tempo muda junto. */
  var TEMPO = {}; (function (t) { Object.keys(t).forEach(function (m) { t[m].split(' ').forEach(function (k) { TEMPO[k] = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }); }); })({ 30: 'BAE1 PA39', 40: 'PA38 PCM-9', 60: 'MOP1 PMNT1 PRA-1', 65: 'P-47 UMMA', 70: 'NS51 NS60 P-18 P-19 P-25 P-31 P-43 P-48 SS83 UMLI', 75: 'FPAN P-20 P-38 P-51 P-52 P-53 P-54 P-55 P-56 P-57 P-58 P-62 PXA-01 SS75 UMGR UMPC UMVV', 80: 'NS31 NS63 UMVT', 85: 'CDAN FPMQ P-09 PGP1 PNA1 SKVI SS92', 90: 'PNA2', 95: 'PCR-01 SADI', 100: 'SAES', 105: 'NS44 PMXL SKNT SKRE SS73 SS81', 110: 'FPPL P-79 P-82 UMAC', 115: 'FPAD FPDC FPSE NS32 NS38 NS52 NS61 P-74 P-77 SARU SATO UMTJ', 120: 'FPAT NS28 NS40 NS42 NS45 NS54 NS55 NS56 P-71 P-75 P-76 P-78 P-80 PAT-03 SEME SRIO UMPT', 125: 'NS33 NS43 NS62 SESU WAVE', 130: 'P-68 SKBU', 135: 'P-70 UMCP', 140: 'SAJA', 145: 'NS47 P-67', 155: 'P-66 P-69 UMAR', 160: 'SKAU', 165: 'UMPA', 170: 'PMLZ1' });
  function tempoDe(k, r) { return r && r.tempo ? { t: r.tempo, aprox: false } : TEMPO[k] ? { t: TEMPO[k], aprox: true } : null; }
  function saiDe(k, r) { return r && r.base || SAI[k] || ''; }
  var PROPRIA = /^P-\d{2}$/;   /* Caio, 01/01/2027: as P-alguma coisa são da Petrobras nos dois papéis, dona do poço e operadora. */
  /* Unidades temporárias que já foram embora. Voos antigos continuam reconhecidos. */
  var SAIRAM = ['TEMIS', 'VICTORY'];
  function fixa(ativo, dono, oper, prep, certeza, obs) { return { ativo: ativo, contratante: dono, operadora: oper, prepostos: prep, logistica: CARRO[oper] || '', logistica2: CARRO2[oper] || '', certeza: certeza, de: '', ate: '', obs: obs || '' }; }
  function propria(k) { return fixa(k, 'Petrobras', 'Petrobras', '', 'informado', 'Plataforma própria da Petrobras: não tem preposto da unidade. Algumas terceirizadas têm preposto só para os colaboradores delas.'); }
  var INICIAIS = [fixa('BAC', 'Equinor', 'MODEC', 'Locatrans', 'confirmado'), fixa('MV27', 'TotalEnergies', 'MODEC', 'Locatrans', 'confirmado')]
    .concat(['MV15', 'MV18', 'MV20', 'MV22', 'MV23', 'MV24', 'MV26', 'MV29', 'MV30', 'MV31', 'MV32', 'MV33'].map(function (u) { return fixa(u, 'Petrobras', 'MODEC', 'Locatrans', 'confirmado'); }))
    .concat(['FPIB', 'FPMR', 'FPPA', 'FPSA'].map(function (u) { return fixa(u, 'Petrobras', 'SBM', 'Locatrans', 'confirmado'); }))
    .concat([fixa('TEMIS', 'Equinor', '', 'Locatrans', 'informado', 'Flotel temporário que trabalhou junto com o Bacalhau. Já foi embora.'),
      fixa('VICTORY', '', '', '', 'informado', 'Flotel temporário. Já foi embora.'),
      fixa('WEST SATURN', 'Equinor', '', 'ASA Brasil', 'informado', 'Dono da sonda a confirmar.'),
      fixa('NORTH OCEAN', 'TotalEnergies', '', 'MMS', 'pendente', OBS_NO)])
    .concat(Object.keys(OFF).filter(function (k) { return PROPRIA.test(k); }).map(propria));
  function chave(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function dia(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s : ''; }
  function limpar(a) {
    return (Array.isArray(a) ? a : []).map(function (x) {
      if (!x || typeof x !== 'object') return null;
      var t = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); }, o = { ativo: chave(t(x.ativo, 40)), certeza: CERTEZA[x.certeza] ? x.certeza : 'pendente', de: dia(x.de), ate: dia(x.ate), obs: t(x.obs, 200) };
      if (x.voo === 'Regular' || x.voo === 'Fretado') o.voo = x.voo;
      if (t(x.base, 60)) o.base = t(x.base, 60);
      if (/^\d{1,2}:[0-5]\d$/.test(t(x.tempo, 5))) o.tempo = t(x.tempo, 5);
      CAMPOS.forEach(function (c) { if (c[0] !== 'logistica2' || x.logistica2 != null) o[c[0]] = t(x[c[0]], 60); }); /* sem o campo = registro de antes da 4.92.0 (ver completa) */
      return o.ativo.length >= 2 ? o : null;
    }).filter(Boolean).slice(0, 600);
  }
  /* Cadastro já salvo na nuvem antes da 4.92.0: ganha a segunda opção de carro e a MMS na North Ocean, sem tocar no que o administrador registrou. */
  function completa(l) {
    var tem = {}; l.forEach(function (r) { tem[r.ativo] = 1; });
    return l.concat(limpar(INICIAIS).filter(function (r) { return (PROPRIA.test(r.ativo) || r.ativo === 'VICTORY') && !tem[r.ativo]; })).map(function (r) {
      if (r.logistica2 != null) return r;
      r.logistica2 = CARRO2[chave(r.operadora)] || '';
      if (r.logistica2 && chave(r.logistica2) === chave(r.logistica)) r.logistica2 = '';
      if (r.ativo === 'NORTH OCEAN' && !r.prepostos && !r.de) { r.prepostos = 'MMS'; r.certeza = 'pendente'; r.obs = OBS_NO; }
      return r;
    });
  }
  /* Tela Unidades: dono do poço > empresa > unidades. A empresa é a MODEC ou a SBM; nas outras, quem atende. */
  function porDono(ativos, l, d, grupoDe) {
    var donos = {}, ord = ['PETROBRAS', 'EQUINOR', 'TOTALENERGIES'], FIM = 'Outros';
    ativos.forEach(function (k) {
      var r = vigente(l, k, d) || {}, g = grupoDe(k), op = chave(r.operadora), dono = r.contratante || FIM;
      var emp = op === 'MODEC' || op === 'SBM' ? op : op === 'PETROBRAS' ? r.operadora : !op && (g === 'MODEC' || g === 'SBM') ? g : r.prepostos || r.operadora || 'Empresa a confirmar';
      var kd = chave(dono).replace(/ /g, ''), D = donos[kd] = donos[kd] || { nome: dono, k: kd, n: 0, subs: {} }, ke = chave(emp);
      (D.subs[ke] = D.subs[ke] || { nome: emp, k: ke, un: [] }).un.push(k); D.n++;
    });
    var pos = function (lst, k, fim) { var i = lst.indexOf(k); return i >= 0 ? i : k === fim ? 99 : 50; };
    var ordena = function (o, lst, fim) { return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return pos(lst, a.k, fim) - pos(lst, b.k, fim) || a.nome.localeCompare(b.nome); }); };
    return ordena(donos, ord, 'OUTROS').map(function (D) { return { nome: D.nome, k: D.k, n: D.n, subs: ordena(D.subs, ['MODEC', 'SBM', 'PETROBRAS'], 'EMPRESA A CONFIRMAR') }; });
  }
  function vigente(lista, ativo, d) {
    var k = chave(ativo);
    return (lista || []).filter(function (r) { return r.ativo === k && (!r.de || r.de <= d) && (!r.ate || r.ate >= d); }).sort(function (a, b) { return String(b.de).localeCompare(String(a.de)); })[0] || null;
  }
  /* Tipo de voo: o que foi registrado; sem registro, poço da Petrobras é Regular e dos outros donos é Fretado. */
  function tipoVoo(r) { return !r ? '' : r.voo || (chave(r.contratante) === 'PETROBRAS' ? 'Regular' : r.contratante ? 'Fretado' : ''); }
  /* Aeroportos do voo. voo() diz de onde sai: escolhido ou lido, depois a programação guardada e, por último, o aeroporto do perfil (palpite). */
  var ICAO = { SBJR: 'Jacarepaguá', SBMI: 'Maricá', SBCB: 'Cabo Frio', SBME: 'Macaé', SBFS: 'São Tomé', SBVT: 'Vitória', SBAR: 'Aracaju', SBFZ: 'Fortaleza', SBSV: 'Salvador', SBMQ: 'Macapá', SBOI: 'Oiapoque' };
  function nomeAero(i) { return ICAO[i] || i || ''; }
  function aeroVoo(m, orig) {
    if (!m) return { icao: '', palpite: false }; if (/^S[A-Z]{3}$/.test(m.sai || '')) return { icao: m.sai, palpite: false };
    var P = root && root.VOPSProgramacao, b = '', pf = ''; try { b = P.baseDoVoo(P.brIso(m.date), m, orig); } catch (e) {} if (b) return { icao: b, palpite: false };
    try { pf = root.VOPSPreposto.perfil().base || ''; } catch (e) {} return { icao: pf, palpite: true };
  }
  /* Aeroporto fora do costume da unidade: devolve o costume ("São Tomé"); '' quando é o de sempre ou não há como saber. */
  function incomum(un, icao, d) {
    if (!un || !icao) return ''; var k = chave(un), c = saiDe(k, vigente(lista(), k, d || new Date().toISOString().slice(0, 10)));
    var us = Object.keys(ICAO).filter(function (i) { return chave(c).indexOf(chave(ICAO[i])) >= 0; }); return us.length && us.indexOf(icao) < 0 ? c : '';
  }
  function vespera(d) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); }
  /* Nova relação a partir de uma data: encerra a anterior na véspera e a mantém no histórico. */
  function trocar(lista, nova) {
    var n = limpar([nova])[0]; if (!n) return { ok: false, erro: 'Informe a unidade.' };
    if (!n.de) return { ok: false, erro: 'Informe a partir de quando vale.' };
    if (!CAMPOS.some(function (c) { return n[c[0]]; })) return { ok: false, erro: 'Preencha pelo menos uma empresa.' };
    var l = limpar(lista), dep = l.filter(function (r) { return r.ativo === n.ativo && r.de && r.de > n.de; })[0];
    if (dep) return { ok: false, erro: 'Já existe um registro de ' + n.ativo + ' a partir de ' + br(dep.de) + '. Use uma data depois dessa.' };
    l = l.filter(function (r) { return r.ativo !== n.ativo || r.de !== n.de; });   /* mesmo dia: é correção, troca o registro */
    l.forEach(function (r) { if (r.ativo === n.ativo && (!r.ate || r.ate >= n.de)) r.ate = vespera(n.de); });
    n.ate = ''; l.push(n); return { ok: true, lista: l };
  }
  function br(s) { return s ? s.split('-').reverse().join('/') : ''; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function lista() { try { var o = root.VOPSCloud.listas(); if (Array.isArray(o.relacoes)) return completa(limpar(o.relacoes)); } catch (e) {} return limpar(INICIAIS); }
  function admin() { try { return !!root.VOPSCloud.isAdmin(); } catch (e) { return false; } }
  function linhaSai(k, r) { var b = saiDe(k, r), tp = tempoDe(k, r); return (tp ? '<div class="sm">Tempo de voo' + (tp.aprox ? ' aproximado' : '') + ': <b>' + tp.t + '</b>' + (tp.aprox ? ' (ida e volta, medido no Offvoos)' : '') + '</div>' : '') + (b ? '<div class="sm">Normalmente sai de: <b>' + esc(b) + '</b></div>' : ''); }
  function linhas(r) { var dela = PROPRIA.test(r.ativo) && chave(r.operadora) === 'PETROBRAS', tv = tipoVoo(r); return linhaSai(r.ativo, r) + CAMPOS.filter(function (c) { return r[c[0]] || (c[0] !== 'logistica2' && !(dela && (c[0] === 'prepostos' || c[0] === 'logistica'))); }).map(function (c) { return '<div class="sm">' + c[1] + ': <b>' + (r[c[0]] ? esc(r[c[0]]) : 'a confirmar') + '</b></div>'; }).join('') + (tv ? '<div class="sm">Tipo de voo: <b>' + tv + '</b></div>' : '') + '<div class="sm">' + CERTEZA[r.certeza] + (r.de || r.ate ? ' · ' + (r.de ? 'de ' + br(r.de) : 'até') + (r.ate ? (r.de ? ' até ' : ' ') + br(r.ate) : '') : '') + '</div>' + (r.obs ? '<div class="sm">' + esc(r.obs) + '</div>' : ''); }
  /* Cartão do Dashboard. nomes = códigos e nomes do destino, para ativos que não têm unidade no V-OPS. */
  function painel(un, d, nomes) {
    var l = lista(), r = null; [un].concat(nomes || []).forEach(function (n) { if (!r && n) r = vigente(l, n, d); });
    var petro = !r && (nomes || []).some(function (n) { return /^P-?\d{2}\b/.test(chave(n)); });
    return r || petro ? '<section class="card pad"><h3>Quem atende</h3>' + (r ? linhas(r) : '<div class="sm">Plataforma da Petrobras: não tem preposto da unidade. Algumas empresas terceirizadas têm preposto só para os colaboradores delas.</div>') + '</section>' : '';
  }
  function abrir() {
    var l = lista(), hoje = root.VOPSProgramacao.iso(new Date()), adm = admin(), un = {}, ac = {}; try { un = UN; ac = AC; } catch (e) {} /* eslint-disable-line no-undef */
    var nomes = nomesOff(), at = Object.keys(un).concat(l.map(function (r) { return r.ativo; }).sort(), Object.keys(nomes).sort()).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var h = '<h2>Unidades e empresas</h2><p class="sm">Toque em uma unidade para ver quem contrata, quem opera e quem atende. À direita aparece o aeroporto de onde ela normalmente sai; voo VIP ou comitiva pode sair de outro.</p>' + (adm ? '<div class="row"><button class="p" onclick="VOPSCadastro.editar()">Cadastrar unidade</button><button onclick="VOPSCadastro.varias()">Classificar várias</button></div>' : '<p class="sm">Só a conta administrativa edita este cadastro.</p>') + '<input id="vcd-q" type="search" placeholder="Procurar unidade ou empresa" aria-label="Procurar unidade ou empresa" autocomplete="off" style="margin-top:10px" oninput="VOPSCadastro.procurar(this.value)">';
    var cartao = function (k) {
      var r = vigente(l, k, hoje), ant = l.filter(function (x) { return x.ativo === k && x !== r; }), u = un[k], nm = u ? (u[1] !== k ? u[1] : '') : nomes[k] || '';
      return '<details class="und" data-q="' + esc(junto([k, nm].concat(CAMPOS.map(function (c) { return r ? r[c[0]] : ''; }), tipoVoo(r), saiDe(k, r)).join(' '))) + '"><summary><b>' + esc(nomeTela(k, u)) + (nm ? ' · ' + esc(nm) : '') + '</b><span>' + esc([r && r.certeza === 'pendente' ? 'a confirmar' : '', saiDe(k, r) && 'sai de ' + saiDe(k, r)].filter(Boolean).join(' · ')) + '</span></summary>' + (u && u[2] ? tempoUn(k, u) : '') + (r ? linhas(r) : linhaSai(k) + '<div class="sm">Empresas ainda não cadastradas.</div>')
        + (ant.length ? '<details><summary class="sm">Histórico (' + ant.length + ')</summary>' + ant.map(linhas).join('<hr>') + '</details>' : '') + (adm ? '<div class="row" style="margin-top:8px"><button onclick="VOPSCadastro.editar(\'' + esc(k).replace(/&#39;/g, '') + '\')">Editar</button></div>' : '') + '</details>';
    }, grade = function (a) { return '<div class="unl">' + a.map(cartao).join('') + '</div>'; }, foi = at.filter(function (k) { return SAIRAM.indexOf(k) >= 0; });
    var fica = at.filter(function (k) { return SAIRAM.indexOf(k) < 0; });
    porDono(fica, l, hoje, function (k) { return un[k] ? root.VOPSProgramacao.grupo(k) : 'Outros'; }).forEach(function (D) {
      var fora = D.k === 'OUTROS', fret = !fora && D.subs.every(function (e) { return e.un.every(function (k) { return tipoVoo(vigente(l, k, hoje)) === 'Fretado'; }); });
      var kd = 'ud-' + D.k.replace(/[^A-Z0-9]/g, '');   /* tudo começa recolhido: dono do poço e, dentro, empresa */
      h += grupo(kd, fora ? 'Outros, para classificar (' + D.n + ')' : esc(D.nome) + ' (' + D.n + ')' + (fret ? ' · voo fretado' : ''), D.subs.map(function (e) { return '<div class="ugr">' + (fora && D.subs.length === 1 ? grade(e.un) : grupo(kd + '-' + e.k.replace(/[^A-Z0-9]/g, ''), esc(e.nome) + ' (' + e.un.length + ')', grade(e.un), false, 'usb')) + '</div>'; }).join(''), false); /* eslint-disable-line no-undef */
    });
    h += foi.length ? '<details class="und"><summary><b>Já foram embora</b><span>' + foi.length + '</span></summary>' + grade(foi) + '</details>' : '';
    h += '<h3 class="sec">Aeronaves</h3><details class="und"><summary><b>Todas as aeronaves</b><span>' + Object.keys(ac).length + '</span></summary><div class="acl">' + Object.keys(ac).sort().map(function (p) { return '<div class="sm"><b>' + esc(p) + '</b> · ' + esc(ac[p][0]) + ' · ' + esc(ac[p][1]) + '</div>'; }).join('') + '</div>' + (adm ? '<div class="row" style="margin-top:8px"><button onclick="nav(\'cfg\')">Editar em Configurações</button></div>' : '') + '</details>';
    root.scr('unid', h);
  }
  function junto(s) { return chave(s).replace(/[^A-Z0-9 ]/g, ''); }
  function nomeTela(k, u) { return k === 'VICTORY' ? 'Victory' : u || /\d/.test(k) || OFF[k] != null || k.indexOf(' ') < 0 ? k : k.replace(/[A-ZÀ-Ý]{3,}/g, function (w) { return w[0] + w.slice(1).toLowerCase(); }); }
  /* A lista do Offvoos mais o que aparecer de novo na programação deste aparelho. */
  function nomesOff() { var o = Object.assign({}, OFF); try { root.VOPSProgramacao.vistos().forEach(function (d) { if (!o[d.c]) o[d.c] = d.n || ''; }); } catch (e) {} return o; }
  function procurar(v) {
    var q = junto(v), T = root.document.getElementById('vcd-q').parentNode, todos = function (e, s) { return [].slice.call(e.querySelectorAll(s)); };
    todos(T, '.und[data-q]').forEach(function (e) { e.hidden = !!q && e.getAttribute('data-q').indexOf(q) < 0; });
    todos(T, '.ugr').forEach(function (e) { e.hidden = !e.querySelector('.und:not([hidden])'); });
    todos(T, '.grp').forEach(function (e) {
      if (!e.querySelector('.und[data-q]')) return;
      if (q && e.dataset.antes == null) e.dataset.antes = e.open ? '1' : '';
      if (q) e.open = true; else if (e.dataset.antes != null) { e.open = !!e.dataset.antes; delete e.dataset.antes; }
      e.hidden = !e.querySelector('.und[data-q]:not([hidden])');
    });
  }
  function empresas() { var v = {}; ['Petrobras', 'Equinor', 'TotalEnergies', 'Locatrans', 'ASA Brasil', 'MMS'].concat(lista().reduce(function (a, r) { return a.concat(CAMPOS.map(function (c) { return r[c[0]]; })); }, [])).forEach(function (n) { if (n && !v[chave(n)]) v[chave(n)] = n; }); return '<datalist id="vcd-emps">' + Object.keys(v).sort().map(function (k) { return '<option value="' + esc(v[k]) + '">'; }).join('') + '</datalist>'; }
  function janela(titulo, h) {
    fechar(); var ov = root.document.createElement('div'); ov.id = 'vops-cad-modal'; ov.className = 'vops-ov';
    ov.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="' + titulo + '"><h3 style="margin-top:0">' + titulo + '</h3>' + h + empresas() + '</div>'; root.document.body.appendChild(ov);
  }
  function opVoo(v) { return '<label class="sm" for="vcd-voo">Tipo de voo</label><select id="vcd-voo">' + [['', 'Pelo dono do poço'], ['Regular', 'Regular'], ['Fretado', 'Fretado']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === (v || '') ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'; }
  /* Marca várias unidades sem empresa e registra todas de uma vez. */
  function tempoUn(k, u) { var o = null; try { o = UN_OFF[k]; } catch (e) {} /* eslint-disable-line no-undef */
    return '<div class="sm">Tempo de voo' + (o ? ' aproximado' : '') + ': <b>' + esc(u[2]) + '</b>' + (o ? ' (ida e volta, medido no Offvoos, a confirmar). Saindo do Aerojac, perto de <b>' + esc(o[1]) + '</b>' : '') + '</div>'; }
  function temUn(k) { try { return !!UN[k]; } catch (e) { return false; } } /* eslint-disable-line no-undef */
  function varias() {
    if (!admin()) { root.toast('Somente o administrador pode editar o cadastro.'); return; }
    var hoje = root.VOPSProgramacao.iso(new Date()), l = lista(), nomes = nomesOff(), un = {}; try { un = UN; } catch (e) {} /* eslint-disable-line no-undef */
    var falta = Object.keys(nomes).concat(l.map(function (r) { return r.ativo; })).filter(function (k, i, a) { var r = vigente(l, k, hoje); return a.indexOf(k) === i && !un[k] && SAIRAM.indexOf(k) < 0 && !(r && r.contratante); }).sort();
    if (!falta.length) { root.toast('Todas as unidades já estão classificadas.'); return; }
    janela('Classificar várias', '<p class="sm">Preencha as empresas, marque as unidades e salve.</p><label class="sm" for="vcd-contratante">Dono do poço</label><input id="vcd-contratante" maxlength="60" list="vcd-emps" value="Petrobras"><label class="sm" for="vcd-prepostos">Empresa de prepostos</label><input id="vcd-prepostos" maxlength="60" list="vcd-emps" placeholder="Ex.: ASA Brasil ou MMS"><div class="ucs">'
      + falta.map(function (k) { return '<label><input type="checkbox" value="' + esc(k) + '"><span><b>' + esc(nomeTela(k)) + '</b>' + (nomes[k] ? ' · ' + esc(nomes[k]) : '') + (saiDe(k) ? '<small>' + esc(saiDe(k)) + '</small>' : '') + '</span></label>'; }).join('') + '</div><div class="row ucb"><button class="p" onclick="VOPSCadastro.salvarVarias()">Salvar</button><button onclick="VOPSCadastro.fechar()">Cancelar</button></div>');
  }
  function salvarVarias() {
    var D = root.document, val = function (i) { return D.getElementById(i).value.trim(); }, ks = [].slice.call(D.querySelectorAll('#vops-cad-modal .ucs input:checked')).map(function (e) { return e.value; }), dono = val('vcd-contratante'), prep = val('vcd-prepostos');
    if (!ks.length) { root.toast('Marque pelo menos uma unidade.'); return; }
    if (!dono || !prep) { root.toast('Preencha o dono do poço e a empresa de prepostos.'); return; }
    var l = lista(), hoje = root.VOPSProgramacao.iso(new Date()), erro = '';
    ks.forEach(function (k) { var a = vigente(l, k, hoje) || {}, r = trocar(l, Object.assign({}, a, { ativo: k, contratante: dono, prepostos: prep, certeza: 'confirmado', de: hoje })); if (r.ok) l = r.lista; else erro = r.erro; });
    if (erro) { root.toast(erro); return; }
    grava(l, ks.length === 1 ? '1 unidade classificada.' : ks.length + ' unidades classificadas.');
  }
  function grava(l, aviso) {
    var o = root.VOPSCloud.listas(); o.relacoes = l;
    return root.VOPSCloud.saveListas(o).then(function () { fechar(); abrir(); root.toast(aviso); }, function () { root.toast('Não foi possível salvar. Confira a conexão e a conta administrativa.'); });
  }
  function editar(k) {
    if (!admin()) { root.toast('Somente o administrador pode editar o cadastro.'); return; }
    var hoje = root.VOPSProgramacao.iso(new Date()), r = k ? vigente(lista(), k, hoje) : null, nova = !!k && !r;
    janela('Empresas da unidade', '<p class="sm">' + (k ? 'O registro anterior vai para o histórico e continua valendo para os voos antigos.' : 'Serve também para unidade de voo fretado, que não aparece no Offvoos.') + '</p><label class="sm">Unidade ou ativo</label><input id="vcd-ativo" maxlength="40" value="' + esc(k || '') + '"' + (k ? ' readonly' : '') + '>' + CAMPOS.map(function (c) { return '<label class="sm">' + c[1] + '</label><input id="vcd-' + c[0] + '" maxlength="60" list="vcd-emps" value="' + esc(r ? r[c[0]] : nova && c[0] === 'contratante' ? 'Petrobras' : '') + '">'; }).join('') + opVoo(r && r.voo) + '<label class="sm" for="vcd-base">Normalmente sai de (aeroporto)</label><input id="vcd-base" maxlength="60" value="' + esc(k ? saiDe(k, r) : '') + '">' + (temUn(k) ? '' : '<label class="sm" for="vcd-tempo">Tempo de voo, ida e volta</label><input id="vcd-tempo" maxlength="5" placeholder="' + (TEMPO[k] ? 'Aproximado: ' + TEMPO[k] : 'Ex.: 2:30') + '" value="' + esc(r && r.tempo || '') + '">')
      + '<label class="sm">Certeza</label><select id="vcd-certeza">' + Object.keys(CERTEZA).map(function (x) { return '<option value="' + x + '"' + (r && r.certeza === x ? ' selected' : '') + '>' + CERTEZA[x] + '</option>'; }).join('') + '</select><label class="sm">Vale a partir de</label><input id="vcd-de" type="date" value="' + hoje + '"><label class="sm">Observação</label><input id="vcd-obs" maxlength="200" value="' + esc(r ? r.obs : '') + '"><div class="row" style="margin-top:12px"><button class="p" onclick="VOPSCadastro.salvar()">Salvar</button><button onclick="VOPSCadastro.fechar()">Cancelar</button></div>');
  }
  function fechar() { var x = root.document.getElementById('vops-cad-modal'); if (x) x.remove(); }
  function salvar() {
    var n = {}; ['ativo', 'certeza', 'de', 'obs', 'voo', 'base', 'tempo'].concat(CAMPOS.map(function (c) { return c[0]; })).forEach(function (k) { var e = root.document.getElementById('vcd-' + k); n[k] = e ? e.value.trim() : ''; });
    if (n.tempo && !/^\d{1,2}:[0-5]\d$/.test(n.tempo)) { root.toast('Escreva o tempo de voo assim: 2:30'); return; }
    var r = trocar(lista(), n); if (!r.ok) { root.toast(r.erro); return; }
    grava(r.lista, 'Cadastro salvo para a equipe.');
  }
  return { CERTEZA: CERTEZA, INICIAIS: INICIAIS, limpar: limpar, vigente: vigente, trocar: trocar, completa: completa, porDono: porDono, tipoVoo: tipoVoo, saiDe: saiDe, tempoDe: tempoDe, ICAO: ICAO, nomeAero: nomeAero, aeroVoo: aeroVoo, incomum: incomum, OFF: OFF, procurar: procurar, varias: varias, salvarVarias: salvarVarias, lista: lista, painel: painel, abrir: abrir, editar: editar, salvar: salvar, fechar: fechar };
});
