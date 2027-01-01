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
  var CAMPOS = [['contratante', 'Dono do poço (contratante)'], ['operadora', 'Operadora da unidade'], ['prepostos', 'Empresa de prepostos'], ['logistica', 'Transporte terrestre']];
  /* Informado pelo Caio em 31/12/2026: a Locatrans atende todas as unidades MODEC e SBM; o poço dos voos regulares é da Petrobras. */
  /* Desembarque: a 3Marc é da MODEC; na SBM o carro é da Oliveira Transportes. Plataformas próprias da Petrobras (P-68, P-71...) não têm preposto de unidade. */
  var CARRO = { MODEC: '3Marc', SBM: 'Oliveira Transportes' };
  /* Unidades temporárias que já foram embora. Voos antigos continuam reconhecidos. */
  var SAIRAM = ['TEMIS'];
  function fixa(ativo, dono, oper, prep, certeza, obs) { return { ativo: ativo, contratante: dono, operadora: oper, prepostos: prep, logistica: CARRO[oper] || '', certeza: certeza, de: '', ate: '', obs: obs || '' }; }
  var INICIAIS = [fixa('BAC', 'Equinor', 'MODEC', 'Locatrans', 'confirmado'), fixa('MV27', 'TotalEnergies', 'MODEC', 'Locatrans', 'confirmado')]
    .concat(['MV15', 'MV18', 'MV20', 'MV22', 'MV23', 'MV24', 'MV26', 'MV29', 'MV30', 'MV31', 'MV32', 'MV33'].map(function (u) { return fixa(u, 'Petrobras', 'MODEC', 'Locatrans', 'confirmado'); }))
    .concat(['FPIB', 'FPMR', 'FPPA', 'FPSA'].map(function (u) { return fixa(u, 'Petrobras', 'SBM', 'Locatrans', 'confirmado'); }))
    .concat([fixa('TEMIS', 'Equinor', '', 'Locatrans', 'informado', 'Flotel temporário que trabalhou junto com o Bacalhau. Já foi embora.'),
      fixa('WEST SATURN', 'Equinor', '', 'ASA Brasil', 'informado', 'Dono da sonda a confirmar.'),
      fixa('NORTH OCEAN', 'TotalEnergies', '', '', 'pendente', 'Não é atendida pela Locatrans. Ainda não se sabe quem atende.')]);
  function chave(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function dia(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s : ''; }
  function limpar(a) {
    return (Array.isArray(a) ? a : []).map(function (x) {
      if (!x || typeof x !== 'object') return null;
      var t = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); }, o = { ativo: chave(t(x.ativo, 40)), certeza: CERTEZA[x.certeza] ? x.certeza : 'pendente', de: dia(x.de), ate: dia(x.ate), obs: t(x.obs, 200) };
      CAMPOS.forEach(function (c) { o[c[0]] = t(x[c[0]], 60); });
      return o.ativo.length >= 2 ? o : null;
    }).filter(Boolean).slice(0, 300);
  }
  function vigente(lista, ativo, d) {
    var k = chave(ativo);
    return (lista || []).filter(function (r) { return r.ativo === k && (!r.de || r.de <= d) && (!r.ate || r.ate >= d); }).sort(function (a, b) { return String(b.de).localeCompare(String(a.de)); })[0] || null;
  }
  function vespera(d) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); }
  /* Nova relação a partir de uma data: encerra a anterior na véspera e a mantém no histórico. */
  function trocar(lista, nova) {
    var n = limpar([nova])[0]; if (!n) return { ok: false, erro: 'Informe a unidade.' };
    if (!n.de) return { ok: false, erro: 'Informe a partir de quando vale.' };
    if (!CAMPOS.some(function (c) { return n[c[0]]; })) return { ok: false, erro: 'Preencha pelo menos uma empresa.' };
    var l = limpar(lista), dep = l.filter(function (r) { return r.ativo === n.ativo && r.de && r.de >= n.de; })[0];
    if (dep) return { ok: false, erro: 'Já existe um registro de ' + n.ativo + ' a partir de ' + br(dep.de) + '. Use uma data depois dessa.' };
    l.forEach(function (r) { if (r.ativo === n.ativo && (!r.ate || r.ate >= n.de)) r.ate = vespera(n.de); });
    n.ate = ''; l.push(n); return { ok: true, lista: l };
  }
  function br(s) { return s ? s.split('-').reverse().join('/') : ''; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function lista() { try { var o = root.VOPSCloud.listas(); if (Array.isArray(o.relacoes)) return limpar(o.relacoes); } catch (e) {} return limpar(INICIAIS); }
  function admin() { try { return !!root.VOPSCloud.isAdmin(); } catch (e) { return false; } }
  function linhas(r) { return CAMPOS.map(function (c) { return '<div class="sm">' + c[1] + ': <b>' + (r[c[0]] ? esc(r[c[0]]) : 'a confirmar') + '</b></div>'; }).join('') + '<div class="sm">' + CERTEZA[r.certeza] + (r.de || r.ate ? ' · ' + (r.de ? 'de ' + br(r.de) : 'até') + (r.ate ? (r.de ? ' até ' : ' ') + br(r.ate) : '') : '') + '</div>' + (r.obs ? '<div class="sm">' + esc(r.obs) + '</div>' : ''); }
  /* Cartão do Dashboard. nomes = códigos e nomes do destino, para ativos que não têm unidade no V-OPS. */
  function painel(un, d, nomes) {
    var l = lista(), r = null; [un].concat(nomes || []).forEach(function (n) { if (!r && n) r = vigente(l, n, d); });
    var petro = !r && (nomes || []).some(function (n) { return /^P-?\d{2}\b/.test(chave(n)); });
    return r || petro ? '<section class="card pad"><h3>Quem atende</h3>' + (r ? linhas(r) : '<div class="sm">Plataforma da Petrobras: não tem preposto da unidade. Algumas empresas terceirizadas têm preposto só para os colaboradores delas.</div>') + '</section>' : '';
  }
  function abrir() {
    var l = lista(), hoje = root.VOPSProgramacao.iso(new Date()), adm = admin(), un = {}, ac = {}; try { un = UN; ac = AC; } catch (e) {} /* eslint-disable-line no-undef */
    var at = Object.keys(un).concat(l.map(function (r) { return r.ativo; })).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var h = '<h2>Unidades e empresas</h2><p class="sm">Toque em uma unidade para ver quem contrata, quem opera e quem atende. À direita aparece o dono do poço.</p>' + (adm ? '<div class="row"><button class="p" onclick="VOPSCadastro.editar()">Registrar empresa em uma unidade</button></div>' : '<p class="sm">Só a conta administrativa edita este cadastro.</p>');
    var cartao = function (k) {
      var r = vigente(l, k, hoje), ant = l.filter(function (x) { return x.ativo === k && x !== r; }), u = un[k];
      return '<details class="und"><summary><b>' + esc(k) + (u && u[1] && u[1] !== k ? ' · ' + esc(u[1]) : '') + '</b><span>' + (r ? esc(r.contratante || '') : 'a cadastrar') + '</span></summary>' + (u && u[2] ? '<div class="sm">Tempo de voo: <b>' + esc(u[2]) + '</b></div>' : '') + (r ? linhas(r) : '<div class="sm">Empresas ainda não cadastradas.</div>')
        + (ant.length ? '<details><summary class="sm">Histórico (' + ant.length + ')</summary>' + ant.map(linhas).join('<hr>') + '</details>' : '') + (adm ? '<div class="row" style="margin-top:8px"><button onclick="VOPSCadastro.editar(\'' + esc(k).replace(/&#39;/g, '') + '\')">Editar</button></div>' : '') + '</details>';
    }, grade = function (a) { return '<div class="unl">' + a.map(cartao).join('') + '</div>'; }, foi = at.filter(function (k) { return SAIRAM.indexOf(k) >= 0; });
    var fica = at.filter(function (k) { return SAIRAM.indexOf(k) < 0; });
    ['MODEC', 'SBM', 'Outros'].forEach(function (g) { var a = fica.filter(function (k) { return (un[k] ? root.VOPSProgramacao.grupo(k) : 'Outros') === g; }); if (a.length) h += '<h3 class="sec">' + g + ' (' + a.length + ')</h3>' + grade(a); });
    h += foi.length ? '<details class="und"><summary><b>Já foram embora</b><span>' + foi.length + '</span></summary>' + grade(foi) + '</details>' : '';
    h += '<h3 class="sec">Aeronaves</h3><details class="und"><summary><b>Todas as aeronaves</b><span>' + Object.keys(ac).length + '</span></summary><div class="acl">' + Object.keys(ac).sort().map(function (p) { return '<div class="sm"><b>' + esc(p) + '</b> · ' + esc(ac[p][0]) + ' · ' + esc(ac[p][1]) + '</div>'; }).join('') + '</div>' + (adm ? '<div class="row" style="margin-top:8px"><button onclick="nav(\'cfg\')">Editar em Configurações</button></div>' : '') + '</details>';
    root.scr('unid', h);
  }
  function editar(k) {
    if (!admin()) { root.toast('Somente o administrador pode editar o cadastro.'); return; }
    var hoje = root.VOPSProgramacao.iso(new Date()), r = k ? vigente(lista(), k, hoje) : null; fechar();
    var ov = root.document.createElement('div'); ov.id = 'vops-cad-modal'; ov.className = 'vops-ov';
    ov.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="Empresas da unidade"><h3 style="margin-top:0">Empresas da unidade</h3><p class="sm">O registro anterior vai para o histórico e continua valendo para os voos antigos.</p><label class="sm">Unidade ou ativo</label><input id="vcd-ativo" maxlength="40" value="' + esc(k || '') + '"' + (k ? ' readonly' : '') + '>' + CAMPOS.map(function (c) { return '<label class="sm">' + c[1] + '</label><input id="vcd-' + c[0] + '" maxlength="60" value="' + esc(r ? r[c[0]] : '') + '">'; }).join('')
      + '<label class="sm">Certeza</label><select id="vcd-certeza">' + Object.keys(CERTEZA).map(function (x) { return '<option value="' + x + '"' + (r && r.certeza === x ? ' selected' : '') + '>' + CERTEZA[x] + '</option>'; }).join('') + '</select><label class="sm">Vale a partir de</label><input id="vcd-de" type="date" value="' + hoje + '"><label class="sm">Observação</label><input id="vcd-obs" maxlength="200" value="' + esc(r ? r.obs : '') + '"><div class="row" style="margin-top:12px"><button class="p" onclick="VOPSCadastro.salvar()">Salvar</button><button onclick="VOPSCadastro.fechar()">Cancelar</button></div></div>';
    root.document.body.appendChild(ov);
  }
  function fechar() { var x = root.document.getElementById('vops-cad-modal'); if (x) x.remove(); }
  function salvar() {
    var n = {}; ['ativo', 'certeza', 'de', 'obs'].concat(CAMPOS.map(function (c) { return c[0]; })).forEach(function (k) { n[k] = root.document.getElementById('vcd-' + k).value; });
    var r = trocar(lista(), n); if (!r.ok) { root.toast(r.erro); return; }
    var o = root.VOPSCloud.listas(); o.relacoes = r.lista;
    root.VOPSCloud.saveListas(o).then(function () { fechar(); abrir(); root.toast('Cadastro salvo para a equipe.'); }, function () { root.toast('Não foi possível salvar. Confira a conexão e a conta administrativa.'); });
  }
  return { CERTEZA: CERTEZA, INICIAIS: INICIAIS, limpar: limpar, vigente: vigente, trocar: trocar, lista: lista, painel: painel, abrir: abrir, editar: editar, salvar: salvar, fechar: fechar };
});
