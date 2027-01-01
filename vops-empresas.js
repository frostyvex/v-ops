/* V-OPS 4.45.0 · Primeiro acesso: empresa, equipe(s) dentro dela e senha da planilha da empresa.
   A lista vem do Firestore (/empresas) e é editada pelo administrador; aqui só existe a empresa de partida.
   A senha nunca vai para o código. Fica no aparelho (loc6_key) e na área da própria pessoa na nuvem; quem confere é a planilha da empresa. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSEmpresas = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var DOC = root && root.document;
  var K_LISTA = 'vops_empresas_v1', K_VINC = 'vops_vinculo_v1', K_CHAVE = 'loc6_key', K_CHAVE_EMP = 'vops_chave_emp', K_SEM = 'vops_sem_senha';
  var BASE = 'locatrans', FORA = '-', URL_OK = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,200}\/exec$/;
  /* Empresa de partida. A planilha dela é a que já existia (SYNC_URL, no index.html). */
  var PADRAO = { id: BASE, nome: 'Locatrans', planilha: '', equipes: [{ id: 'modec', nome: 'MODEC', vdrops: true }, { id: 'sbm', nome: 'SBM', vdrops: false }] };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function txt(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }
  function slug(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, ''); }
  function idOk(s) { return typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(s); }

  function limpaEmpresa(id, d) {
    var nome = txt(d && d.nome, 60), vistos = {};
    if (!idOk(id) || !slug(nome)) return null;
    return { id: id, nome: nome, planilha: URL_OK.test(d.planilha || '') ? d.planilha : '', equipes: (Array.isArray(d.equipes) ? d.equipes : []).map(function (q) {
      var n = txt(q && q.nome, 40), i = q && idOk(q.id) ? q.id : slug(n);
      if (!i || !n || vistos[i]) return null;
      vistos[i] = 1; return { id: i, nome: n, vdrops: q.vdrops === true };
    }).filter(Boolean).slice(0, 20) };
  }
  /* A empresa de partida sempre existe, mesmo sem internet ou sem as regras novas publicadas. */
  function juntaLista(docs) {
    var L = Object.keys(docs || {}).map(function (id) { return limpaEmpresa(id, docs[id]); }).filter(Boolean);
    if (!L.some(function (e) { return e.id === BASE; })) L.push(limpaEmpresa(BASE, PADRAO));
    return L.sort(function (a, b) { return a.nome.localeCompare(b.nome); });
  }
  function limpaVinculo(v) {
    if (!v || typeof v !== 'object' || !(idOk(v.emp) || v.emp === FORA)) return null;
    return { emp: v.emp, nome: txt(v.nome, 60), equipes: (Array.isArray(v.equipes) ? v.equipes : []).filter(idOk).slice(0, 20), em: Number(v.em) || 0 };
  }
  /* O que ainda falta para entrar. confirmada = a lista veio da nuvem; sem isso, uma empresa desconhecida não derruba quem já escolheu. */
  function falta(o) {
    var v = o.vinc, e = v && o.lista.filter(function (x) { return x.id === v.emp; })[0], r = [];
    if (!o.nome) r.push('nome');
    if (!v) { r.push('empresa'); return r; }
    if (v.emp === FORA) return r;
    if (!e) { if (o.confirmada) r.push('empresa'); return r; }
    if (e.equipes.length && !e.equipes.some(function (q) { return v.equipes.indexOf(q.id) >= 0; })) r.push('equipe');
    if (o.url && !(o.chave && o.chaveEmp === v.emp) && o.semSenha !== v.emp) r.push('senha');
    return r;
  }
  /* Quem ainda não escolheu continua vendo tudo, como antes. */
  function usaVDrops(v, lista) {
    if (!v) return true;
    var e = lista.filter(function (x) { return x.id === v.emp; })[0];
    if (!e) return v.emp !== FORA;
    return e.equipes.some(function (q) { return q.vdrops && v.equipes.indexOf(q.id) >= 0; });
  }
  var puro = { slug: slug, limpaEmpresa: limpaEmpresa, juntaLista: juntaLista, limpaVinculo: limpaVinculo, falta: falta, usaVDropsCom: usaVDrops, urlOk: function (u) { return URL_OK.test(u || ''); }, BASE: BASE, FORA: FORA };
  if (!root || !DOC) return puro;

  /* ───────── dados deste aparelho ───────── */
  function ler(k) { try { return root.localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function por(k, v) { try { if (v == null || v === '') root.localStorage.removeItem(k); else root.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function json(k) { try { return JSON.parse(ler(k) || 'null'); } catch (e) { return null; } }
  var confirmada = false, semRegra = false, respondeu = false, seq = 0, editando = false, travou = false, rascunho = null;
  function N() { return root.VOPSCloud; }
  function P() { return root.VOPSPreposto; }
  function lista() { return juntaLista(json(K_LISTA)); }
  function vinculo() { return limpaVinculo(json(K_VINC)); }
  function acha(id) { return lista().filter(function (e) { return e.id === id; })[0] || null; }
  function admin() { return !!(N() && N().isAdmin && N().isAdmin()); }
  function urlDe(id) { var e = acha(id); return (e && e.planilha) || (id === BASE && typeof SYNC_URL !== 'undefined' ? SYNC_URL : ''); }
  /* Sem escolha feita, vale a planilha de sempre: quem já usa o V-OPS não para de sincronizar. */
  function planilha() { var v = vinculo(); return urlDe(v ? v.emp : BASE); }
  function chaveEmp() { return ler(K_CHAVE_EMP) || BASE; }
  function chaveVale() { var v = vinculo(); return !!ler(K_CHAVE) && chaveEmp() === (v ? v.emp : BASE); }
  function marcaChave() { var v = vinculo(); por(K_CHAVE_EMP, v && v.emp !== FORA ? v.emp : BASE); por(K_SEM, ''); }
  function pendencias() { var v = vinculo(); return falta({ nome: P() ? P().get() : 'x', vinc: v, lista: lista(), confirmada: confirmada, url: v ? urlDe(v.emp) : '', chave: ler(K_CHAVE), chaveEmp: chaveEmp(), semSenha: ler(K_SEM) }); }
  function nomes(v) { var e = v && acha(v.emp); return e ? e.equipes.filter(function (q) { return v.equipes.indexOf(q.id) >= 0; }).map(function (q) { return q.nome; }) : []; }
  function aplica() {
    if (usaVDrops(vinculo(), lista())) delete DOC.documentElement.dataset.semVdrops; else DOC.documentElement.dataset.semVdrops = '1';
    var c = DOC.getElementById('vops-emp-perfil'); if (c) c.innerHTML = resumo();
  }

  /* Troca de empresa: envia o que faltava para a planilha antiga e só então solta a senha, para um cadastro nunca cair na planilha de outra empresa. */
  function gravaLocal(v) {
    var antes = Promise.resolve();
    if (ler(K_CHAVE) && chaveEmp() !== v.emp) {
      if (chaveVale() && (json('loc6_q') || []).length && typeof root.syncNow === 'function') antes = Promise.race([Promise.resolve(root.syncNow()).catch(function () {}), new Promise(function (ok) { setTimeout(ok, 6000); })]);
    }
    return antes.then(function () {
      if (ler(K_CHAVE) && chaveEmp() !== v.emp) { por(K_CHAVE, ''); por(K_CHAVE_EMP, ''); por('loc6_since', ''); por('loc6_q', ''); }
      if (!por(K_VINC, JSON.stringify(v))) return false;
      var p = P(); if (p && p.get() && v.nome && p.perfil().empresa !== v.nome) p.set(p.get(), Object.assign(p.perfil(), { empresa: v.nome }));
      aplica(); if (typeof root.syncUI === 'function') root.syncUI();
      return true;
    });
  }
  function sobe(v) { var n = N(); if (n && n.vinculo) n.vinculo.gravar(v).catch(function () { /* regra ainda não publicada ou sem internet: fica no aparelho e tenta na próxima entrada */ }); }

  /* ───────── nuvem ───────── */
  function entrou() {
    var n = N(), eu = ++seq, l = false, m = false;
    confirmada = false; semRegra = false; respondeu = false;
    function fim() { if (eu !== seq || respondeu) return; respondeu = true; avaliar(); }
    function parte() { if (l && m) fim(); }
    if (!n || !n.empresas) { fim(); return; }
    n.empresas.observar(function (docs, servidor) {
      if (eu !== seq) return;
      if (servidor) confirmada = true;
      semRegra = false; por(K_LISTA, JSON.stringify(docs)); aplica(); l = true;
      if (respondeu) avaliar(); else parte();
      redesenha();
    }, function () { if (eu !== seq) return; semRegra = true; l = true; parte(); redesenha(); });
    var nome = P() && P().syncCloud ? P().syncCloud() : Promise.resolve(), senhas = function () { return n.trazSenhas ? n.trazSenhas() : Promise.resolve(); };
    n.vinculo.observar(function (d) {
      if (eu !== seq) return;
      var r = limpaVinculo(d), v = vinculo(), pr = Promise.resolve();
      /* Espera o perfil da conta: gravar antes faria o nome antigo deste aparelho passar por cima do novo. */
      if (r && (!v || r.em > v.em)) pr = nome.then(function () { if (eu === seq) return gravaLocal(r); }); else if (v && v.em > 0 && (!r || v.em > r.em)) sobe(v);
      Promise.all([pr.then(senhas), nome]).then(function () { if (eu !== seq) return; m = true; if (respondeu) avaliar(); else parte(); });
    }, function () { if (eu !== seq) return; nome.then(senhas).then(function () { m = true; parte(); }); });
    setTimeout(fim, 6000);   /* rede lenta: segue com o que está no aparelho */
  }
  function saiu() { seq++; respondeu = false; editando = false; fecha(); }
  /* A tela só aparece depois da conta Google: antes disso não dá para saber o que a pessoa já escolheu em outro aparelho. */
  function avaliar() {
    if (DOC.documentElement.dataset.vopsGate || DOC.documentElement.dataset.vopsBloq || editando || ocupado) return;
    if (N() && N().state && N().state().uid && !respondeu) return;
    if (pendencias().length) abre(); else if (aberta() && !DOC.getElementById('vops-emp-passo2').innerHTML) fecha();
  }

  /* ───────── tela ───────── */
  function g(id) { return DOC.getElementById(id); }
  function aberta() { var e = g('vops-preposto-gate'); return !!e && !e.hidden; }
  function aviso(t) { var e = g('vops-preposto-gate-feedback'); if (e) e.textContent = t || ''; }
  function fecha() {
    var e = g('vops-preposto-gate'); if (!e || e.hidden) return;
    e.hidden = true; rascunho = null; g('vops-emp-passo2').innerHTML = ''; g('vops-preposto-gate-form').hidden = false; g('vops-preposto-gate-description').hidden = false;
    if (!travou) DOC.body.classList.remove('lock');
  }
  function abre() {
    if (aberta()) return;
    var v = vinculo(), n = g('vops-preposto-gate-name'), u = N() && N().state && N().state().user;
    rascunho = v ? { emp: v.emp, equipes: v.equipes.slice(), outra: v.emp === FORA ? v.nome : '' } : { emp: ler(K_CHAVE) ? chaveEmp() : '', equipes: [], outra: '' };
    n.value = (P() && P().get()) || (u && P() && P().isValid(u.displayName) ? P().normalize(u.displayName) : '');
    g('vops-preposto-gate-title').textContent = editando ? 'Empresa e equipe' : v || (P() && P().get()) ? 'Falta pouco para entrar' : 'Primeiro acesso';
    g('vops-emp-passo2').innerHTML = ''; g('vops-preposto-gate-form').hidden = false; g('vops-preposto-gate-description').hidden = false; aviso(''); campos();
    g('vops-preposto-gate').hidden = false; travou = DOC.body.classList.contains('lock'); DOC.body.classList.add('lock');
    setTimeout(function () { var a = !n.value ? n : g('vops-emp-senha') || g('vops-emp-sel'); if (a) a.focus(); }, 50);
  }
  function campos() {
    var R = rascunho, L = lista(), e = acha(R.emp), url = e && urlDe(e.id), h;
    h = '<label class="sm" for="vops-emp-sel">Empresa em que você trabalha</label><select id="vops-emp-sel" onchange="VOPSEmpresas.escolhe(this.value)"><option value="">Escolher</option>' +
      L.map(function (x) { return '<option value="' + x.id + '"' + (x.id === R.emp ? ' selected' : '') + '>' + esc(x.nome) + '</option>'; }).join('') + '<option value="' + FORA + '"' + (R.emp === FORA ? ' selected' : '') + '>Minha empresa não está na lista</option></select>';
    if (R.emp === FORA) h += '<label class="sm" for="vops-emp-outra">Nome da empresa</label><input id="vops-emp-outra" maxlength="60" autocomplete="organization" value="' + esc(R.outra) + '" oninput="VOPSEmpresas.outra(this.value)"><p class="sm">Você já pode usar o V-OPS. A planilha da equipe só funciona depois que o administrador cadastrar a empresa.</p>';
    if (e && e.equipes.length) h += '<fieldset class="emp-eq"><legend class="sm">Quais equipes você atende? Pode marcar mais de uma.</legend>' + e.equipes.map(function (q) { return '<label><input type="checkbox" value="' + q.id + '"' + (R.equipes.indexOf(q.id) >= 0 ? ' checked' : '') + ' onchange="VOPSEmpresas.marca(this.value,this.checked)"><span>' + esc(q.nome) + '</span></label>'; }).join('') + '</fieldset>';
    if (url) {
      if (ler(K_CHAVE) && chaveEmp() === e.id) h += '<p class="sm">A senha da planilha da ' + esc(e.nome) + ' já está salva.</p>';
      else h += '<label class="sm" for="vops-emp-senha">Senha da planilha da ' + esc(e.nome) + '</label><input id="vops-emp-senha" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="sm">Peça a senha ao responsável da sua empresa. Só precisa uma vez: ela fica guardada na sua conta.</p>' + (admin() ? '<button type="button" onclick="VOPSEmpresas.semSenha()">Entrar sem a senha (só administrador)</button>' : '');
    }
    if (editando) h += '<button type="button" onclick="VOPSEmpresas.cancela()">Voltar sem mudar</button>';
    g('vops-emp-campos').innerHTML = h;
  }
  function redesenha() { if (aberta() && !g('vops-emp-senha')?.value && !g('vops-emp-passo2').innerHTML && DOC.activeElement !== g('vops-emp-sel')) campos(); }
  /* Pergunta à planilha se a senha está certa, sem baixar nem enviar passageiros. */
  function confere(url, senha) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 15000);
    return root.fetch(url, { method: 'POST', signal: c.signal, body: JSON.stringify({ key: senha, op: 'sync', since: Date.now() + 864e5, push: [] }) }).then(function (r) { return r.json(); }).then(function (j) { return j.ok ? 'ok' : j.err === 'chave' ? 'errada' : 'rede'; }, function () { return 'rede'; }).then(function (r) { clearTimeout(t); return r; });
  }
  var ocupado = false;
  function enviar(sem) {
    if (ocupado) return Promise.resolve(false);
    var R = rascunho, p = P(), nome = g('vops-preposto-gate-name'), e = acha(R.emp), s = g('vops-emp-senha'), senha = s ? s.value.trim() : '', b = DOC.querySelector('#vops-preposto-gate-form button[type=submit]');
    function erro(t, el) { aviso(t); if (el) el.focus(); return Promise.resolve(false); }
    if (!p.isValid(nome.value)) return erro('Escreva seu nome e sobrenome, só com letras.', nome);
    if (!R.emp) return erro('Escolha a empresa em que você trabalha.', g('vops-emp-sel'));
    if (R.emp === FORA && !slug(R.outra)) return erro('Escreva o nome da empresa.', g('vops-emp-outra'));
    if (R.emp !== FORA && !e) return erro('Esta empresa saiu da lista. Escolha de novo.', g('vops-emp-sel'));
    var eq = e ? e.equipes.filter(function (q) { return R.equipes.indexOf(q.id) >= 0; }).map(function (q) { return q.id; }) : [];
    if (e && e.equipes.length && !eq.length) return erro('Marque pelo menos uma equipe.', DOC.querySelector('.emp-eq input'));
    if (s && !sem && !senha) return erro('Digite a senha da planilha.', s);
    if (s && !sem && /^\s*https?:/i.test(senha)) return erro('Isso é um link, não a senha da planilha.', s);
    ocupado = true; b.disabled = true; aviso(s && !sem ? 'Conferindo a senha…' : '');
    return (s && !sem ? confere(urlDe(e.id), senha) : Promise.resolve('')).then(function (r) {
      if (r === 'errada') return erro('Senha incorreta. Confira com o responsável da ' + e.nome + '.', s);
      if (r === 'rede') return erro('Não consegui conferir a senha agora. Veja a internet e tente de novo.', s);
      var a = vinculo(), v = { emp: R.emp, nome: e ? e.nome : txt(R.outra, 60), equipes: eq, em: Math.max(Date.now(), a ? a.em + 1 : 0) };
      return gravaLocal(v).then(function (salvou) {
        if (!salvou) return erro('Não consegui salvar neste aparelho. Confira o armazenamento do navegador.');
        var n = p.set(nome.value, Object.assign(p.perfil(), { empresa: v.nome })); if (!n.ok) return erro(n.error, nome);
        if (r === 'ok') { por(K_CHAVE, senha); por('loc6_since', ''); marcaChave(); } else if (sem) por(K_SEM, v.emp);
        sobe(v); aplica(); aviso(''); if (r === 'ok' && root.syncNow) root.syncNow();
        editando = false;
        if (usaVDrops(v, lista()) && !assistente()) passo2(r === 'ok'); else pronto(r === 'ok');
        return true;
      });
    }).then(function (x) { ocupado = false; b.disabled = false; return x; }, function () { ocupado = false; b.disabled = false; return erro('Não consegui salvar. Tente de novo.'); });
  }
  function assistente() { try { return !!JSON.parse(g('vops-assistant-bridge-v1').getAttribute('data-vops-userscript-ready')).version; } catch (e) { return false; } }
  /* Só para quem preenche o formulário do Teams pelo V-Drops. */
  function passo2(senhaOk) {
    var cel = /Android|iPhone|iPad|iPod/i.test(root.navigator.userAgent), h = g('vops-emp-passo2');
    g('vops-preposto-gate-title').textContent = 'Preparar o V-Drops'; g('vops-preposto-gate-form').hidden = true; g('vops-preposto-gate-description').hidden = true;
    h.innerHTML = (senhaOk ? '<p role="status" style="margin:0 0 12px;padding:10px 14px;border-radius:12px;background:#dcfce7;color:#14532d"><b>Senha correta ✓</b> Ficou salva na sua conta.</p>' : '') + '<p class="sm">Sua equipe usa o V-Drops, que preenche o formulário do Teams para você.</p>' + (cel ? '<p>Isso é feito no computador. Quando abrir o V-OPS lá, os botões de instalar ficam em <b>Configurações</b>.</p>' : '<div id="vops-emp-ast"></div>') +
      '<button type="button" class="p" onclick="VOPSEmpresas.pronto()">' + (cel ? 'Entendi' : 'Entrar no V-OPS') + '</button>' + (cel ? '' : '<p class="sm">Pode instalar depois: os botões ficam em Configurações.</p>');
    var a = g('vops-emp-ast'); if (!a) return;
    if (root.VDrops && root.VDrops.assistantCard) root.VDrops.assistantCard(a, true);
    else a.innerHTML = '<ol class="emp-passos"><li><a href="https://www.tampermonkey.net/" target="_blank" rel="noopener noreferrer">Instale o Tampermonkey</a> no seu navegador.</li><li><a href="https://frostyvex.github.io/v-ops/assistant/vops-assistant.user.js" target="_blank" rel="noopener noreferrer">Instale o script do V-Drops</a> e confirme no Tampermonkey.</li></ol>';
  }
  function pronto(senhaOk) { fecha(); if (root.toast) root.toast(senhaOk === true ? 'Senha correta ✓ Bom trabalho!' : 'Tudo certo. Bom trabalho!'); }

  /* ───────── Configurações ───────── */
  function resumo() {
    var v = vinculo(), n = nomes(v);
    return '<div class="sm">Empresa e equipe</div><div><b>' + esc(v ? v.nome || (acha(v.emp) || {}).nome || '' : 'Não informada') + '</b>' + (n.length ? ' · ' + esc(n.join(', ')) : '') + '</div><button type="button" style="margin-top:6px" onclick="VOPSEmpresas.editar()">Mudar empresa ou equipe</button>';
  }
  function perfilHTML() { return '<div id="vops-emp-perfil" style="margin:10px 0">' + resumo() + '</div>'; }
  function editar() { if (aberta()) return; editando = true; abre(); }
  function cancela() { editando = false; fecha(); avaliar(); }

  /* ───────── administrador: aba "Empresas" da tela Contas ───────── */
  var ed = null;
  function telaAdmin() {
    if (semRegra) return '<div class="cd w">Falta publicar as regras da 4.45.0 no console do Firebase. Até lá, só a Locatrans aparece na lista e nada pode ser mudado aqui.</div>';
    return '<div class="cd"><b>Empresas do primeiro acesso</b><p class="sm" style="margin-top:6px">É desta lista que a pessoa escolhe ao entrar. Quem entra com uma conta Google vê os nomes. A senha não fica aqui: ela é a CHAVE do script da planilha de cada empresa.</p><button class="p" onclick="VOPSEmpresas.edita(\'\')">Adicionar empresa</button></div>' +
      lista().map(function (e) {
        var p = urlDe(e.id);
        return '<div class="cd ct"><div><h3><span>' + esc(e.nome) + '</span></h3><div class="sm">' + (p ? 'Pede a senha da planilha' : 'Sem planilha: não pede senha') + '</div><div class="ct-tags">' + (e.equipes.map(function (q) { return '<span class="ct-t">' + esc(q.nome + (q.vdrops ? ' · V-Drops' : '')) + '</span>'; }).join('') || '<span class="ct-t">Sem equipes</span>') + '</div></div><div class="ct-b"><button onclick="VOPSEmpresas.edita(\'' + e.id + '\')">Editar</button></div></div>';
      }).join('');
  }
  function edita(id) {
    var e = id ? acha(id) : { id: '', nome: '', planilha: '', equipes: [] }; if (!e || !admin()) return;
    ed = JSON.parse(JSON.stringify(e)); if (!ed.equipes.length) ed.equipes.push({ id: '', nome: '', vdrops: false });
    root.VOPSContas.modal(id ? 'Editar ' + e.nome : 'Nova empresa', '<label class="sm" for="ee-nome">Nome da empresa</label><input id="ee-nome" maxlength="60" value="' + esc(e.nome) + '"><label class="sm" for="ee-url" style="display:block;margin-top:10px">Link do script da planilha</label><input id="ee-url" inputmode="url" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec" value="' + esc(e.planilha) + '"><p class="sm">' + (id === BASE ? 'Vazio, usa a planilha que já funciona hoje.' : 'Vazio, a pessoa entra sem senha e sem planilha.') + '</p><b>Equipes</b><div id="ee-eq"></div><button onclick="VOPSEmpresas.maisEquipe()">Adicionar equipe</button><p id="ee-st" class="sm" role="status"></p><button class="p" style="width:100%" onclick="VOPSEmpresas.salva()">Salvar</button>' + (id && id !== BASE ? '<button class="ct-perigo" style="width:100%;margin-top:8px" onclick="VOPSEmpresas.apaga()">Tirar da lista</button>' : ''));
    linhas();
  }
  function linhas() { g('ee-eq').innerHTML = ed.equipes.map(function (q, i) { return '<div class="emp-lin"><input aria-label="Nome da equipe" maxlength="40" placeholder="Ex.: MODEC" value="' + esc(q.nome) + '"><label><input type="checkbox"' + (q.vdrops ? ' checked' : '') + '><span>Usa V-Drops</span></label><button aria-label="Tirar equipe" onclick="VOPSEmpresas.menosEquipe(' + i + ')">Tirar</button></div>'; }).join(''); }
  function leLinhas() { [].forEach.call(DOC.querySelectorAll('#ee-eq .emp-lin'), function (l, i) { var x = l.querySelectorAll('input'); ed.equipes[i].nome = txt(x[0].value, 40); ed.equipes[i].vdrops = x[1].checked; }); }
  function salva() {
    leLinhas();
    var st = g('ee-st'), nome = txt(g('ee-nome').value, 60), url = g('ee-url').value.trim(), usados = {}, novo = !ed.id, id = ed.id || slug(nome);
    if (!slug(nome)) { st.textContent = 'Escreva o nome da empresa.'; return; }
    if (url && !URL_OK.test(url)) { st.textContent = 'O link precisa começar com https://script.google.com/macros/s/ e terminar em /exec.'; return; }
    if (lista().some(function (e) { return e.id !== ed.id && (e.id === id || slug(e.nome) === slug(nome)); })) { st.textContent = 'Já existe uma empresa com esse nome.'; return; }
    var eq = ed.equipes.filter(function (q) { return q.nome; }); eq.forEach(function (q) { if (q.id) usados[q.id] = 1; });
    for (var i = 0; i < eq.length; i++) { if (eq[i].id) continue; var s = slug(eq[i].nome); if (!s || usados[s]) { st.textContent = 'Confira a equipe "' + eq[i].nome + '": nome repetido ou sem letras.'; return; } eq[i].id = s; usados[s] = 1; }
    return root.VOPSContas.faz(N().empresas.salvar(id, { nome: nome, planilha: url, equipes: eq.slice(0, 20) }), novo ? 'Empresa adicionada.' : 'Empresa salva.');
  }
  function apaga() { if (root.confirm('Tirar ' + ed.nome + ' da lista? Quem escolheu esta empresa vai ter que escolher de novo ao abrir o V-OPS.')) return root.VOPSContas.faz(N().empresas.apagar(ed.id), 'Empresa retirada.'); }

  function init() { aplica(); setTimeout(avaliar, 0); }
  if (DOC.readyState === 'loading') DOC.addEventListener('DOMContentLoaded', init); else init();

  return Object.assign(puro, {
    lista: lista, acha: acha, vinculo: vinculo, nomes: nomes, planilha: planilha, chaveVale: chaveVale, marcaChave: marcaChave, usaVDrops: function () { return usaVDrops(vinculo(), lista()); },
    entrou: entrou, saiu: saiu, avaliar: avaliar, enviar: enviar, pronto: pronto, editar: editar, cancela: cancela, perfilHTML: perfilHTML,
    escolhe: function (id) { rascunho.emp = id; rascunho.equipes = []; aviso(''); campos(); var s = g('vops-emp-sel'); if (s) s.focus(); },
    marca: function (id, sim) { rascunho.equipes = rascunho.equipes.filter(function (x) { return x !== id; }); if (sim) rascunho.equipes.push(id); aviso(''); },
    outra: function (v) { rascunho.outra = v; }, semSenha: function () { if (admin()) enviar(true); },
    telaAdmin: telaAdmin, edita: edita, salva: salva, apaga: apaga, maisEquipe: function () { leLinhas(); if (ed.equipes.length < 20) ed.equipes.push({ id: '', nome: '', vdrops: false }); linhas(); }, menosEquipe: function (i) { leLinhas(); ed.equipes.splice(i, 1); linhas(); }
  });
});
