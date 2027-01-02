/* V-OPS 4.128.0 · Lista de testes do painel de diagnóstico (aba Teste do aparelho).
   AUTO: o V-OPS confere sozinho. GUIADOS: a pessoa faz e diz se funcionou; o resultado fica neste aparelho e vai para o registro e o relatório.
   Teste novo entra só aqui. Teste manual que o Claude pedir ao Caio deve virar uma linha em GUIADOS, e não uma lista de passos no chat.
   Regras: nada aqui usa o Firestore; só dado inventado; nunca mexer em voo de verdade nem salvar formulário pela pessoa; não guardar nada digitado ou falado.

   AUTO: [nome, função async que devolve [situação, texto]]. situação: ok, atencao, problema ou info (não se aplica ou não está ligado).
   GUIADOS: { id, g: grupo, t: título (curto, sem nome próprio seguido de outro), se: a => vale neste aparelho?, p: [passos], certo: 'está certo se…',
     faz: [[texto do botão, função que devolve o que aconteceu]], nao: [o que pode ter dado errado], falta: a => ainda preciso da confirmação do Caio } */
(function (root, doc) {
  'use strict';
  if (root.VOPSTestes) return;
  const K = 'vops_testes_guiados', nav = root.navigator;
  const tenta = (f, p) => { try { const x = f(); return x == null ? p : x; } catch (_) { return p; } };
  const jget = k => tenta(() => JSON.parse(root.localStorage.getItem(k)), {});
  const txt = async u => { const r = await (root.fetch.original || root.fetch).call(root, u, { cache: 'no-cache' }); if (!r.ok) throw new Error('O site respondeu ' + r.status + '.'); return r.text(); };
  const tempo = t => { const d = Math.round(performance.now() - t); return d < 1000 ? d + ' ms' : (d / 1000).toFixed(1).replace('.', ',') + ' s'; };
  const menor = (x, y) => root.VOPSUso.versaoMenor(x, y);

  function aparelho() {
    const u = nav.userAgent, ios = /iPhone|iPad|iPod/.test(u) || /Macintosh/.test(u) && nav.maxTouchPoints > 1, android = /Android/.test(u);
    return {
      ios, android, cel: ios || android, pc: !ios && !android, firefox: /Firefox\//.test(u), samsung: /SamsungBrowser/.test(u),
      icone: nav.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => root.matchMedia('(display-mode: ' + m + ')').matches),
      vdrops: !doc.documentElement.hasAttribute('data-sem-vdrops'), adm: tenta(() => root.VOPSCloud.isAdmin() === true, false),
      conta: !!tenta(() => root.VOPSCloud.state().uid, ''), ponto: !!tenta(() => root.VOPSPonto.pode(), false)
    };
  }

  /* ── Material de mentira ── */
  const XML = '<?xml version="1.0"?><Relatorios_VooDTO><IdVooSap>000599999999</IdVooSap><Data>02/01/2027</Data><Hora>14:35:00</Hora><Equipamento>PR-ZZZ</Equipamento><Empresa>OMNI</Empresa><Roteiro>SBJR -&gt; FPMA -&gt; SBJR</Roteiro><Rotas>'
    + [['SBJR', 'FPMA', 'TEEMO DE CACHECOL'], ['SBJR', 'FPMA', 'AHRI VENENO'], ['FPMA', 'SBJR', 'GOJO SEM VENDA']].map(x => '<RotasDTO><Origem>' + x[0] + '</Origem><Destino>' + x[1] + '</Destino><Passageiro>' + x[2] + '</Passageiro><Empresa>MODEC</Empresa></RotasDTO>').join('') + '</Rotas><DataImpressao>02/01/2027 10:00:00</DataImpressao></Relatorios_VooDTO>';
  const MANIFESTO = 'EMBARK - COMITIVA (SBJR)\n\nSBMI >> 08:00h > 30/11/2026\n\nNOME\n\nFUNCAO\n\nEMPRESA\n\nEREN YEAGER\n\nVIP VISIT\n\nMODEC\n\nMIKASA ACKERMAN\n\nVIP VISIT\n\nMODEC\n\nDISEMBARK - REGULAR (SBMI)\n\nSBMI >> 08:00h > 30/11/2026\n\nNOME\n\nEMPRESA\n\nVIKTOR HEXTECH DA SILVA\n\nTECHNICAL ASSISTANT\n\nMODEC';
  /* PDF pequeno com texto de verdade, montado aqui mesmo. */
  function pdfTeste() {
    const L = MANIFESTO.split('\n').filter(Boolean), s = 'BT /F1 12 Tf 50 780 Td 16 TL ' + L.map(x => '(' + x.replace(/[()\\]/g, '\\$&') + ") '").join(' ') + ' ET';
    const O = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
    let t = '%PDF-1.4\n'; const pos = O.map((o, i) => { const p = t.length; t += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return p; }), x = t.length;
    t += 'xref\n0 6\n0000000000 65535 f \n' + pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF';
    return new File([t], 'manifesto-de-teste.pdf', { type: 'application/pdf' });
  }
  let img = null;
  function imagem() {
    const I = root.VOPSDesembarqueImagem;
    return img ? Promise.resolve(img) : I.renderBlob(I.fromVehicles({ prefix: 'PR-ZZZ', arrivalTime: '12:45', preposto: 'Geralt de Rívia', vehicles: [{ number: '146', passengers: [{ name: 'Satoru Gojo Sem Venda', destination: 'Rodoviária Novo Rio' }, { name: 'Teemo De Cachecol', destination: 'Aeroporto Galeão - GIG' }] }] })).then(b => img = b);
  }

  /* ── O que o V-OPS confere sozinho ── */
  async function script(nome, arq, v, a) {
    if (a.ios && a.icone) return ['info', 'O ícone do iPhone não roda scripts. Abra o V-OPS pelo Safari para usar.'];
    if (!v) return [a.samsung || a.ios || arq !== 'vops-assistant.user.js' ? 'info' : 'atencao', 'Não está ativo neste navegador.' + (a.samsung ? ' O Samsung Internet não roda scripts: use o Firefox.' : ' Para usar aqui, instale em Configurações, Conexões.')];
    const eu = root.VOPSInstalar.versao(nome, v), p = ((await txt('assistant/' + arq)).match(/@version\s+([\d.]+)/) || [])[1] || '';
    return !p ? ['atencao', eu + ' ativo. Não consegui ver a versão publicada.'] : menor(eu, p) ? ['atencao', eu + ' ativo. Publicada: ' + p + '. Espere 10 segundos e recarregue; se não mudar, atualize em Configurações, Conexões.'] : ['ok', eu + ' ativo, na última versão.'];
  }
  const AUTO = [
    ['Script do V-Drops', async a => a.vdrops ? script('vdrops', 'vops-assistant.user.js', root.VOPSUso.assistant(), a) : ['info', 'A sua equipe não usa.']],
    ['Script da Petrobras', async a => script('petrobras', 'vops-painel-petrobras.user.js', tenta(() => doc.getElementById('vops-painel-ptbr').getAttribute('data-script'), ''), a)],
    ['Script do e-mail', async a => a.pc ? script('manifestos', 'vops-email-manifestos.user.js', tenta(() => root.VOPSCorreio.versao(), ''), a) : ['info', 'Só no computador.']],
    ['Scripts repetidos', async () => {
      const de = performance.timeOrigin - 2000, V = new Set(root.VOPSDiagnostics.getEntries().filter(e => e.area === 'ASSISTANT' && /^Userscript ativo/.test(e.message) && e.time >= de).map(e => tenta(() => JSON.parse(e.details).version, '')).filter(Boolean));
      return V.size > 1 ? ['atencao', 'O V-Drops apareceu em ' + V.size + ' versões nesta abertura: ' + [...V].join(' e ') + '. Apague a mais antiga no Tampermonkey.'] : ['ok', 'Nenhum V-Drops repetido.'];
    }],
    ['Avisos com o app fechado', async a => {
      if (!('PushManager' in root) || !root.Notification) return ['info', a.ios && !a.icone ? 'No iPhone, só pelo ícone da tela de início.' : 'Este navegador não tem.'];
      if (root.Notification.permission !== 'granted') return ['info', root.Notification.permission === 'denied' ? 'Notificações bloqueadas neste navegador.' : 'Ainda não ligados neste aparelho.'];
      const r = await nav.serviceWorker.getRegistration(), s = r && await r.pushManager.getSubscription();
      return s && root.VOPSAvisos.ativo() ? ['ok', 'Ligados e registrados.'] : ['atencao', s ? 'Registrados, mas ainda sem confirmação nesta abertura. Espere uns 10 segundos e teste de novo.' : 'Permitidos, mas este aparelho não está registrado. Ligue em Configurações, Tela e avisos.'];
    }],
    ['Arquivos para usar sem internet', async () => {
      if (!root.caches) return ['info', 'Este navegador não guarda arquivos.'];
      const N = [].map.call(doc.querySelectorAll('script[src]'), s => s.getAttribute('src')).filter(s => !/^(https?:)?\/\//.test(s)).map(s => s.split('?')[0]).concat('index.html', 'vendor/pdfjs/pdf.min.mjs'), f = [];
      for (const n of N) if (!await root.caches.match(n, { ignoreSearch: true })) f.push(n.split('/').pop());
      return f.length ? ['atencao', 'Faltam ' + f.length + ' de ' + N.length + ': ' + f.slice(0, 5).join(', ') + '. Recarregue com internet.'] : ['ok', 'Os ' + N.length + ' estão guardados.'];
    }],
    ['Dados protegidos contra limpeza', async () => { if (!nav.storage || !nav.storage.persisted) return ['info', 'Este navegador não informa.']; return await nav.storage.persisted() ? ['ok', 'O navegador prometeu não apagar sozinho.'] : ['info', 'O navegador pode apagar se o aparelho ficar sem espaço. O que já subiu para a nuvem não se perde.']; }],
    ['Leitor de manifesto em texto', async () => { const r = root.parse(MANIFESTO), n = r.ida.length + ' na ida e ' + r.ret.length + ' na volta'; return r.ida.length === 2 && r.ret.length === 1 ? ['ok', 'Leu certo um manifesto inventado: ' + n + '.'] : ['problema', 'Leu errado um manifesto inventado: ' + n + ', e o certo é 2 e 1.']; }],
    ['Leitor de manifesto em XML', async () => { const r = root.parse(XML), n = r.ida.length + ' na ida e ' + r.ret.length + ' na volta'; return r.ida.length === 2 && r.ret.length === 1 && r.m.etd === '14:35' ? ['ok', 'Leu certo um XML inventado: ' + n + '.'] : ['problema', 'Leu errado um XML inventado: ' + n + ', e o certo é 2 e 1.']; }],
    ['Leitor de PDF', async () => { const t = performance.now(), r = await PDFX.extract(new Uint8Array(await pdfTeste().arrayBuffer())); return /MIKASA ACKERMAN/.test(r.text) ? ['ok', 'Abriu um PDF inventado em ' + tempo(t) + '.'] : ['problema', 'Abriu o PDF, mas não achou o texto.']; }],
    ['Imagem do desembarque', async () => { const t = performance.now(), b = await imagem(); return b && b.size > 5000 ? ['ok', 'Gerou uma imagem inventada de ' + Math.round(b.size / 1024) + ' KB em ' + tempo(t) + '.'] : ['problema', 'A imagem saiu vazia.']; }],
    ['Compartilhar', async () => { const pode = f => tenta(() => nav.canShare({ files: [f] }), false), t = !!nav.share, i = pode(new File(['x'], 'a.png', { type: 'image/png' })), p = pode(new File(['x'], 'a.pdf', { type: 'application/pdf' })); return [t && i && p ? 'ok' : 'info', 'Texto: ' + (t ? 'sim' : 'não') + '. Imagem: ' + (i ? 'sim' : 'não, use Salvar') + '. PDF: ' + (p ? 'sim' : 'não, use Baixar') + '.']; }],
    ['Ditado', async () => root.SpeechRecognition || root.webkitSpeechRecognition ? ['ok', 'Este navegador tem.'] : ['info', 'Este navegador não tem. Use o microfone do teclado.']],
    ['Velocidade', async () => { const t = performance.now(); let n = 0; for (let i = 0; i < root.localStorage.length; i++) { const k = root.localStorage.key(i); if (/^loc6_\d/.test(k)) { tenta(() => JSON.parse(root.localStorage.getItem(k))); n++; } } const d = performance.now() - t; return [d > 1500 ? 'atencao' : 'ok', 'Abriu ' + n + (n === 1 ? ' voo' : ' voos') + ' em ' + tempo(t) + (d > 1500 ? '. Está lento: a tela pode travar.' : '.')]; }],
    ['Tela', async a => {
      const w = root.innerWidth, sobra = doc.documentElement.scrollWidth - w, v = [w + ' de largura', 'zoom ' + tenta(() => doc.querySelector('[data-zv]').textContent, '') ].filter(x => x !== 'zoom ').join(', ');
      return [sobra > 1 ? 'atencao' : 'ok', v + ', ' + (a.icone ? 'aberto pelo ícone' : 'aberto no navegador') + ', modo ' + (doc.documentElement.getAttribute('data-t') === 'd' ? 'escuro' : 'claro') + (sobra > 1 ? '. A tela passa ' + sobra + ' pontos para o lado.' : '.')];
    }],
    ['Offvoos automático', async a => { if (!a.adm) return ['info', 'Quem configura é o administrador.']; if (!root.localStorage.getItem('vops_offvoos_link')) return ['info', 'Sem link neste aparelho.']; const r = tenta(() => root.VOPSDashboard.offvoosRuim(), ''); return r ? ['problema', r] : ['ok', 'Link guardado, sem falha nesta abertura.']; }],
    ['Telegram da folha', async a => a.ponto ? tenta(() => jget('loc6u_' + root.VOPSCloud.state().uid + '_ponto').cfg.url, '') ? ['ok', 'Link guardado. O envio se confere no teste com você, mais abaixo.'] : ['info', 'Sem link neste aparelho.'] : ['info', 'Não se aplica a esta conta.']],
    ['Chaves do METAR e do NOTAM', async () => { const k = root.VOPSAero.chaves(); return ['info', 'REDEMET: ' + (k.redemet ? 'guardada' : 'sem chave') + '. AISWEB: ' + (k.aisKey && k.aisPass ? 'guardada' : 'sem chave') + '.']; }]
  ];

  /* ── O que depende de você ── */
  const ir = (t, f) => [t, () => { f(); root.VOPSDiagnostics.close(); return ''; }], cfg = k => ir('Ir para Configurações', () => { root.nav('cfg'); setTimeout(() => tenta(() => { const e = doc.getElementById('cfg-' + k); e.open = true; e.scrollIntoView(); }), 100); });
  const cancelou = e => e && e.name === 'AbortError' ? 'A lista abriu e foi fechada sem escolher.' : Promise.reject(e);
  const pdfBaixa = ['Baixar o PDF de teste', () => { root.vopsDownload(pdfTeste(), 'manifesto-de-teste.pdf'); return 'PDF mandado para os downloads.'; }];
  const REAL = 'Só com um voo que você já ia registrar. O V-OPS nunca salva por você.';
  const GUIADOS = [
    { id: 'aviso-tela', g: 'Avisos', t: 'Aviso aparece na tela', se: a => !!root.Notification && 'serviceWorker' in nav, p: ['Toque em Mandar agora. Se o navegador perguntar, permita.'], certo: 'aparecer um aviso do V-OPS no alto da tela ou na central de notificações.',
      faz: [['Mandar agora', async () => { if (await root.Notification.requestPermission() !== 'granted') return 'As notificações não foram permitidas neste navegador.'; await (await nav.serviceWorker.ready).showNotification('Teste do V-OPS', { body: 'Se você está lendo isto, funcionou.', icon: 'icon-192-v2.png', tag: 'vops-teste' }); return 'O navegador aceitou mostrar.'; }]], nao: ['Não apareceu nada', 'Apareceu sem som', 'Não deixou permitir'] },
    { id: 'aviso-fechado', g: 'Avisos', t: 'Aviso chega com o app fechado', se: a => a.conta && 'PushManager' in root && !!root.Notification, falta: a => a.android, p: ['Toque em Mandar e feche o V-OPS e o navegador logo em seguida.', 'Espere um minuto. Depois volte aqui e marque.'], certo: 'o aviso chegar com tudo fechado, em até um minuto.',
      faz: [['Mandar', async () => { if (root.Notification.permission !== 'granted') return 'Primeiro permita as notificações, no teste acima.'; return await root.VOPSAvisos.teste() ? 'O serviço de notificação aceitou. Feche o app agora.' : 'Não saiu: os avisos com o app fechado não estão ligados neste aparelho. Veja em Configurações, Tela e avisos.'; }], cfg('tela')], nao: ['Não chegou', 'Chegou muito atrasado', 'Chegou só ao abrir o app'] },
    { id: 'aviso-voo', g: 'Avisos', t: 'Aviso de um voo meu', se: a => a.conta && !!root.Notification, p: ['Num dia com voo assumido, veja se chega o lembrete do check-in, uns 30 minutos antes.', 'Toque no aviso.'], certo: 'ele chegar na hora e abrir o voo certo.', nao: ['Não chegou', 'Chegou na hora errada', 'Abriu o voo errado', 'Tocar não abriu nada'] },

    { id: 'img-copiar', g: 'Imagem e mensagens', t: 'Copiar a imagem do desembarque', se: () => !!(nav.clipboard && nav.clipboard.write && root.ClipboardItem), p: ['Toque em Copiar imagem de teste.', 'Cole numa conversa do WhatsApp ou do Teams. Não precisa enviar.'], certo: 'a imagem inteira aparecer na conversa.',
      faz: [['Copiar imagem de teste', async () => { await nav.clipboard.write([new root.ClipboardItem({ 'image/png': img || imagem() })]); return 'O navegador aceitou copiar.'; }]], nao: ['Colou vazio', 'Colou texto no lugar', 'A conversa não deixou colar', 'Imagem cortada ou borrada'] },
    { id: 'img-salvar', g: 'Imagem e mensagens', t: 'Salvar a imagem', p: ['Toque em Salvar imagem de teste.', 'Abra a galeria ou os downloads.'], certo: 'a imagem estiver lá e abrir inteira.', faz: [['Salvar imagem de teste', async () => { root.vopsDownload(await imagem(), 'imagem-de-teste.png'); return 'Imagem mandada para os downloads.'; }]], nao: ['Não achei o arquivo', 'O arquivo não abre', 'Imagem cortada ou borrada'] },
    { id: 'img-compartilhar', g: 'Imagem e mensagens', t: 'Compartilhar a imagem', se: () => tenta(() => nav.canShare({ files: [new File(['x'], 'a.png', { type: 'image/png' })] }), false), p: ['Toque em Compartilhar imagem de teste e escolha o WhatsApp.', 'Pode voltar sem enviar.'], certo: 'a lista de aplicativos abrir e a imagem chegar na conversa.',
      faz: [['Compartilhar imagem de teste', () => img ? nav.share({ files: [new File([img], 'imagem-de-teste.png', { type: 'image/png' })] }).then(() => 'O celular entregou a imagem ao aplicativo.', cancelou) : imagem().then(() => 'A imagem ficou pronta agora. Toque de novo.')]], nao: ['A lista não abriu', 'O WhatsApp não aparece', 'Chegou sem a imagem'] },
    { id: 'txt-compartilhar', g: 'Imagem e mensagens', t: 'Compartilhar mensagem', se: () => !!nav.share, p: ['Toque em Compartilhar texto de teste e escolha uma conversa.', 'Pode voltar sem enviar.'], certo: 'o texto inteiro aparecer na conversa.', faz: [['Compartilhar texto de teste', () => nav.share({ text: 'Teste do V-OPS: esta mensagem pode ser apagada.' }).then(() => 'O celular entregou o texto ao aplicativo.', cancelou)]], nao: ['A lista não abriu', 'O texto não chegou', 'O texto chegou cortado'] },
    { id: 'ditado', g: 'Imagem e mensagens', t: 'Ditar em vez de digitar', se: () => !!(root.SpeechRecognition || root.webkitSpeechRecognition), p: ['Toque em Ouvir e fale: "Geralt de Rívia". Se pedir o microfone, permita.', 'O que foi ouvido aparece só aqui na tela: não fica guardado.'], certo: 'o nome aparecer escrito.',
      faz: [['Ouvir', (_, mostra) => new Promise((ok, nao) => { const r = new (root.SpeechRecognition || root.webkitSpeechRecognition)(); let q = ''; r.lang = 'pt-BR'; r.onresult = e => { q = e.results[0][0].transcript; mostra('Ouvi: ' + q); }; r.onerror = e => nao(new Error({ 'not-allowed': 'O microfone não foi permitido.', 'no-speech': 'Não ouvi nada.', network: 'O serviço de voz não respondeu.' }[e.error] || 'O ditado falhou: ' + e.error + '.')); r.onend = () => ok(q ? 'Ouviu ' + q.trim().split(/\s+/).length + ' palavras.' : 'Terminou sem ouvir nada.'); r.start(); })]], nao: ['Não pediu o microfone', 'Não escreveu nada', 'Escreveu outra coisa'] },
    { id: 'desfazer', g: 'Imagem e mensagens', t: 'Desfazer depois de apagar um carro', p: ['Copie o manifesto de teste, crie um voo com ele em Novo voo e monte um desembarque inventado.', 'Em Conferir e editar dados do modelo, apague um carro e toque em Desfazer.', 'No fim, apague o voo de teste. Nunca faça isso num voo de verdade.'], certo: 'o carro voltar com todos os passageiros.', faz: [['Copiar manifesto de teste', async () => { await nav.clipboard.writeText(MANIFESTO); return 'Manifesto inventado copiado.'; }], ir('Ir para Novo voo', () => root.nav('novo'))], nao: ['O Desfazer não apareceu', 'O carro não voltou', 'Voltou faltando gente'] },

    { id: 'pdf-compartilhar', g: 'Manifesto', t: 'Mandar PDF pelo menu Compartilhar', se: a => a.android && !a.firefox, p: ['Baixe o PDF de teste e abra ele nos downloads.', 'Toque em Compartilhar e escolha o V-OPS.'], certo: 'o V-OPS abrir em Novo voo, com o texto no campo 1.', faz: [pdfBaixa], nao: ['O V-OPS não aparece na lista', 'Abriu, mas sem o texto', 'Deu erro ao abrir'] },
    { id: 'pdf-atalho', g: 'Manifesto', t: 'Mandar PDF pelo atalho do iPhone', se: a => a.ios, p: ['Precisa do atalho V-Ops no aplicativo Atalhos.', 'Baixe o PDF de teste, compartilhe e escolha o atalho. No V-OPS, toque em Usar o PDF copiado.'], certo: 'o texto do PDF aparecer no campo 1.', faz: [pdfBaixa], nao: ['O atalho não aparece na lista', 'O V-OPS não abriu', 'Não deixou ler o PDF copiado'] },
    { id: 'pdf-abrir', g: 'Manifesto', t: 'Abrir PDF pelo botão direito', se: a => a.pc && !a.firefox, p: ['Precisa do V-OPS instalado como aplicativo.', 'Baixe o PDF de teste, clique nele com o botão direito, Abrir com, V-OPS.'], certo: 'o V-OPS abrir em Novo voo, com o texto no campo 1.', faz: [pdfBaixa], nao: ['O V-OPS não aparece na lista', 'Abriu, mas sem o texto'] },
    { id: 'pdf-escolher', g: 'Manifesto', t: 'Escolher o PDF no Novo voo', p: ['Baixe o PDF de teste. Em Novo voo, toque em Escolher PDF e pegue esse arquivo.', 'Não precisa salvar o voo.'], certo: 'o texto aparecer no campo 1.', faz: [pdfBaixa, ir('Ir para Novo voo', () => root.nav('novo'))], nao: ['Não deixou escolher o arquivo', 'Ficou lendo sem parar', 'O texto veio errado'] },
    { id: 'email-pc', g: 'Manifesto', t: 'Manifesto do e-mail entra sozinho', se: a => a.pc && !!tenta(() => root.VOPSCorreio.versao(), ''), falta: a => a.adm, p: ['Deixe o webmail da empresa aberto neste navegador, numa aba, e o V-OPS em outra.', 'Espere chegar um manifesto de um voo que você já tem aqui.'], certo: 'a lista do voo se atualizar e o V-OPS mostrar o que mudou.', nao: ['Não entrou nada', 'Entrou no voo errado', 'Apagou algo que eu editei'] },

    { id: 'teams-abre', g: 'Formulário do Teams', t: 'O painel do V-Drops aparece', se: a => a.vdrops && !(a.ios && a.icone), p: ['Abra um voo e toque em Formulário do Teams. Não precisa preencher nem salvar.', 'Se puder, repita com voos da MV26, MV27 e MV30.'], certo: 'o formulário da unidade certa abrir, com o painel do V-Drops na tela.', faz: [ir('Ver meus voos', () => root.nav('voos'))], nao: ['O painel não apareceu', 'Abriu o formulário de outra unidade', 'Pediu para entrar de novo'] },
    { id: 'teams-preenche', g: 'Formulário do Teams', t: 'Preenche tudo e anexa a imagem', se: a => a.vdrops && !(a.ios && a.icone), p: [REAL, 'Toque em Preencher campos e anexar imagem. Confira campo por campo antes de salvar.'], certo: 'todos os campos ficarem certos, com a decolagem e o pouso do voo, e a imagem anexada.', nao: ['A hora saiu errada', 'Ficou campo em branco', 'A imagem não entrou', 'O teclado ficou piscando', 'Preencheu o campo errado'] },
    { id: 'teams-salva', g: 'Formulário do Teams', t: 'Salvar o formulário funciona', se: a => a.vdrops && !(a.ios && a.icone), falta: a => a.android, p: [REAL, 'Confira e toque em Salvar. Responda a pergunta do V-Drops e volte ao V-OPS.'], certo: 'o registro aparecer na lista do Teams e o voo mostrar "Formulário salvo".', nao: ['Abriu uma página em branco', 'Não salvou', 'Salvou em dobro', 'A pergunta não apareceu', 'O voo continuou como não salvo'] },
    { id: 'teams-voltar', g: 'Formulário do Teams', t: 'Voltar do formulário para o app', se: a => a.vdrops && !(a.ios && a.icone), p: ['Com o formulário aberto, use Voltar ao V-OPS no painel do V-Drops.'], certo: 'voltar ao V-OPS que já estava aberto, sem abrir outro. Pelo ícone do Firefox, ele pede para tocar no X.', nao: ['Abriu um segundo V-OPS', 'Não voltou', 'Perdi o que estava na tela'] },

    { id: 'petro-busca', g: 'Petrobras e Dashboard', t: 'Buscar voos no painel da Petrobras', se: a => !(a.ios && a.icone), falta: a => a.android && a.firefox && a.icone, p: ['No Dashboard, abra o painel da Petrobras e volte pelo botão do script.'], certo: 'o Dashboard mostrar os voos de hoje.', faz: [ir('Ir para o Dashboard', () => root.nav('dash'))], nao: ['O painel não abriu', 'Voltou sem os voos', 'Vieram voos de outro dia', 'Abriu um segundo V-OPS'] },
    { id: 'busca-pax', g: 'Petrobras e Dashboard', t: 'Achar voo antigo e passageiro', falta: a => a.adm && a.cel, p: ['No Dashboard, escreva na busca o número ou a unidade de um voo antigo seu.', 'Depois escreva o nome de um passageiro de um voo antigo e toque em Abrir.'], certo: 'os dois aparecerem na lista e o voo certo abrir, com o passageiro nele.', faz: [ir('Ir para o Dashboard', () => root.nav('dash'))], nao: ['O voo antigo não apareceu', 'O passageiro não apareceu', 'Abriu o voo errado', 'Ficou lento para escrever', 'O teclado fechou ou comeu letras'] },
    { id: 'radar', g: 'Petrobras e Dashboard', t: 'Ver a aeronave no radar', falta: a => a.adm, p: ['No Dashboard, escolha um voo com aeronave e toque em Flightradar24. Depois, em FlightAware.'], certo: 'os dois sites abrirem na aeronave certa.', faz: [ir('Ir para o Dashboard', () => root.nav('dash'))], nao: ['O Flightradar24 não abriu', 'O FlightAware não abriu', 'Abriu outra aeronave'] },
    { id: 'localizacao', g: 'Petrobras e Dashboard', t: 'Tempo pela localização', se: () => !!nav.geolocation, p: ['No Dashboard, na parte do tempo, toque para usar a localização e permita.'], certo: 'aparecer o tempo do lugar onde você está.', faz: [ir('Ir para o Dashboard', () => root.nav('dash'))], nao: ['Não pediu permissão', 'Mostrou outro lugar', 'Não carregou'] },

    { id: 'safari', g: 'iPhone', t: 'Abrir no Safari pelo ícone', se: a => a.ios && a.icone, falta: a => a.adm, p: ['Em Configurações, Conexões, toque em Abrir no Safari.'], certo: 'o V-OPS abrir no Safari.', faz: [cfg('con')], nao: ['Não aconteceu nada', 'Abriu dentro do próprio ícone'] },
    { id: 'safari-script', g: 'iPhone', t: 'Scripts se atualizam no Safari', se: a => a.ios && !a.icone, falta: a => a.adm, p: ['Veja acima, nos testes automáticos, a linha do script do V-Drops.', 'Se ele estiver atrasado, espere uns 10 segundos e recarregue.'], certo: 'ele chegar à última versão sem você instalar nada.', nao: ['Continuou na versão antiga', 'O script não está ativo'] },

    { id: 'aviao', g: 'Nuvem e uso sem internet', t: 'Usar em modo avião', p: ['Ligue o modo avião, feche e abra o V-OPS.', 'Veja se os voos estão lá. Mude uma anotação num voo de teste.', 'Desligue o modo avião e espere um minuto.'], certo: 'os voos abrirem sem internet e a mudança subir depois.', nao: ['Não abriu sem internet', 'Faltaram voos', 'A mudança se perdeu', 'A mudança não subiu'] },
    { id: 'dois', g: 'Nuvem e uso sem internet', t: 'Mudança chega no outro aparelho', se: a => a.conta, p: ['Com a mesma conta em dois aparelhos, mude uma anotação num voo de teste.', 'Olhe o mesmo voo no outro em até 15 minutos, ou recarregue.'], certo: 'a mudança aparecer, sem aviso de voo alterado em dois aparelhos.', nao: ['Não chegou', 'Apareceu aviso sem motivo', 'Chegou pela metade'] },

    { id: 'folha-rh', g: 'Minha folha', t: 'Mandar a folha para o RH', se: a => a.ponto, falta: a => a.cel, p: ['Em Minha folha, toque em Ver e enviar ao RH, Enviar em PDF, e escolha uma conversa sua.'], certo: 'o PDF chegar inteiro e legível.', faz: [ir('Ir para Minha folha', () => root.nav('ponto'))], nao: ['A folha não montou', 'Não abriu a lista de aplicativos', 'O PDF chegou cortado', 'Tem informação errada'] },
    { id: 'telegram', g: 'Minha folha', t: 'Mensagens no tópico certo do Telegram', se: a => a.ponto, falta: () => true, p: ['Em Minha folha, na parte do Telegram, mande o teste.', 'Veja no grupo em que tópico cada mensagem caiu.'], certo: 'cada mensagem estiver no tópico que ela diz.', faz: [ir('Ir para Minha folha', () => root.nav('ponto'))], nao: ['Não chegou nada', 'Faltou uma mensagem', 'Caiu no tópico errado'] },

    { id: 'visual', g: 'Tela', t: 'Telas inteiras e fáceis de ler', falta: a => a.adm && a.firefox && a.cel, p: ['Passe pelo Dashboard, por Meus voos, por um voo e por este painel, no modo claro e no escuro.'], certo: 'o cabeçalho ficar numa linha só, nada passar da tela e toda letra dar para ler.', nao: ['Cabeçalho em duas linhas', 'A tela anda para o lado', 'Letra pequena ou apagada', 'Algo no modo errado (claro ou escuro)', 'Botão cortado ou coberto'] },
    { id: 'recarregar', g: 'Tela', t: 'Recarregar volta na mesma tela', falta: a => a.adm && a.firefox && a.cel, p: ['Comece a escrever algo num voo de teste e toque em Recarregar, ao lado do seu nome.'], certo: 'o V-OPS voltar na mesma tela, com o texto que estava lá.', nao: ['Voltou em outra tela', 'O texto sumiu', 'Ficou girando sem parar'] },
    { id: 'instalado', g: 'Tela', t: 'Abre pelo ícone', se: a => a.cel, p: ['Abra o V-OPS pelo ícone da tela de início.', 'Confira a versão em Configurações, Sobre.'], certo: 'ele abrir em tela cheia, já na conta, na última versão.', nao: ['Não instala', 'Abre numa aba comum', 'Pediu para entrar de novo', 'Ficou na versão antiga'] }
  ];

  const resultados = () => jget(K) || {};
  function lista() { const a = aparelho(), R = resultados(); return GUIADOS.filter(t => !t.se || tenta(() => t.se(a), false)).map(t => ({ t, r: R[t.id] || null, falta: (!R[t.id] || R[t.id].em > performance.timeOrigin) && !!t.falta && !!tenta(() => t.falta(a), false) })); }
  const mediu = {};
  /* Roda o botão do teste e anota o que o aparelho respondeu. mostra(): só na tela, não vai para o registro. */
  async function roda(id, i, mostra) {
    const t = GUIADOS.find(x => x.id === id), b = t.faz[i]; let r = '', ruim = false;
    try { r = await b[1](aparelho(), mostra || (() => {})); } catch (e) { ruim = true; r = e && /^(O |Não |A )/.test(e.message) ? e.message : 'O navegador recusou: ' + (e && (e.name + (e.message ? ', ' + e.message : '')) || 'sem motivo') + '.'; }
    if (r) { mediu[id] = r.slice(0, 200); root.VOPSDiagnostics.log('INFO', 'TESTE', t.t + ', botão "' + b[0] + '": ' + (ruim ? 'falhou.' : 'respondeu.'), { reason: mediu[id] }); }
    return r;
  }
  /* r: 'sim' ou 'nao'; motivo: uma das opções de nao[]. Devolve falso se não coube no aparelho. */
  function marca(id, r, motivo) {
    const t = GUIADOS.find(x => x.id === id), R = resultados(); if (!t) return false;
    if (!r) delete R[id]; else { const a = root.VOPSUso.aparelhoAgora(); R[id] = { r, m: r === 'nao' ? String(motivo || 'Outra coisa').slice(0, 80) : '', d: mediu[id] || '', em: Date.now(), v: root.VOPS_VERSAO || '', a: [a.apar, a.so, a.nav].join(' · ').slice(0, 120) }; }
    try { root.localStorage.setItem(K, JSON.stringify(R)); } catch (_) { return false; }
    const x = R[id]; if (x) root.VOPSDiagnostics.log(r === 'sim' ? 'SUCCESS' : 'WARN', 'TESTE COM VOCÊ', (r === 'sim' ? 'Funcionou: ' + t.t : 'Não funcionou: ' + t.t + '. ' + x.m) + '.', { code: id, reason: x.d });
    return true;
  }
  /* A falha marcada já foi refeita e deu certo? Então o problema não está mais aberto. */
  function resolvido(item) { const c = item.area === 'TESTE COM VOCÊ' && tenta(() => JSON.parse(item.details).code, ''), x = c && resultados()[c]; return !!(c && (!x || x.r === 'sim')); }
  const quando = ms => new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const conta = x => quando(x.r.em) + ', versão ' + x.r.v + (x.r.v !== root.VOPS_VERSAO ? ' (a de agora é ' + root.VOPS_VERSAO + ')' : '');
  function relatorio() {
    const L = lista(), n = k => L.filter(x => x.r && x.r.r === k), F = L.filter(x => !x.r), r = ['TESTES COM VOCÊ (' + n('sim').length + ' funcionaram, ' + n('nao').length + ' não funcionaram, ' + F.length + ' por fazer neste aparelho)'];
    n('nao').concat(n('sim')).forEach(x => { r.push('[' + (x.r.r === 'sim' ? 'FUNCIONOU' : 'NÃO FUNCIONOU') + '] ' + x.t.g + ' · ' + x.t.t + (x.r.m ? ': ' + x.r.m : '') + ' | ' + conta(x) + (x.r.d ? ' | o aparelho respondeu: ' + x.r.d : '') + (x.r.r === 'nao' ? ' | era para ' + x.t.certo : '')); });
    if (F.length) r.push('Por fazer: ' + F.map(x => x.t.t + (x.falta ? ' (falta confirmar)' : '')).join('; ') + '.');
    return r;
  }

  root.VOPSTestes = { auto: AUTO, guiados: GUIADOS, aparelho, lista, roda, marca, resolvido, relatorio, conta, pdfTeste };
})(window, document);
