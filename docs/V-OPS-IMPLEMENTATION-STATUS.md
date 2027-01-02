# V-OPS · Estado da implementação (4.136.0)

Documento central do que o prompt unificado pediu. Atualize a cada versão.

| Área | Estado | Observação |
|---|---|---|
| Dashboard com programação do aeroporto | PRONTO | `vops-dashboard.js`. Sem dados de exemplo. |
| Assumir voo e completar o mesmo voo | PRONTO | `progAssumir`, `mgJunta` no `index.html`; regra em `VOPSProgramacao.juntar`. |
| Offvoos | PARCIAL | Colar a página (todos) ou leitura automática por `apps-script-offvoos.gs` na conta Google do dono (uso pessoal). Para a equipe, depende do Offvoos (termos: "Para integrações em produção, entre em contato"). |
| Avisos do Offvoos nos voos assumidos | PRONTO | `VOPSProgramacao.mudancas`. Só com o app aberto; compara cada leitura com a anterior. |
| Perfil da pessoa | PRONTO | `preposto.js`: nome (obrigatório), função, empresa e aeroporto. |
| Painel Petrobras | PRONTO | Complemento do Offvoos: colar a página ou um toque no botão do script, no computador e no celular (4.75.0). Sem leitura automática: falta autorização da Petrobras. |
| METAR/TAF (REDEMET) | PARCIAL | Código pronto pela documentação; **não testado com chave real**. Dá para colar a mensagem. |
| NOTAM (AISWEB) | PARCIAL | Idem: falta chave e senha. |
| Situação da aeronave e risco de atraso | PRONTO | Usa a programação colada; 30 a 40 min em solo após o pouso. |
| Vários aeroportos | PRONTO | SBJR, SBMI, SBCB, SBME, SBFS, SBVT e outros por código ICAO. |
| Alertas | PRONTO | Lembretes do app, voo transferido/cancelado e risco da aeronave. |
| Contratante / operadora / prepostos com vigência | PRONTO | `vops-cadastro.js`. North Ocean/MMS segue "Não confirmado". |
| Assistant: estado e versão | PRONTO | Configurações. |
| V-Drops / SharePoint | PARCIAL | Endereço das 15 unidades MODEC, com botão para abrir o formulário. Não testado no SharePoint real. Nunca envia o formulário sozinho. |
| Relatórios como módulo próprio | NÃO EXISTE | O relatório é por voo, na lista de voos. |

## Regras que o código segue
- Na tela, sempre "formulário do Teams". "SharePoint" só no código: os usuários não conhecem esse nome.
- O link da leitura automática fica em `vops_offvoos_link` e na conta da pessoa (ver 4.50.0), e nunca vai para o repositório. Se o Offvoos recusar (403/429), o script para por 1 hora; não contornar.
- METAR/TAF não dizem se o aeroporto está aberto. Só NOTAM em vigor, do próprio aeródromo, muda o estado; sem isso é "Indeterminado".
- METAR com mais de 90 minutos aparece como vencido. METAR de outro aeródromo é recusado.
- Chaves ficam em `vops_aero_keys` e na conta da pessoa (ver 4.50.0). Nunca no repositório.
- A programação fica em `vops_prog_v1`, só no aparelho, por 7 dias. Não contém passageiros.
- Voo assumido guarda `orig.num`; é por ele que continua ligado à programação depois do manifesto.
- Juntar manifesto nunca apaga check-in, no-show, carros ou passageiros; diferenças viram avisos e dá para cancelar.
- Novo registro de empresa encerra o anterior na véspera; voos antigos mantêm quem atendia na época.
- **A informação que a pessoa escreveu é soberana** (regra do dono, 4.81.0): empresa, cargo e telefone editados valem em todo manifesto ou lista lida depois, de qualquer data. O SISPAT costuma vir desatualizado; a empresa certa é a que o passageiro diz no check-in. Só outra edição troca. A pessoa é reconhecida por nome + 5 últimos do documento.

## Endereços do Teams / SharePoint no código
Não há link de conversa ou canal do Teams (`teams.microsoft.com`) no repositório.

Os endereços ficam em `TARGETS` (`v-drops.js`) e `MODEC_TARGETS` (`assistant/vops-assistant.user.js`), que precisam ser iguais; `VDrops.formUrl(unidade)` monta o link. Vieram do programa Python antigo do dono do projeto, menos o da MV23.

- MV23: o programa antigo abria o formulário da MV22. Aqui o endereço é o da MV23.
- MV22: sem código da lista (ListId). Só é reconhecida pelo caminho `Lists/Status de Voos/NewForm.aspx`.
- As demais usam `_layouts/15/listform.aspx` com o ListId. O `RootFolder` do programa antigo vinha cortado em várias e foi deixado de fora.
- Em 2026-12-31, sem login, os 15 sites existiam. Os formulários em si não foram abertos.
- Assistant 0.3.10: continua conferindo o endereço depois de aberto, aceita a página da lista onde o caminho é conhecido e o código informado pela própria página. Se houver dados esperando e a página não for reconhecida, mostra um aviso com diagnóstico.
- Não deduzir endereço de unidade nova pelo padrão das outras.

## Testes
`node tests/programacao-4_37_0.test.js` e `node tests/dashboard-4_35_6.test.js`. Os testes `.py` usam `python3 tests/x.test.py <pasta> [porta]`.
Validado só no Chromium. Edge, Firefox, Safari e celulares reais não foram testados.

## Contas (4.39.0)

- Administradores extras: documento `/admins/{e-mail}` criado no console do Firebase. O e-mail não vai para o código. Exige publicar `firestore.rules`.
- Voos, passageiros, perfil, avisos e chave da equipe ficam separados por conta no mesmo aparelho. Desde a 4.50.0, também destinos digitados, equipe das unidades, aeroportos incluídos, link do Offvoos e chaves REDEMET/AISWEB. Só a programação do aeroporto é do aparelho.
- "Sair" guarda a cópia da conta no aparelho; "Sair e apagar deste aparelho" remove tudo e só aparece quando não há nada pendente.

## Offvoos para a equipe (4.41.0)

- `/offvoos/ajuste` liga e desliga (só administrador, desligado de início). `/offvoos/{ICAO}` guarda a leitura mais nova de cada aeroporto. Exige publicar `firestore.rules`.
- Só recebe quem está em `/equipe` ou é administrador. O link e a chave do script nunca vão para a equipe.

## Contas, castigo e mensalidade (4.42.0)

- Tela `vops-contas.js`, só para administradores: quem já entrou, quem está online, bloqueio e etiqueta de mensalidade. Exige publicar `firestore.rules`.
- `/contas/{uid}`: cartão que cada conta grava ao abrir o app, com um sinal a cada 2 minutos de tela aberta. Online = sinal há menos de 5 minutos.
- `/acesso/{uid}`: `liberado`, `castigo` (com `ate`) ou `banido`. Vale nas regras: a conta bloqueada não lê nem grava nada na nuvem. O castigo acaba sozinho. Ninguém bloqueia a si mesmo, a conta principal ou outro administrador.
- `/equipe/{e-mail}`: administradores incluem e tiram pela tela Contas, sem o console.
- `/config/acesso.aprovar`: ligado, conta nova espera liberação. Desligado de início.
- `/mensalidade/{uid}`: `pago` (até o dia 9), `isento` ou `aberto`. A pessoa não vê e nada é bloqueado sozinho.
- Limites: o site é público e o que já está salvo no aparelho não some do disco. A chave da equipe (Apps Script) não passa pelo Firebase: se a pessoa a conhece, é preciso trocar a chave.

## Empresa, uso e erros (4.43.0)

- Tela Contas com três partes: Contas, Uso e Erros. Só administradores. Exige publicar `firestore.rules`.
- `/etiquetas/{uid}`: empresa da pessoa e quem paga (`pessoa` ou `empresa`). A mensalidade da empresa fica em `/mensalidade/emp-{código}`. Nada é bloqueado sozinho.
- `/uso/{uid}_{aparelho}_{dia}`: resumo gravado pela própria conta (`vops-uso.js`), no máximo a cada 2 minutos e só quando muda: telas abertas, voos assumidos, aparelho, navegador, versões e até 40 erros agrupados.
- Não vai para `/uso`: nome, telefone ou documento de passageiro, texto entre aspas, links completos e chaves. `limpa()` faz a limpeza por padrões; ao mexer nela, rode `tests/uso-4_43_0.test.js`.
- Desde a 4.69.0, o aviso "O que o administrador vê" saiu, por decisão do dono. Fica uma linha na tela de entrada: uso, voos assumidos e erros. Se o resumo passar a levar mais do que isso, a linha tem de mudar junto. Não escrever ali que ninguém vê os voos.
- O que passa de 30 dias é apagado quando um administrador abre Uso ou Erros.

## Leitura de manifestos (4.43.2)

- Equinor e TotalEnergies: uma linha por passageiro, separada pela numeração. Aceita CPF, CPF mascarado, passaporte ou documento vazio.
- Petrobras: ida ou retorno vem do trecho em que a linha está, não da metade da lista. Aceita passaporte.
- Número pulado ou ilegível vira aviso. Passageiros de outra unidade no mesmo voo ficam fora e são contados no aviso.
- Amostras com nomes fictícios: `tests/manifestos/s12` a `s14`.

### Cópia feita no Drive e no Xodo (4.77.0)
- `arruma()` limpa a cópia antes de ler: espaço inseparável, tabulação, acento separado, linha de passageiro quebrada no meio e texto sem quebra de linha. Só em manifesto da Petrobras, Equinor e TotalEnergies.
- A lista de passageiros termina em "Total (Pax + Lug)": os itens de carga do fim do PDF não viram mais passageiros.
- `eqCol()` / `colSec()`: cópia em colunas (Xodo). Liga nome, empresa e documento pela ordem, só quando a quantidade bate; senão deixa em branco e avisa. Nome colado no seguinte é separado por `PRENOMES`, com aviso quando é palpite.
- Com escala, na cópia em colunas: Ida = quem chega à unidade e não segue; Retorno = quem sai dela e não estava a bordo.
- Dois manifestos no texto colado: pergunta qual ler, como já fazia no PDF.
- Amostras com nomes fictícios: `s15` a `s21`; teste `tests/manifestos-copiados-4_77_0.test.py`.

## Painel de voos da Petrobras (4.44.0)

- Complemento do Offvoos, por decisão do Caio: confere e acrescenta, nunca troca um dado do Offvoos. Só por copiar e colar (aba Partidas), na mesma janela do Offvoos. Fica no aparelho, na chave `vops_ptbr_v1`.
- Voo é o mesmo pelo número de atendimento. São comparados horário, situação fora da programação, companhia, modelo e destino. O texto copiado não traz prefixo nem motivo de transferência.
- Voo que só existe no painel entra na lista com a marca "Petrobras" e pode ser assumido; quando aparece no Offvoos, vale o do Offvoos.
- A aba Chegadas tem o mesmo desenho e é recusada quando os horários não batem com o que já está salvo. Sem nada salvo antes, não dá para perceber.

## PDF pelo menu Compartilhar (4.47.0)

- Android: `share_target` no manifest. O `sw.js` recebe o POST em `./compartilhar`, guarda o PDF na caixa `vops-compartilhado` e abre `?compartilhado=1`; o `index.html` abre o Novo voo, usa o `pdfImport()` de sempre e apaga a caixa. Exige o app instalado pelo Chrome (ou Samsung Internet). O Firefox não oferece isso.
- O POST nunca deve sair do aparelho: quem responde é o service worker. Não trocar o `action` sem trocar o `sw.js`.
- iPhone: o Safari não aceita `share_target`. Um atalho do app Atalhos copia o PDF em Base64 e abre `?compartilhado=copiado`; um toque em "Usar o PDF copiado" lê. Colar esse texto no campo 1 também funciona. Não testado em iPhone real.
- Instalação (4.71.0): em `share_target`, `accept` leva só `application/pdf`, nunca a extensão `.pdf`: o Samsung Internet respondeu "falha ao baixar" com ela, e o fórum do Discourse, que também usa extensões, tem a mesma falha. Causa provável, a confirmar no aparelho. `manifest-pc.webmanifest` (Windows e Mac) tem o "Abrir com"; `instalar.html` usa `manifest-simples.webmanifest`, sem nada disso, como plano B. Mudança em nome, ícone ou cor vale nos três.
- PC (4.64.0): `file_handlers` põe o V-OPS no "Abrir com" de PDFs, com o app instalado em navegador Chromium que aceite. Sem instalar, arrastar o PDF para o Novo voo.
- O Assistant (Tampermonkey) não roda no Chrome do Android: o voo criado lá segue pela conta Google e o V-Drops é feito no Firefox.

## Situação do link do Offvoos (4.53.0)

- O cartão "Offvoos automático" diz se o link está certo, falhando ou ausente, e qual aeroporto falha. Regra em `VOPSProgramacao.situacaoOffvoos`; só lê o que o script já guardou, sem abrir o Offvoos.
- Falha: link recusado, script sem resposta, leitura parada há mais de 30 min entre 5h30 e 20h, ou recusa do Offvoos. À noite, ficar sem leitura é normal.
- Com o app aberto, confere a cada 10 min e avisa o administrador na segunda falha seguida, uma vez por dia para cada motivo. Com o app fechado não há aviso.

## Perfil com capa, foto e etiquetas (4.74.0)

- `vops-perfil.js`: cartão de perfil (capa, foto, nome, e-mail, cargo, voos de hoje). Usado em "Sua conta" e no perfil que o administrador abre tocando no nome, no menu lateral ou em Contas.
- O nome no topo e em Contas é o de preposto. Cada conta grava o próprio em `/contas/{uid}.nome`; quem ainda não abriu a 4.74.0 segue com o nome do e-mail. Nome só sugerido (conta nova num aparelho usado) não sobe: `VOPSPreposto.daConta()`.
- `/perfis/{uid}`: foto (JPEG 256 x 256), capa (JPEG 900 x 260 ou o nome de um desenho de `CAPAS`), cargo e endereço da foto do e-mail. Cada conta grava só o próprio; administradores leem. Exige as regras 4.74.0; sem elas o resto funciona e a troca de imagem avisa.
- Antes de salvar (4.79.0), a pessoa ajusta a imagem: arrastar, zoom pela barra, roda do mouse ou dois dedos (`ajusta`). A capa tem sempre a proporção 900 x 260, então o que ela vê no ajuste é o que aparece em qualquer aparelho.
- Badge ADM e "Desenvolvido pela @frostyvex" (4.82.0) só no perfil de administrador: conta principal ou `/admins`, que só o console muda. Cargo ou nome "ADM" digitado não gera a badge.
- Imagem de outra conta só entra na tela por `fotoOk`, `googleOk` e `capa`.
- No perfil, cada etiqueta abre a janela que já existia e volta ao perfil. Conta bloqueada tem "Pagou, e liberar o acesso". Testes: `perfil-4_74_0` (js e py) e `regras-4_74_0.emulador.js`.

## Versão das regras do Firebase (4.46.0)

- Configurações mostra, só para administrador, se as regras publicadas são as do repositório, com botão para copiar. Ao mudar `firestore.rules`, troque a versão na primeira linha e em `match /regras/{versao}`.
- Conferir de fora, sem conta: abrir `https://firestore.googleapis.com/v1/projects/v-ops-8aa9f/databases/(default)/documents/regras/VERSAO`. Resposta 404 = publicada; 403 = não publicada.

## Primeiro acesso por empresa e equipe (4.45.0)

- `vops-empresas.js`. Depois da conta Google, a pessoa informa nome, empresa, uma ou mais equipes e a senha da planilha da empresa. Só aparece de novo se faltar algo (desde a 4.50.0, aparelho novo não pede nada se a conta já tem tudo). Exige publicar `firestore.rules`.
- `/empresas/{código}`: nome, equipes (com "usa V-Drops") e link do script. Qualquer conta que entra lê; só administrador grava, na aba Empresas da tela Contas. A Locatrans existe no código e usa `SYNC_URL` enquanto não tiver link próprio.
- A senha é a `CHAVE` do `apps-script.gs` da planilha de cada empresa. Fica em `loc6_key` e na conta da pessoa; `vops_chave_emp` diz de qual empresa ela é. Ao trocar de empresa, a fila vai para a planilha antiga e a senha é solta.
- Empresa nova: planilha nova, `apps-script.gs` colado sem mudança, `CHAVE` própria, implantar e colar o link na aba Empresas.
- `/vinculos/{uid}`: empresa e equipes de cada pessoa. Vale a mudança mais nova, dela ou do administrador. Só organiza a tela; não dá acesso a dados.
- V-Drops, Assistant e o passo do Tampermonkey só aparecem para equipe marcada com V-Drops.
- Cadastro de passageiros na nuvem: `/pax` é da Locatrans; o das outras fica em `/empresas/{código}/pax`. Quem decide é o campo `emp` de `/equipe/{e-mail}`, gravado só pelo administrador; sem o campo, é Locatrans.

## Dados da pessoa na conta (4.50.0)

Tudo em `/users/{uid}/meta`, que só a própria conta lê pelas regras. Não muda `firestore.rules`.
- `preposto`: nome, função, empresa e aeroporto. Vale o último salvo; chega na hora aos aparelhos abertos. Aparelho que nunca leu a conta lê antes de gravar.
- `ajustes`: destinos digitados, analista e planner por unidade, aeroportos incluídos. Listas se somam.
- `senhas`: senha da planilha (só sobe depois que a planilha aceita), link do Offvoos, chaves REDEMET/AISWEB. O dono do projeto no Firebase consegue ver pelo console; outros usuários e administradores do app, não.
- Continuam do aparelho: tema, tamanho da interface, cartões abertos ou fechados, lembretes adiados e programação do aeroporto.
- Corrigido: a lista `loc6_cd` era confundida com um voo e podia aparecer em outro aparelho como "Voo sem dados". O documento antigo `voos/cd` é lido uma vez como destinos e ignorado na lista.

## Offvoos colado no aeroporto certo (4.49.0)

- Cada voo vai para o aeroporto escrito nele ("Maricá → "). Serve a página de um aeroporto ou a de todos os voos (`/voos`, onze bases). Aeroporto que não está no V-OPS fica fora, e a mensagem diz quantos foram.
- Sem origem no voo e sem "PARTINDO DE" na página, o app pergunta de qual aeroporto é. Não supõe mais o aeroporto aberto na tela.
- Voo com o selo 🆕 era perdido sem aviso e agora é lido. "Mudança de base" (só a aeronave viaja) não entra na lista nem conta como não lido.
- O script `apps-script-offvoos.gs` já lia cada aeroporto na própria página; conferido com as seis páginas reais em 2026-12-31.

## Todos os aeroportos juntos (4.51.0)
- Primeira opção do seletor do Dashboard. Fica em `vops_dash_todos`, só no aparelho; o aeroporto escolhido antes continua em `vops_aero_sel`.
- Cada voo mostra de qual aeroporto sai. Busca, operadora, "Meus voos", assumir e painel da Petrobras funcionam igual. A aeronave é comparada só com os voos do mesmo aeroporto.
- A hora do Offvoos é a da leitura mais antiga. Aeroporto sem programação carregada aparece pelo nome, para ninguém achar que não há voos.
- METAR, TAF e NOTAM completos só na tela de um aeroporto. Em "Todos" aparece um resumo por aeroporto.
- Com o link do script ou com a equipe ligada, os outros aeroportos são lidos no máximo a cada 10 minutos.

## Tempo geral sem METAR (4.52.0)
- `vops-tempo.js`. O cartão do topo do Dashboard mostra a previsão da MET Norway quando não há METAR válido, e em "Todos os aeroportos". METAR válido sempre toma o lugar.
- É previsão de modelo, não observação. A tela diz "não é METAR" e nada do resto do app usa esse dado.
- Fonte: https://docs.api.met.no/doc/TermsOfService . Uso comercial permitido, com crédito (CC BY 4.0). O limite é de 20 consultas por segundo somando todo mundo; cada aparelho respeita o `Expires`. Se o uso crescer muito, os termos pedem um servidor no meio.
- O Open-Meteo grátis foi descartado: não aceita aplicativo com assinatura.
- Lugar: o do aeroporto aberto. Com permissão, a região da pessoa arredondada a 0,1 grau, em `vops_tempo_reg`, separada por conta. Como o navegador consulta direto, a MET Norway vê o IP e o ponto arredondado.

## Conforto visual (4.54.0)

- Regras novas num bloco só, no fim do `<style>` do `index.html` ("4.54.0 · conforto visual"). Mexer ali primeiro. Base: texto de 14px ou mais (exceto menus do celular e faixa do voo), botão de 40px ou mais, contorno de campo com contraste de 3:1 (`--bi`), texto com 4,5:1.
- Ícone só quando diz algo: `decBtn` não põe mais a seta genérica. Ícones novos: `i-grid`, `i-ship`, `i-bug`, `i-send`, `i-up`.
- O botão flutuante do V-Drops não existe mais. No lugar, "Formulário do Teams" na linha da data do voo (`.vinf`), que funciona também com o voo finalizado.
- Celular: cabeçalho em duas linhas, menu de baixo com uma palavra por botão, "Mais" em duas colunas. `abrirMais()` remonta a folha, porque o sininho usa a mesma (antes, "Mais" abria os avisos depois de abrir o sininho).
- Início, menu lateral e Configurações em blocos com título. Unidades em linhas que abrem. Um só seletor Modec | Locatrans (`.segd`).
- V-Drops e colar imagem seguem o modo claro ou escuro; campos com nome legível (`ROTULO` em `v-drops.js`). Os nomes técnicos enviados ao Assistant não mudaram.
- Teste: `tests/visual-4_54_0.test.py`. Só Chromium; Safari, Firefox e aparelho real dependem de teste manual.

## Fechar tocando fora (4.55.0)

- Um só lugar no `index.html` fecha qualquer janela quando a pessoa toca fora da caixa. Usa o botão Fechar ou Cancelar da própria janela.
- Não fecha se algo foi digitado ou marcado e se perderia: mostra um aviso. No V-Drops não há essa trava, porque lá nada é digitado.
- Janela nova: classe `vops-ov` ou atributo `data-fora`. As telas de entrada e de preposto não fecham assim, de propósito.
- Na escolha entre duas versões de um voo, tocar fora não decide nada; o aviso continua na tela.
- Teste: `tests/fechar-fora-4_55_0.test.py`.

## Preenchimento do formulário do Teams (4.55.1 · V-Drops 0.1.11 · Assistant 0.3.11)

- Malote, no-show, material e transferido são obrigatórios: sem resposta no voo, o V-Drops pergunta e não envia. "Não" manda "Não se aplica." na descrição; "Sim" sem descrição também é perguntado. As respostas valem só para o envio, não mudam o voo.
- Observações vazias vão como "Não se aplica." e podem ser editadas no V-Drops.
- BAC, MV20, MV22, MV23, MV24, MV26, MV27 e MV30 abrem pela página da lista. As outras sete abrem pelo código da lista, porque o caminho da página não está confirmado; o Assistant reconhece os dois jeitos em todas.
- Preposto: o Assistant entra e sai do campo mesmo sem sugestão na lista de pessoas, e avisa para conferir o nome nesse caso.
- 4.55.2 · Assistant 0.3.12: o formulário só guarda o texto quando se entra no campo e sai dele. O Assistant faz esse gesto em todos os campos de texto, de novo depois da imagem e na conferência final. Se a pessoa tocar em Salvar e o aviso ainda aparecer em campo preenchido, ele confirma o campo e pede para tocar em Salvar outra vez. Ele nunca salva.
- Teste real do Caio na MV23 (Assistant 0.3.11, tablet): preencheu, anexou a imagem e salvou, com aviso de campo em branco nos textos. A correção da 0.3.12 só foi testada em página simulada no Chromium.

## Arte de desembarque v3 (4.56.0)
- `desembarque-imagem.js`: largura fixa de 1200, altura conforme os carros (não é mais quadrada); PNG sai com o dobro da resolução e o PDF segue a proporção.
- Todo texto é medido antes (`textWidth`, `fitSize`, `fitBlock`). Nomes têm um tamanho só na arte, de 34 a 28; abaixo disso quebram em duas linhas. Destino quebra dentro da caixa.
- Linhas novas: `serviceLine` (atendimento, data, tipo, saída prevista) e `subtitle` (unidade), montadas em `vopsVisualLinhas` e editáveis no editor.
- Quem está sem OS aparece na faixa amarela e entra no total, com a contagem ao lado.
- Teste: `tests/desembarque-arte-v3.test.js`.

## Imagem do desembarque guardada (4.62.0)
- `S.dImg` no voo: assinatura dos dados (`s`), hora em que gerou (`g`), copiou (`c`), salvou (`v`) e enviou ao V-Drops (`e`). Vai para a conta junto com o voo.
- A imagem em si não é guardada: ao reabrir o voo, neste ou em outro aparelho, `vopsImgVolta` a refaz dos mesmos dados.
- Dados mudaram depois: a imagem some e um aviso diz que ela está desatualizada, inclusive a cópia já mandada.
- Gerar recolhe a edição. O cartão inteiro também recolhe.
- Teste: `tests/desembarque-guardada-4_62_0.test.py`.

## Sincronização dos voos e monitor (4.58.0)

- Causa dos avisos falsos de "voo alterado em dois aparelhos": o Firestore devolve os campos em ordem alfabética e o app comparava o texto cru. Voos idênticos pareciam diferentes, e cada aparelho reenviava os voos a cada 15 s. Comparar sempre com `assina` (conteúdo) ou `parecidos` (ignora campo vazio e hora de finalizar), nunca com `hash` direto.
- `loc6u_{uid}_h` guarda a assinatura da última versão igual nos dois lados. Só um lado mudou: vale ele, sem perguntar. Os dois mudaram: principal + cópia e a pergunta, com a lista do que é diferente (`difs`).
- A aba aberta (`TELA`) não é dado do voo: não é enviada e não muda quando chega algo da nuvem.
- Cópia idêntica ao principal, no aparelho e na nuvem, sai sozinha (`juntaCopias`).
- Frequência: mudança sobe em 900 ms e ao sair do app; o que falhou é tentado a cada 15 s; conferência completa a cada 1 min no iPhone e iPad e 15 min no Android e no computador. Sem nada pendente, os 15 s não usam a internet.
- Ao sair do app, o campo que está sendo digitado é salvo (`guardaDigitando`).
- Monitor: contagens por aparelho e dia dentro de `telas` em `/uso` (chaves `s…`), sem regra nova do Firestore. Em Contas, Uso: soma e média por iPhone, Android e computador; período de 30 dias, que é o tempo que os resumos ficam guardados. Não guarda texto, nome nem voo.
- Testes: `tests/sync-4_58_0.test.js` e `tests/sync-4_58_0.test.py`. Só Chromium; iPhone e Android reais dependem de teste manual.

## Emojis do texto de desembarque (4.68.0)

- `vops-texto.js`: cada pessoa escolhe os emojis de carro, passageiro, destino e finalizado em Configurações, Você, ou em "Trocar emojis" no próprio texto. Só muda o texto; a imagem não usa emojis.
- Fica em `vops_texto` e na conta, em `/users/{uid}/meta/ajustes` (`texto`, com a hora em `em`): vale a escolha mais nova. Não muda `firestore.rules`.
- `VOPSTexto.montar()` é o único lugar que escreve o texto automático. Para continuar legível ao colar de volta: a palavra "Carro" nunca sai, o destino fecha cada carro, nome e destino nunca usam o mesmo emoji, e destino sem emoji vira "Destino: ...". Quem lê é `parseManual` (`desembarque-imagem.js`).
- Primeira linha: "Voo MV20 Santos Aeronave PR-XXX completou a missão e pousou no Aerojac aprox às HH:MM" (frase definida pelo dono do projeto).
- Desembarque colado (4.78.0): o painel "texto manual" mostra "Como foi colado" ou "No meu padrão" (`rpManualMeu`, a partir da mesma leitura da imagem). A preferência fica em `vops_texto.colado` e na conta; quem já escolheu emojis começa no próprio padrão. Linha não entendida, falta de destino, de matrícula ou de horário viram aviso. O texto original (`S.rpManualTx`) nunca é alterado.
- Teste: `tests/texto-emojis.test.py`.

## Blocos que recolhem (4.59.0)

- `bloco(chave, título, resumo, conteúdo, aberto)` no `index.html` desenha qualquer bloco que recolhe. O resumo aparece no bloco fechado. Se falta algo (vermelho), aparece também aberto.
- Onde: Status (todos os blocos, planilha já começa fechada), Desembarque (decolagem, pouso, OS, previsão colada e cada carro), Locatrans, retorno do Check-in, listas de voos do dia e as partes das Configurações.
- `cpyB(chave, texto)` copia, recolhe e anota a hora no voo (`S.cop`). Só anota quando a cópia deu certo. Se o texto mudar depois, o resumo diz "Mudou depois de copiar".
- Aberto ou fechado fica em `vops_blk`, só no aparelho, por voo. Abrir e fechar não altera o voo nem sincroniza.
- A colagem da OS e os dados da Locatrans recolhem sozinhos depois de lidos. Com erro ou dado faltando, continuam abertos.
- O bloco "Imagem do desembarque" é tratado à parte e não usa `bloco`.
- Teste: `tests/recolher-4_59_0.test.py`.

## Faixa do voo, nome da unidade e mais blocos que recolhem (4.63.0)

- Faixa do voo (`#fb`): abaixo de 1024px os blocos dividem a largura toda com espaço igual, e `fbar` escolhe a maior letra que cabe (11 a 18px no celular, até 20px no tablet). No computador continua centralizada.
- `unNome(código)` e `tituloVoo(título)`: na tela, a unidade é sempre "MV27 Caraguatatuba". Bacalhau fica só "Bacalhau". A nuvem gravava o código e o aparelho gravava o nome; o dado salvo não muda, só a exibição. Mensagens, Teams e planilha não usam essas funções.
- Os avisos diziam "FPCA"; agora dizem "MV27 Caraguatatuba".
- `grupo(chave, título, conteúdo, aberto)`: recolhe um grupo sem cartão. Usado no Início, no Manual, nos dias de Meus voos e Próximos. Em Meus voos, dias antigos começam fechados; na busca, tudo aparece.
- Meus voos: "Copiar todos os voos do dia" fica em cada dia, antes dos voos (`planDia`), e copia só os voos daquele dia. Some durante a busca.
- Check-in: a lista da Ida recolhe, e a "lista curta" esconde Editar, Copiar e Tirar (`@pax`, por aparelho).
- Dashboard: alertas, condição do aeroporto, aeroportos e comunicação rápida usam `rec()`.
- Tablet em pé (768 a 899px): o botão de tema mostra só o ícone, para não cobrir o relógio.
- Teste: `tests/faixa-nome-4_63_0.test.py`.

## Voo sem desembarque MODEC (4.62.0)
- `S.desModec` = `sim` ou `nao`; ausente se ninguém respondeu. Ler por `window.vopsDesembarque(voo)`: `transferido`, `nao`, `sim` ou vazio. Voo antigo com carro, OS lida ou relatório colado conta como `sim`.
- No Não, a aba mostra só a pergunta, o pouso, a arte própria (`noDisembark`) e o texto. Carros e edição continuam guardados. A situação da imagem do Não fica em `S.dImg.n`.
- A imagem do Não não é oferecida ao V-Drops: no formulário vai só a observação.
- Locatrans tem pergunta própria: `S.desLoc`, lida por `window.vopsDesembarqueLoc(voo)`. Sem resposta vale `nao`, a menos que já haja dados da Locatrans no voo. Não vira pendência.
- Teste: `tests/desembarque-sem-4_62_0.test.py`.

## Transferido e sem desembarque no formulário do Teams (4.61.0 · V-Drops 0.1.12 · Assistant 0.3.13)

- Transferido sai do voo: transferência usada (`S.tr`) = Sim; desembarque feito ou dispensado (`S.desModec` ou carro/relatório, via `window.vopsDesembarque`) = Não. Os dois sinais juntos, ou nenhum: o V-Drops pergunta.
- O que a pessoa responde no V-Drops fica no voo, em `S.vd`, e vale mais que o automático. Ligar ou desfazer a transferência apaga só a resposta antiga sobre isso.
- Transferido: Desembarque e Observações falam do retorno ao hotel no anexo, com aviso se a imagem ainda não foi enviada. Sem desembarque: os dois campos levam a frase, e o Assistant não oferece imagem.
- Os botões "Limpar dados recebidos" e "Ocultar" ficam fixos embaixo da janela do Assistant.

## Link do Offvoos automático em dois campos (4.65.0)
- `ScriptApp.getService().getUrl()`, usado pelo antigo `meuLink`, às vezes devolve um endereço que não abre quando é executado pelo editor do Google. O script agora mostra só a chave (`instalar` ou `minhaChave`), e o URL vem da tela Implantar.
- O cartão tem um campo para o URL e outro para a chave. O link inteiro, com `?k=`, continua aceito. O que fica salvo não mudou (`vops_offvoos_link`).

## Leitura do desembarque pronto, nos formatos da equipe (4.66.0)
- `parseManual` (desembarque-imagem.js) lê destino antes ou depois dos nomes, entre parênteses ou após um traço; vários destinos no mesmo carro; nomes com marcador, qualquer emoji ou nada; Uber, táxi e van; e relatório sem carro. "Dispensou" vira situação do passageiro, não destino.
- O que não foi entendido volta em `unread`. `rpManualResumo` mostra, abaixo do texto colado, quantos carros e passageiros foram lidos e o que falta conferir, inclusive aeronave diferente da do voo.
- Texto que diz que não houve logística muda a resposta do desembarque MODEC para Não, com Desfazer. No modo livre, gera a arte do Não direto.
- Texto de retorno ao hotel é lido, mas não gera a arte, que fala em pouso.
- GIG, SDU, NR e Novo Rio viram o nome do cadastro (`rpDest`). Outros destinos ficam como foram escritos.

## Ver a imagem do desembarque no V-Drops e no formulário (4.67.0 · V-Drops 0.1.13 · Assistant 0.3.14)
- O V-Drops mostra a imagem do voo num bloco que recolhe, com hora de envio, prazo e toque para ampliar. Ao abrir, ele pergunta ao Assistant (`vops-assistant-get-image`) e mostra a imagem que está mesmo guardada, só se for do voo aberto.
- No formulário, o painel do Assistant mostra a imagem que está esperando e, depois de anexar, lê de volta o arquivo do campo de anexos e mostra esse arquivo. Desenha em canvas, sem depender de endereço de imagem.
- Depois de anexar, a imagem continua sendo apagada do Assistant; fica só o voo e a hora (`vops-assistant-live-image-done-v1`, vale 12 horas) para o V-Drops dizer que já foi anexada.
- Anexada não quer dizer salva: quem salva é a pessoa.
- Teste: `tests/vdrops-ver-imagem-4_67_0.test.py` (app e formulário falsos, sem rede).

## Atualizar o Offvoos na hora (4.70.0)
- Botão dentro do quadrinho do Offvoos no Dashboard, só em aparelho com o link do script. Chama o script com `agora=1`; em "Todos os aeroportos", um de cada vez.
- O script lê a página na hora se a última leitura ou tentativa daquele aeroporto tiver 3 minutos ou mais, que é o ritmo em que o Offvoos diz se atualizar. Antes disso, devolve a leitura guardada. A pausa de 1 hora depois de uma recusa continua valendo.
- Com o script antigo no Google, o botão só busca a última leitura e avisa. `naHora: true` na resposta diz que o script é o novo.
- O botão de colar, que se chamava "Atualizar", agora é "Colar".
- Corrigido: com os blocos que recolhem abertos (4.59.0 em diante), o Dashboard recebia a leitura nova mas não redesenhava sozinho.
- `tests/_apoio.py`: o bloqueio de internet não funcionava em máquina com proxy próprio; agora usa um proxy que não existe.

## 4.111.0 · Relógios UTC e Brasília no cabeçalho
- Hora de agora em UTC e em Brasília, com segundos, lado a lado no cabeçalho de todas as telas (`horas`, `#vhoras`), para comparar com o Flightradar24 e o FlightAware. Certa mesmo se o aparelho estiver em outro fuso. Até 929px, linha própria; acima, na linha dos botões. A hora sem segundos saiu de perto da data. Na 4.110.0 ficava no Dashboard. Teste: `tests/relogio-utc-4_111_0.test.py`.
- Offvoos: o site só mostra de 7 dias atrás até amanhã; data mais antiga no endereço cai no primeiro dia disponível (visto em 01/01/2027).

## 4.109.0 · Aviso de aeroporto fora do costume
- `m.sai` (ICAO) é de onde o voo sai: vem da programação ao assumir, do manifesto (`VOPSProgramacao.saidaDe`) ou da escolha da pessoa (`m.saiM`, que vale mais). Sem ele, procura o voo na programação guardada e, por último, usa o aeroporto do perfil como palpite (`VOPSCadastro.aeroVoo`).
- Se não é um dos aeroportos de costume da unidade, Check-in, Status, Desembarque e Dashboard avisam para conferir o tempo de voo. Some com "Está certo" (`m.saiOk`) ou ao escrever o tempo.
- `m.tv` é o tempo só daquele voo. `tvoo()` decide o tempo da previsão: o escrito; MV31, MV32 e MV33 saindo do Aerojac usam o antigo (`UN_OFF`); senão, `UN`.
- Testes: `tests/aviso-aeroporto-4_109_0.test.js` e `.test.py`.

## 4.94.0 · Um botão só no formulário do Teams

- V-Drops 0.3.18: "Preencher campos e anexar imagem" faz os dois num toque (pedido do Caio). Sem desembarque MODEC, o botão é só "Preencher campos".
- Nunca põe um segundo anexo sozinho: se o formulário já tem um, avisa. "Anexar imagem recebida do V-Drops" só aparece quando a imagem ficou de fora (falha, anexo já existente ou imagem que chegou depois).
- iPhone pelo ícone da tela de início: a Petrobras e os scripts não mostram mais passos de instalação, e sim "Abrir no Safari" (`VOPSInstalar.safari`, endereço `x-safari-https:`; falta conferir no aparelho).
- Testes: `tests/scripts-iphone-4_93_0.test.py`, `tests/vdrops-ver-imagem-4_67_0.test.py` e `tests/vdrops-teclado-4_88_0.test.py`.

## 4.93.0 · Scripts no iPhone
- Conexões explica a instalação pelo Userscripts (extensão no Safari, página de código, ícone ao lado do endereço). Pelo ícone da tela de início, manda abrir no Safari, porque ali o iPhone não roda scripts.
- O Userscripts roda o código com `Function()`, como a casca, e só entrega `GM.*`. Teste imitado no Chromium: `tests/scripts-iphone-4_93_0.test.py`.

## 4.112.0 · Minha folha (parte pessoal)
- Só a conta principal vê (`VOPSCloud.pessoal.pode`). Quem barra os outros é a regra de `/users/{uid}`; não precisa de regra nova.
- Horários em `/users/{uid}/meta/ponto-AAAA-MM`, um documento por mês; nome, link do script e primeiro mês em `meta/ponto-cfg`. Cópia no aparelho em `loc6u_{uid}_ponto`. Edições seguidas esperam 5 s e viram uma gravação; cada mês é lido no máximo a cada 5 min, sem escuta ligada.
- Dois aparelhos: junta campo a campo (`junta`). Horário trocado depois de já estar na nuvem guarda o anterior em `ant` (até 10).
- A hora registrada é sempre a de São Paulo. Intervalo não toca em notificação nenhuma.
- A foto de perfil abre a jornada na conta principal; nas outras continua abrindo a conta.
- Telegram: `apps-script-pessoal.gs`, script separado do Offvoos. O token fica só nas propriedades do script; número do grupo e dos tópicos nunca vão para este repositório. O script aceita só o dono, confere o login no Firestore, não repete item igual e edita o texto que mudou. Nada sai sem confirmar.
- O backup passou a levar a folha; restaurar só preenche dia vazio.
- Resumo do mês: uma mensagem por mês no grupo, que se atualiza a cada envio (`mes-AAAA-MM-n`). Formato igual ao que a dona já usava lá.
- PDF do manifesto lido no Novo voo: ao confirmar o voo, vai para o tópico de manifestos com unidade, hora e atendimento, se o envio sozinho estiver ligado. Só vai se a maioria dos passageiros do voo estiver no PDF. O arquivo fica na memória da página, não no aparelho.
- Testes: `tests/ponto-4_112_0.test.js` e `tests/ponto-4_112_0.test.py`. Falta conferir com o Telegram de verdade e em celular real.

## 4.108.1 · Painel da Petrobras à noite
- O V-OPS recusava Partidas como se fosse Chegadas quando o painel já mostrava os voos de amanhã: os transferidos guardam o número, e só eles coincidiam com a programação de hoje. `pareceChegadas` agora ignora o mesmo número visto num dia anterior.
- Visto no painel real: à noite, Chegadas mostra os voos de amanhã com a data de hoje. Por isso data do painel anterior à conhecida continua contando como Chegadas.

## 4.108.0 · Voo importado em dois aparelhos não pergunta qual fica
- `decide`: voo de dia passado, nunca sincronizado neste aparelho e diferente do da nuvem fica com o mais completo (`flightScore`); empate, o da nuvem. Voo de hoje, futuro ou já sincronizado continua perguntando. Teste: `tests/importado-4_108_0.test.js`.

## 4.107.0 · Atualização sozinha
- Ao entrar, o sw.js novo pergunta a versão a cada aba aberta do navegador; a que não responde é anterior à 4.107.0 e recarrega (`renovaAntigas`). Aparelho em que só há aba velha aberta muda quando o navegador conferir o sw.js (ao abrir o V-OPS, ou em até cerca de um dia).
- Daí em diante a página se atualiza sozinha (`autoAtualiza`, vops-pendencias.js): versão nova publicada, sem uso por 3 min ou 1 min fora da tela, sem janela aberta; volta para a mesma tela.
- Recarregar não sai da conta nem mexe na fila de envio. Teste: `tests/atualiza-sozinho-4_107_0.test.py`.

## 4.105.0 · Menos leituras e gravações no Firebase
- Voos: o aparelho guarda até quando já viu (`loc6u_{uid}_v`) e escuta só `upd >` esse momento menos 2 h. Lê todos na primeira vez, uma vez por semana e quando falta algum que já tinha vindo. Antes, cada abertura depois de 30 min parado lia todos os voos. `listVoos` tem de usar a mesma consulta da escuta: assim a conferência não gasta leitura. Na consulta parcial, `removed` não é exclusão.
- Mudanças seguidas no voo se juntam por 5 s numa gravação só; ao sair do app sobe na hora.
- Presença: a cada 10 min (era 2) e sem ler antes; "Online" vale 12 min. Resumo de uso: a cada 15 min (era 2).
- Memórias de passageiros: iguais às da nuvem, não lê nem grava (a planilha as regrava no aparelho a cada 2 min). A ordem da nuvem vale na junção.
- Offvoos: programação igual renova a cada 30 min, não a cada leitura.
- O relatório de diagnóstico mostra as gravações do dia neste aparelho, por tipo.
- Testes: `tests/gasto-4_105_0.test.js`; contagem real no emulador: `tests/gasto-4_105_0.emulador.js`.

## 4.104.0 · Pausa quando o limite grátis do Firebase acaba
- O Firestore grátis aceita 20 mil gravações por dia no projeto inteiro e zera à meia-noite da Califórnia. Recusa `resource-exhausted` liga a pausa (`cotaBateu`, guardada em `loc6u_cota`): nada mais é gravado, a fila fica no aparelho, e o topo, a conta e o sininho dizem quando volta. A leitura continua.
- Confere com uma gravação pequena em `meta/teste`: depois de 10 minutos, de hora em hora e logo após zerar. "Sincronizar agora" confere na hora. Voltou: envia tudo sozinho.
- Voos e presença são gravados por transação, não por `setDoc`: com o limite estourado o `setDoc` nunca responde e insiste sozinho. A fila interna de versões antigas sobe antes.
- Fila de envio: cada voo sai dela assim que sobe; uma volta nova não recomeça a fila enquanto a anterior anda. Preferências iguais às da nuvem não são regravadas.
- Travamento com o ano inteiro salvo (693 voos): `opPlanilhaRows` relia todos os voos uma vez para cada voo; a tela Status levava 5,5 s num computador rápido e agora abre em 20 ms. Leitura para listas e avisos passa por `vooLido` (só leitura; quem altera lê do aparelho). Meus voos monta o dia fechado só ao abrir, a busca mostra 60 por vez, e o cartão da conta só reconta quando um voo muda.
- Testes: `tests/limite-nuvem-4_104_0.test.js` e `.test.py`.

## 4.103.0 · MV31, MV32 e MV33 com o tempo do Offvoos
- `UN` passou a 1:46, 1:55 e 1:08, a pedido do Caio; `UN_OFF` guarda o aeroporto e o tempo antigo, e faz a tela avisar que é aproximado. O V-OPS não sabe de onde o voo sai: se for do Aerojac, o pouso é ajustado à mão. MV18 sai de São Tomé (nome do formulário do Teams dela).

## 4.102.0 · Erros do relatório de diagnóstico
- Imagem para o Teams: o Firefox do Android não copia imagem (só texto) nem compartilha arquivo. Nele o botão de copiar some, e Salvar imagem vira o principal (`semCopiaImg`).
- Offvoos da equipe: a cada abertura o app reenviava a leitura que já estava na nuvem, e as regras recusavam. Agora olha antes (`getOffvoos`) e não manda a mesma leitura duas vezes.
- Planilha da equipe: uma sincronização por vez (`syncNow` e `syncFaz`), só sai da fila o que foi enviado, desiste em 45 s e tenta de novo em 5 s ao voltar para o app.
- Diagnóstico: mostra o texto inteiro dos erros do Firebase, sem caminhos de conta; junta repetidos; não conta como erro a reconexão da nuvem, o pedido cortado por recarga ou segundo plano, nem o 404 da versão das regras.
- Testes: `tests/diagnostico-4_102_0.test.py` e `tests/offvoos-reenvio-4_102_0.test.js`.

## 4.101.0 · Tempo aproximado e Victory
- `TEMPO` em `vops-cadastro.js`: mediana de decolagem até pouso nos voos de destino único do Offvoos (25/12/2026 a 01/01/2027), só para unidades sem tempo em `UN`. A tela diz "aproximado". O campo `tempo` do registro vale mais. Não entra na previsão de pouso.
- Medição bate com `UN` em quase todas (até 8 min). Diferem: MV33 (2:50 no V-OPS, 1:08 saindo de São Tomé), MV31 (2:10 e 1:46, de Cabo Frio) e MV32 (2:10 e 1:55, de Maricá). `UN` não foi alterado.
- Victory entrou em "Já foram embora".

## 4.100.0 · Unidades recolhidas
- Dono do poço e empresa são blocos que recolhem e começam fechados; o aparelho lembra o que a pessoa abriu. A busca abre sozinha o que achar e, ao limpar, volta como estava.
- "Normalmente sai de": tabela `SAI`, da mesma rotina do Offvoos (São Tomé lá é SBST, aqui SBFS). O campo `base` do registro, editável pelo administrador, vale mais que a tabela. MV18 está sem aeroporto: não voou na janela.

## 4.99.0 · Todas as unidades do Offvoos
- `OFF` em `vops-cadastro.js`: unidades da rotina pública do Offvoos (nove semanas até 01/01/2027), menos as MODEC e SBM. As `P-NN` entram como Petrobras nos dois papéis; o resto aparece em "Outros, para classificar", sem dono presumido. Código novo na programação do aparelho entra lá sozinho (`VOPSProgramacao.vistos`).
- "Classificar várias": uma empresa para muitas unidades. Procurar por unidade ou empresa. Sugestão dos nomes já usados nos campos.
- `voo` (Regular ou Fretado) é opcional; vazio vale pelo dono do poço (`tipoVoo`). Não muda a sugestão do V-Drops.
- Registrar de novo com a mesma data corrige o registro daquele dia. Limite de relações: 600.
- Teste: `tests/unidades-outros-4_99_0.test.py`.

## 4.92.0 · Unidades por dono do poço
- A tela Unidades agrupa por dono do poço (Petrobras, Equinor, TotalEnergies, depois os outros em ordem alfabética) e, dentro, por empresa: MODEC e SBM pela operadora; nas demais, quem atende (`porDono` em `vops-cadastro.js`). Dono novo no cadastro vira grupo sozinho.
- Campo novo `logistica2`, a segunda opção de transporte terrestre: Locatrans na MODEC (padrão 3Marc). North Ocean fica com a MMS, a confirmar.
- Cadastro já salvo na nuvem sem esse campo é completado só na leitura (`completa`); o que o administrador registrou não muda. Aparelho com versão antiga que salvar o cadastro tira o campo, e a leitura o completa de novo com o valor inicial.
- Testes: `tests/unidades-por-dono-4_92_0.test.js` e `.test.py`.

## 4.90.0 · Scripts que se atualizam sozinhos
- V-Drops 0.3.16 e Petrobras 1.2.0 têm uma casca fixa e um núcleo. Ao abrir o V-OPS, a casca baixa o arquivo publicado e guarda o núcleo novo no gerenciador; o formulário e o painel rodam o mais novo. Ninguém toca em nada.
- Para publicar versão nova: mudar o miolo e os números (`@version`, `MINHA` e o do núcleo). Mudou `@match`, `@grant` ou a casca: aumentar `CASCA` nos dois; aí a pessoa precisa instalar de novo.
- O endereço é fixo no script, só vale no V-OPS, e código com erro de escrita é recusado. Se algo falhar, roda o que já tinha e aparece o aviso antigo.
- Quem tem o 0.3.15 ou anterior instala uma última vez. iPhone (Userscripts) e Chrome ainda sem teste real.
- Testes: `tests/script-sozinho-4_90_0.test.js` e `tests/manual/firefox-script-sozinho.py` (Firefox e Tampermonkey reais).

## 4.89.0 · Cabeçalho sem enfeite
- Saiu o "Operacional", que era texto fixo. No lugar fica o estado real: a sincronização da conta (`#vops-sync`) ou, sem rede, "Sem internet" (`#vnet`). A hora fica embaixo, em qualquer largura, e deixou de sumir no tablet.

## 4.87.0 · Atualizar script vai direto ao Tampermonkey no Firefox
- `vops-instalar.js` é o caminho único: pega o clique de qualquer `<a href="….user.js">` e o `VOPSInstalar.abrir(url)`. Nunca usar `window.open` nem `location` para um `.user.js`.
- Causa: com o Tampermonkey adormecido, o Firefox abre o código como página antes de ele reagir. Pelo ícone da tela inicial é pior: a tela do Tampermonkey nasce na janela normal do Firefox e a pessoa só vê o código.
- Agora a página do código nunca abre: o endereço da aba vira o do script por 150 ms e volta; o Tampermonkey percebe e abre a tela dele. O Firefox não deixa um site do ícone trocar de janela, então ali aparece o passo a passo.
- Testes: `tests/instalar-script-4_87_0.test.js` (regra e busca por caminhos antigos) e `tests/manual/firefox-tampermonkey.py` (Firefox e Tampermonkey reais, acordado e adormecido).

## 4.82.0 · Cabeçalho do tablet e página nova na hora
- `sw.js`: a página e os módulos sem `?v=` são conferidos com o site a cada abertura (`cache:'no-cache'`). Antes o navegador podia juntar página antiga com `versao.js` novo por até 10 minutos, e "Sobre" mostrava a versão nova sem as novidades.
- A partir de 768px o cabeçalho é uma grade de uma linha: Operacional em cima, Sincronizado embaixo, hora ao lado. Claro/escuro é só o ícone. Entre 768 e 899px a hora some.
- `cabTopo()` mede e reduz quando a letra está aumentada. Teste: `cabecalho-4_82_0.test.py`. Falta conferir no Firefox de verdade.

## 4.73.0 · Botão no painel da Petrobras
- `assistant/vops-painel-petrobras.user.js`: script à parte do Assistant (não mexe no formulário do Teams). Põe "Enviar ao V-OPS" no Painel de voos.
- Só lê quando a pessoa clica, e só a tabela de voos que já está na tela. Não consulta nem recarrega o site. A lista passa pelo armazenamento do gerenciador de scripts, sem internet, e vale por 15 minutos.
- Com o V-OPS aberto no mesmo navegador, ele recebe na hora e responde no painel. Fechado, recebe ao abrir.
- Ponte: elemento `#vops-painel-ptbr` (`data-envio`, `data-resposta`, `data-script`) em `vops-dashboard.js`. A leitura é a mesma do texto colado (`parsePetrobras`): confere e completa, nunca troca o Offvoos.
- A aba Chegadas é recusada. Instalar: Dashboard, Colar, "instale o botão do painel".
- Testado em Chromium com o gerenciador de scripts simulado; falta o Tampermonkey real.

## 4.76.0 · Botão Recarregar no cabeçalho
- `recarregar()` no `index.html`, ao lado do nome (no computador, no começo da barra). Baixa de novo a página e os módulos com `cache:'reload'`, porque o GitHub Pages deixa o navegador reaproveitar arquivos por 10 minutos, e só então recarrega.
- Volta para a mesma tela, sem a abertura, com o texto que estava digitado. Isso passa por `vops_volta` no `sessionStorage`, apagado na volta. Senhas não entram.
- Sem internet não recarrega. A conferência é um `HEAD`, que o `sw.js` não responde com a cópia.
- Testado só em Chromium (`recarregar-4_76_0.test.py`); falta Firefox no Android e Safari no iPhone de verdade.

## 4.75.0 · Painel da Petrobras também no celular
- Seta "Petrobras" no Dashboard: com o script, abre o painel; sem ele, mostra a instalação do aparelho (Tampermonkey no computador e no Firefox do Android; Userscripts no Safari do iPhone).
- No celular o site mostra uma versão sem o aeroporto e com parte dos voos; copiar e colar não serve. No toque em "Enviar", o script troca a marca `phone` por `desktop` no `body`, o próprio site busca a lista mais uma vez e desenha a tabela completa. Não desfaz, para o site não buscar de novo.
- iPhone não avisa mudanças no armazenamento: o V-OPS confere ao voltar para a tela. "Voltar ao V-OPS" fecha a aba do painel quando o V-OPS está em outra.
- Testado em Chromium imitando celular, com o painel real; falta Firefox no Android e Safari no iPhone de verdade.

## 4.81.0 · A edição da pessoa vale mais que o manifesto
- Já valia para o lápis do Check-in (`remember`/`applyPM`). Agora vale também: na tela Conferir, ao confirmar (`revE`/`revOk`); ao completar um voo com outro manifesto (`VOPSProgramacao.juntar`); na lista do rádio (`rrX`/`rrOk`).
- Apagar a empresa volta à do manifesto. Homônimo com outro documento não recebe a edição.
- `IDCFG`: `#pm`, `#key` e outros nomes de cadastro no link não servem como id de voo. Antes, colar um manifesto nesse link gravava por cima do cadastro.
- Teste: `tests/edicao-soberana-4_81_0.test.py`.

## 4.80.0 · Pendências no sininho
- `vops-pendencias.js`: `montar` decide os avisos (função pura); o AG21, no `index.html`, desenha. Número do sininho = avisos dos voos + pendências.
- Avisa: V-OPS novo, Assistant e botão da Petrobras desatualizados ou que pararam de responder, Assistant não instalado, nuvem falhando há mais de 1 minuto, senha da planilha incorreta. Só para o administrador: regras do Firebase e Offvoos automático.
- O que não dá para saber (sem internet, navegador sem scripts) nunca vira aviso. O botão da Petrobras é opcional: só avisa quem já usou. Assistant só para quem usa o V-Drops.
- X esconde até o dia seguinte; "não instalado" some de vez. Mensagem na tela uma vez por dia para cada pendência. Se outra mensagem estiver na tela, espera ela sair (4.82.0).
- Confere as versões publicadas ao abrir, ao voltar para o app e no máximo a cada 10 minutos.
- Aviso novo: um `add(...)` em `montar`, com o destino do botão (`#id` de um cartão das Configurações, um `.user.js` ou `recarregar`).
- Testado em Chromium com os scripts simulados; falta Tampermonkey real, Firefox no Android e iPhone.

## Avisos no celular com o V-OPS fechado (4.86.0)

- Caminho: `vops-avisos.js` pede ao navegador um endereço de notificação e manda ao script do Google (`apps-script-offvoos.gs`, `doPost`) esse endereço, a agenda e os voos a vigiar. O gatilho `avisar`, a cada 5 minutos, cifra e manda direto ao serviço do navegador (Web Push, VAPID). Não usa Firebase Cloud Messaging, Cloud Functions nem nada pago.
- Só quatro avisos: check-in em 30 min, decolagem no horário, desembarque 30 min antes da chegada e mudança no Offvoos (horário, aeronave, cancelado, transferido, atrasado, interrompido, anexado). Pendências técnicas ficam só no sininho.
- Nunca mandar nome nem dado de passageiro. Vão unidade, aeronave e horários.
- `/config/avisos` guarda o URL do script e a chave pública. O administrador com link do Offvoos publica sozinho; só equipe e administradores leem. As listas vazias existem porque a regra de `/config` exige. O script confere o login lendo esse documento com o token da pessoa.
- A chave secreta (`AVISOS`) fica só nas propriedades do script. Apagar essa propriedade desliga todos os aparelhos até cada um abrir o V-OPS.
- Limite grátis do Apps Script: 90 min por dia de gatilhos, somando `ler` e `avisar`.
- Com o aviso ligado no aparelho, a notificação local equivalente não sai, para não repetir.
- Testado: cifra contra o exemplo da RFC 8291, assinatura, envio real pelo serviço da Mozilla e o service worker no Chromium. Não testado: dentro do Google, Firefox, Samsung Internet, iPhone.
- Testes: `tests/avisos-4_86_0.test.js` e `.py`.

## 4.85.0 · V-OPS Scripts nas Conexões
- Um cartão, "V-OPS Scripts no Tampermonkey", com V-Drops (`#ast-st`) e Painel da Petrobras (`#ptb-st`). Os dois usam `scriptCard` em `v-drops.js`: situação, versão, instalar ou atualizar.
- Na tela, "Assistant" virou "script do V-Drops". O `@name` e o `@namespace` dos scripts não mudaram: o gerenciador identifica o script por eles, e trocar criaria uma segunda cópia em quem já instalou.
- Quem não usa o V-Drops vê só a parte da Petrobras.
- "Empresas que você ensinou" saiu das Conexões e fica nas listas da Administração, só para administrador. O aprendizado (`loc6_ce`) não mudou.
- Teste: `conexoes-scripts-4_85_0.test.py`.

## 4.88.0 · O teclado não pisca mais no preenchimento (Assistant 0.3.15)
- Antes só parte dos campos entrava sem abrir o teclado. Escapavam o preposto, as listas e os campos que o formulário troca por outro ao ganhar foco.
- `withoutKeyboard`: durante o preenchimento, `inputmode="none"` em todos os campos da página, inclusive os que aparecem no meio. No fim sai do último campo e devolve o que era. O gesto de entrar e sair do campo continua igual; é ele que faz o formulário guardar o texto.
- Código novo que põe foco em campo do formulário deve passar por `withoutKeyboard`.
- O painel dentro do formulário passou a se chamar V-Drops. `@name` e `@namespace` ficam iguais, para o Tampermonkey não criar segunda cópia.
- Teste: `tests/vdrops-teclado-4_88_0.test.py` (Chromium, formulário simulado); falta o teclado real no tablet com Firefox e no celular.

## 4.91.0 · Seta da Petrobras cai direto no painel (script 1.3.0)
- Às vezes o site ignora o endereço do painel e para na página inicial dele (visto pelo Caio no tablet; não reproduzido aqui). A seta do Dashboard marca `data-abriu` na ponte; por até 60 segundos, se a página inicial aparecer, o script toca uma vez no ícone "Painel de Voos" dela. Sem a marca, não leva ninguém.
- Tablet em pé: o site não mostra Partidas e Chegadas, e o botão Enviar não aparecia. Agora aparece também quando há cartões de voo no endereço do painel.
- Só o núcleo mudou: quem tem o script 1.2.0 recebe sozinho ao abrir o V-OPS.

## 4.96.0 · Voltar ao V-Ops original pelo ícone do Firefox
- Caso real (tablet, Firefox, ícone): "Voltar ao V-OPS" abria um segundo V-Ops na janela à parte do Teams. O Firefox do Android ignora `window.close()` ali (código-fonte: `CustomTabWindowFeature`, só trata OPEN).
- Agora, só no Firefox e só pelo ícone (`VOPSInstalar.mesmaJanela`), o formulário do Teams e o painel da Petrobras abrem na própria janela do V-Ops; voltar ao endereço do site esconde a barra com o X (`WebAppHideToolbarFeature`). Nos outros casos, nada muda.
- Petrobras 1.3.2: nesse modo não tenta fechar a janela nem espera a resposta do V-Ops, que só recebe na volta, já no Dashboard.
- Teste: `tests/mesma-janela-4_96_0.test.py`. Falta conferir no tablet.

## 4.95.0 · "O formulário foi salvo corretamente?" (V-Drops 0.3.19)
- Pedido do Caio: 3 segundos depois de preencher e anexar, o script pergunta se o formulário foi salvo. Também pergunta 3 segundos depois do toque em Salvar e na página que o Teams abrir em seguida (`PENDING_KEY`, até 1 hora). Se a imagem ficou de fora, não pergunta sozinho antes disso. O script continua sem clicar em Salvar.
- "Sim": guarda voo e hora em `SAVED_KEY`, limpa dados e imagem só daquele voo e oferece "Voltar ao V-OPS" (fecha a aba; se o navegador não deixar, abre o V-OPS no voo). O mesmo botão fica sempre no pé do painel. "Não": não apaga nada.
- O V-OPS busca as confirmações ao abrir e ao voltar para a tela (`conferirSalvos`, em `v-drops.js`), grava `S.vdS.at` no voo e avisa o script (`marked`), que então as esquece. `vdS` vai para a conta com o voo e sozinho não gera pergunta de conflito.
- No voo, ao lado de "Formulário do Teams": "✓ Formulário salvo em dia e hora" ou "○ Formulário não salvo" (só unidade com formulário). Na tela do V-Drops, o aviso tem "Não foi salvo", para desmarcar.
- Teste: `tests/vdrops-salvo-4_95_0.test.py` (Chromium, formulário simulado); falta o Teams real, o Firefox no tablet e o Safari no iPhone.

## 4.97.0 · O formulário do Teams volta a abrir à parte
- Caso real (Caio, tablet, Firefox, ícone): com a 4.96.0, o Salvar do Teams caía em about:blank e não salvava. Na 4.95.0, à parte, salvou. A causa dentro do Teams não foi reproduzida.
- O formulário abre sempre em `_blank`. Não voltar à mesma janela sem testar o Salvar num formulário real. A Petrobras segue na mesma janela.

## 4.98.0 · Voltar do Teams pelo ícone do Firefox (V-Drops 0.3.20)
- O V-OPS manda no pacote `meta.janelaComX` (Firefox pelo ícone). Nesse caso o script não tenta fechar nem abre o V-OPS na janela do Teams: diz para tocar no X, e o V-OPS original está atrás. Nos outros casos, o botão segue igual.

## 4.106.0 · Decolagem e pouso com a hora do voo no formulário do Teams (V-Drops 0.3.21)
- Caso real (MV27, 01/01/2027): o relatório ficou com a hora do preenchimento em Decolagem e Pouso. O formulário novo já abre com a hora atual nesses dois campos (padrão `[today]` em 14 das 15 listas; só a MV33 não tem), e o script tratava isso como algo digitado pela pessoa e não trocava. "Data e Horário do Voo" abre vazio e sempre saiu certo.
- `automaticDates`: em formulário novo, a data que não mudou desde antes do primeiro toque da pessoa, ou decolagem igual ao pouso, é automática e recebe a hora do voo. O que a pessoa digitou continua preservado. Em registro já salvo, nada é trocado sem pedir.
- No fim, o script relê as datas; se alguma não ficou com a hora do voo, avisa para conferir. Sem horário no V-OPS, avisa que o formulário pôs a hora de agora.
- O campo de data do Teams guarda o texto assim que ele muda (lido no código da página); não precisa de foco nem de Enter.
- Teste: `tests/vdrops-horarios-4_106_0.test.py`.

## 4.113.0 · Registro de erros completo
- Onde fica: no aparelho (botão do inseto, 7 dias) e, com conta, em `/uso` no Firestore (Contas, Erros; só administradores; 30 dias). Nunca no GitHub: o repositório é público e o registro diz quem usou e em qual aparelho.
- Cada erro guarda agora `pil` (função, arquivo, linha), `pas` (até 8 passos antes: telas abertas e nome da função do botão, nunca o texto dele), `est` (internet, nuvem, janela, tempo aberto, gerenciador de scripts) e `v0` (primeira versão em que apareceu). Vai dentro de `erros`, que as regras atuais já aceitam: não há regra nova nem gravação a mais (um resumo por aparelho a cada 15 min, no máximo).
- `VOPSUso.explica` diz o que é, por quê e o que fazer. Tipo novo de falha deve ganhar uma linha ali. `codigo` dá o mesmo código (E-XXXXX) ao mesmo erro em qualquer aparelho.
- Em Contas, Erros, o que é para ver fica em cima; internet/reconexão e o que não voltou depois da atualização ficam recolhidos.
- Erro anterior ao carregamento do diagnóstico fica em `VOPS_CEDO` (início do index.html). Tela travada por 3 s ou mais vira `DESEMPENHO` (só Chromium).
- Sininho do administrador: erro novo do tipo "Precisa de conserto". No máximo uma leitura dos resumos do dia por hora, e nenhuma com o limite do Firebase estourado.
- A conferência da versão das regras insistia a cada 30 s quando o Firebase estava no limite (HTTP 429). Agora espera 30 min; em dia, confere a cada 6 h.
- Testes: `tests/erros-4_113_0.test.js` e `.test.py`.

## 4.114.0 · Falhas do formulário do Teams no registro de erros (V-Drops 0.3.22)
- O script guarda as falhas do formulário no gerenciador (`vops-assistant-form-errors-v1`: até 20, por 3 dias) e as entrega quando o V-OPS abre ou volta à tela, no mesmo navegador. Lá entram no registro normal, com área `ASSISTANT · FORMULÁRIO · …`, unidade, campo, passos e versão do script.
- Nunca leva valor de campo. Erro da própria página da Microsoft e campo obrigatório que a pessoa ainda não preencheu ficam de fora.
- Só o núcleo mudou: quem já tem o script com casca (0.3.16 ou mais novo) recebe sozinho.
- Teste: `tests/erros-formulario-4_114_0.test.py`.

## 4.115.0 · Calendário em Minha folha
- A data no alto da folha é um botão que abre o calendário do mês: setas, lista de mês e de ano, e "Hoje". Tocar num dia abre a folha dele e fecha o calendário.
- Mostra quais dias têm horário, folga e voo. Os voos vêm do que está salvo no aparelho (`voosDe`).
- Abrir um mês lê no máximo um documento, só depois de meio segundo parado nele e respeitando os 5 minutos de `le`. Nenhuma gravação.
- Voo transferido sem a equipe salva (`te`), como os da importação de 2026, abria com a aba Status em branco. `trUI` agora usa a equipe da unidade.
- Teste: `tests/calendario-4_115_0.test.py`.

## 4.116.0 · Meus voos por ano e mês
- A lista agrupa em ano, mês e dia, cada um abre e fecha e mostra a quantidade de voos. O que a pessoa abriu ou fechou fica guardado (`@d-2026`, `@d-2026-11`, `@d-2026-11-20` em `vops_blk`).
- Começam abertos só os dias de ontem em diante e os dois mais novos, com o mês e o ano deles.
- Com voos de um ano só não aparece o cabeçalho de ano; com um mês só, nem o de mês.
- Tudo que está fechado é montado ao abrir (`lvAbre`). A busca continua em lista corrida, em todos os anos.
- Só exibição: nenhum voo salvo muda e nada é gravado na nuvem.
- Teste: `tests/meses-4_116_0.test.py`.

## 4.117.0 · Avisos de preenchimento em Minha folha
- `VOPSPonto.avisos` confere as regras do termo da folha de ponto: 11h de descanso entre a saída e a próxima entrada; acima de 4h e até 6h de trabalho, 15 min de intervalo; acima de 6h, 1h seguida; nenhum intervalo acima de 2h. Em dia que já passou, avisa se falta a saída.
- "Trabalho" é o tempo sem os intervalos. Com mais de um intervalo, basta um deles atingir o mínimo.
- Só avisa: não trava, não muda a conta e não grava nada. Folga não recebe aviso. `erros` continua separado, para horário impossível.
- O dia mostra "Confira a folha"; a lista do mês marca "conferir" e conta os dias. No dia 15, lembra de mandar a foto da folha.
- No primeiro e no último dia do mês, lê também o mês vizinho (no máximo um documento a mais, com os 5 minutos de `le`).
- Testes: `tests/ponto-avisos-4_117_0.test.js` e `.test.py`.

## 4.118.0 · Limite de leituras do Firebase
- O Firestore tem dois limites por dia: 20 mil gravações e 50 mil leituras. A conferência da pausa só gravava; com as leituras esgotadas ela passava, o app dizia "A nuvem voltou" e tudo era recusado de novo a cada 10 minutos. Agora `prova` lê e grava, numa tentativa só.
- Leitura recusada por limite dentro de transação (`pega`) não é mais repetida 5 vezes pelo Firestore.
- Minha folha envia um mês de cada vez (`sobe`), não todos juntos.
- Reabrir em até 25 minutos repete a mesma consulta de voos (`desde` guardado em `loc6u_{uid}_v`): o Firestore retoma e manda só o que mudou, em vez de reler tudo das últimas 2 h.
- A conferência das regras não roda com a nuvem em pausa, e "em dia" vale por 6 h mesmo reabrindo o app (`vops_regras_ok`).
- O relatório de diagnóstico mostra também as leituras do dia por tipo (aproximado).
- Testes: `tests/limite-leitura-4_118_0.test.js` e `tests/regras-versao-4_46_0.test.py`.

## 4.119.0 · Manifesto em XML e campos do voo soberanos
- O SITAER manda no mesmo e-mail o PDF e o `Voo 000000000.xml` (raiz `Relatorios_VooDTO`). `vops-manifesto-xml.js` lê o XML; `parse()` usa quando o texto é XML. Entra por "Escolher PDF ou XML", arrastando o arquivo ou colando. O "ManifestoCarga" é recusado com explicação.
- Campos usados: `IdVooSap` (número do atendimento, sem zeros), `Data`, `Hora`, `Equipamento`, `Empresa`, `Roteiro`, `DataImpressao` e, por passageiro (`RotasDTO`), `Origem`, `Destino`, `Passageiro`, `Documento`, `Empresa`, `Cancelado`. Destino na nossa unidade = Ida; origem nela = Retorno. Do documento fica só o final, já antes de o texto entrar na tela.
- `S.mx` = hora da impressão. XML mais antigo que o do voo não muda nada. XML mais novo: a tela Conferir mostra quem entrou e quem saiu. Quem saiu sai da lista, menos quem tem check-in, edição, telefone, no-show, foi adicionado à mão ou já há carros montados: esses ficam com aviso. Manifesto colado ou PDF continua sem tirar ninguém.
- `m.ed` = campos do voo escritos na tela Conferir ou em "Mudanças". Nenhum manifesto troca; só avisa. `p.nO` = nome que veio no manifesto quando a pessoa corrigiu o nome: a correção fica e o passageiro continua sendo reconhecido.
- Teste: `tests/manifesto-xml-4_119_0.test.py`, com nomes fictícios.
- Lote: vários XML de uma vez, ou um XML com muitos `Relatorios_VooDTO` dentro (`separa`, `junta`, `completa`). Só completa voo que já existe, nunca cria. Casa pelo número; número repetido (transferido) exige a mesma data. Voo finalizado recebe só os passageiros e o que estava vazio, e não muda se já tem lista. Cada voo completado é uma gravação na nuvem.

## 4.120.0 · Listas de passageiros dos voos antigos
- `vops-listas.js`. Os passageiros que o lote de XML põe em voo **finalizado** não entram no registro do voo: ficam no IndexedDB (`vops-listas`) e em `/users/{uid}/meta/lista-AAAA-MM`, um documento por mês (1 gravação ou 1 leitura por mês). Motivo: o localStorage guarda cada voo duas vezes e encheria. Não muda `firestore.rules`.
- `load()` preenche o voo ao abrir; `save()` tira de novo se ninguém mexeu na lista. Lista editada passa a morar no voo, como sempre. Voo aberto (não finalizado) ou sem conta continua como na 4.119.0.
- Mês ainda não enviado conta como pendente ao sair e sobe quando a nuvem volta. Outro aparelho lê só o mês do voo aberto, no máximo uma vez por dia. O backup leva as listas; "Sair e apagar" limpa.
- Telas que leem o voo direto do localStorage (busca, resumos do dia) não enxergam essas listas.
- Teste: `tests/listas-4_120_0.test.py`.

## 4.120.2 · Folha com intervalo volta a subir
- Desde a 4.112.0, dia com intervalo nunca subia: `p` é lista de listas e o Firestore recusa isso (`invalid-argument`, "Nested arrays are not supported"). A tela ficava em "Salvo neste aparelho. Subindo". Nada se perdia no aparelho.
- `praNuvem` grava o intervalo como texto (`'12:00-13:00'`), também nas correções (`ant`). `limpa` lê os dois jeitos. No aparelho e no backup nada mudou.
- Recusa por formato agora entra no registro de erros. Nuvem de mentira em teste deve recusar lista dentro de lista, como a de verdade.
- Testes: `tests/ponto-4_112_0.test.py` e `tests/ponto-avisos-4_117_0.test.js`.

## 4.121.0 · Manifesto do e-mail direto no voo
- `assistant/vops-email-manifestos.user.js` (Tampermonkey, só computador): com o webmail da empresa aberto, olha a caixa a cada 2 min, lê o XML dos e-mails novos de manifesto e guarda no gerenciador de scripts, já com o documento cortado. Não apaga, move, marca nem envia nada. Guarda só voo de ontem em diante. Usa a mesma casca dos outros scripts: se atualiza sozinho.
- `vops-correio.js` recebe pelo elemento `#vops-correio` e aplica em voo que já existe, não finalizado, com o mesmo número e a mesma data. Nunca cria voo. Mesma regra do manifesto novo: vale o impresso por último e a edição da pessoa não muda. Não mexe na tela enquanto alguém digita.
- `S.cx` = aviso do que mudou, mostrado no voo até "Entendi".
- Situação em Configurações, Conexões; sessão do webmail caída vira pendência no sininho.
- Testes: `tests/correio-4_121_0.test.py` e `tests/script-sozinho-4_90_0.test.js`.

## 4.122.0 · Status pronto nos voos finalizados
- Voo finalizado mostra os três textos do Status (voo, motoristas, rádio) como se "Gerar Status do Voo" tivesse sido tocado, inclusive os 1.400 voos importados de 2024 a 2026.
- Os textos sempre foram montados na hora, com os dados do voo; o botão só grava a marca `gen`. Por isso basta `pv()` olhar também `S.fin`: nenhuma leitura nem gravação no Firebase. Não gravar `gen` em lote: custaria uma gravação por voo e uma leitura por voo em cada aparelho.
- Voo aberto continua esperando o toque, porque `gen` também serve de sinal de check-in concluído nos avisos.
- Teste: `tests/status-finalizado-4_122_0.test.py`.

## 4.123.0 · Diagnóstico mais completo e no modo escuro
- O painel do inseto usa as cores do app (antes eram fixas, do modo claro). Três abas: Problemas, Teste do aparelho e Tudo (com busca). Copiar e Baixar TXT.
- Problemas: o mesmo erro junta num cartão, com vezes, primeira e última hora, versões, por quê, o que fazer, onde e passos. O código (E-XXXXX) é o mesmo de Contas, Erros. O que só aconteceu em versão mais antiga fica separado.
- Teste do aparelho (`VOPSDiagnostics.testar`): site, versão, arquivos misturados, nuvem e fila, espaço, voos que não abrem, banco do navegador, relógio, uso sem internet, permissões e pendências. Não usa o Firestore, então não gasta leitura nem gravação.
- Passou a registrar: nome da tela aberta, tela em branco, fechamento de repente (marca `vops_diag_sessao`, só com o app visível), pedido com mais de 10 s, espaço acima de 80%, arquivos de versões diferentes, entrada e saída de pausa ou falha da nuvem. Texto solto em `details` não se perde mais.
- No limite de 400 linhas saem primeiro as comuns; erro e aviso ficam.
- Teste: `tests/diagnostico-4_123_0.test.py`.

## 4.124.0 · Folha de ponto para o RH
- `vops-folha.js`, cartão "Folha para o RH" em Minha folha. Desenha a folha individual (canvas A4 deitado) do dia 16 ao dia 15 com o que está preenchido, mostra antes de enviar e avisa dia em branco, saída que falta e horário impossível.
- Envio pelo Compartilhar do aparelho (`navigator.share` com arquivo), em PDF ou foto. Word não serve: os navegadores não aceitam compartilhar .docx. Não dá para abrir direto na conversa do RH: link `wa.me` não leva anexo. Sem compartilhar (computador, Firefox), baixa.
- 2º intervalo vai em "Horários extraord.", como a pessoa já escreve; do 3º em diante, na observação. Assinatura fica em branco.
- Cabeçalho e logo (reduzido, até 60 mil letras) ficam só na conta, em `ponto-cfg.folha`. Nunca pôr empresa, CNPJ ou nome reais no código.
- Gasto: abrir a folha lê no máximo os dois meses do período, com os 5 minutos de `le`. Salvar o cabeçalho é uma gravação.
- Testes: `tests/folha-rh-4_124_0.test.js` e `.test.py`. Falta testar o envio num celular de verdade.

## 4.125.0 · Link do Telegram não some mais
- `cfg.x` da folha era uma marca só para todos os ajustes. Um aparelho com o link vazio que marcava outra coisa (a data do primeiro dia, ao importar) mandava tudo e apagava o link, o nome e o envio automático da conta. Aconteceu em 02/01/2027.
- Agora `cfg.x` diz quais campos mudaram (`mudouCfg`) e só eles valem sobre a nuvem (`juntaCfg`). Marca antiga (`x: 1`): valem só os campos preenchidos.
- Teste: fim de `tests/folha-rh-4_124_0.test.py`.

## 4.126.0 · Manifesto pelo Gmail do V-OPS
- `apps-script-manifestos.gs`: roda numa conta Gmail só do V-OPS, a cada 5 min. Lê os manifestos encaminhados, guarda o XML enxuto com os 5 últimos do documento, comprimido nas propriedades do script (só voo de ontem em diante). Na caixa fica só o e-mail da última versão de cada voo, a pedido do Caio; se o PDF dela vier quebrado, fica também a última com PDF bom; XML quebrado não troca a lista e conta no aviso. As antigas são apagadas de vez com a Gmail API ligada; sem ela, vão para a lixeira. Exige ok da empresa: o e-mail traz CPF completo.
- O V-OPS (`vops-correio.js`) pede só os números dos voos abertos da pessoa, com a tela visível, a cada 3 min. Entra pela mesma regra da 4.121.0. Link e chave em Configurações, Conexões, E-mail do V-OPS; ficam em `vops_correio_link` e na conta (`meta/senhas`, campo `correio`).
- Testes: `tests/correio-gmail-4_126_0.test.js` e `.test.py`.

## 4.127.0 · Ver no radar
- No voo selecionado do Dashboard e no Status do Voo, a aeronave ganha links para o Flightradar24 e o FlightAware (`VOPSProgramacao.radar`). Sem prefixo válido, não aparecem.
- Só abre a página deles em outra aba. O V-OPS não lê nem copia dados desses sites: os termos proíbem.
- Teste: `tests/radar-4_127_0.test.py`.

## 4.128.0 · Testes manuais dentro do diagnóstico
- Pedido do Caio: os testes que o Claude pedia no chat agora ficam na aba Teste do aparelho. Tudo em `vops-testes.js`, um lugar só.
- **Teste novo:** automático vai em `AUTO`, o que depende da pessoa vai em `GUIADOS` (passos, "está certo se", botão opcional, o que pode dar errado). `falta` põe o teste no alto, em "Falta confirmar", até a pessoa responder naquele aparelho. Ao precisar de um teste manual, acrescente ali em vez de mandar passos no chat.
- Regras: sem Firestore, só dado inventado, nunca voo real, nunca salvar o formulário do Teams pela pessoa, nada do que foi digitado ou ditado fica guardado. O teste do aviso com o app fechado usa o script do Google, e só quando a pessoa toca.
- Automáticos novos: scripts (ativo, versão, V-Drops repetido), avisos com o app fechado, arquivos para usar sem internet, leitores de manifesto (texto, XML e PDF, com manifesto inventado), imagem do desembarque, compartilhar, ditado, velocidade, tela, Offvoos, Telegram e chaves do DECEA.
- Resposta guardada em `vops_testes_guiados`, só no aparelho: resultado, motivo, resposta do navegador, data, versão e aparelho. "Não funcionou" vira problema com código (área TESTE COM VOCÊ) e vai ao administrador; refazer e marcar que funcionou fecha o problema. Relatório: parte TESTES COM VOCÊ, com o que era esperado.
- Testes: `tests/testes-guiados-4_128_0.test.py`.

## 4.129.0 · Folha para o RH em Word, igual ao modelo
- `folha-modelo.json` é o Word do RH aberto em partes, sem nenhum dado: `{{campos}}` no lugar dos textos, uma linha de dia e as 31 alturas originais. `VOPSFolha.docx` preenche e fecha o arquivo no aparelho. Dados e logo continuam só na conta.
- Botões na ordem Word, PDF, foto. Nome do arquivo igual ao que já se usava: `Folha de Ponto - Janeiro 2027`. Navegador que recusa Word no compartilhar: o arquivo é baixado e o aviso diz para anexar.
- PDF e foto redesenhados com as medidas do Word (alturas, recuos, quadro do logo, links azuis embaixo).
- Se o RH trocar o modelo, refazer `folha-modelo.json`. Testes: `tests/folha-rh-4_124_0.*`.

## 4.130.0 · Visita: ver antes de entrar
- `vops-visita.js`: com `?visita`, abre o Dashboard de verdade com voos inventados. Troca o `localStorage` por uma cópia na memória antes dos outros módulos, não inicia o Firebase e só deixa pedir arquivos do próprio site e a previsão do MET Norway. Nada do aparelho é lido nem mudado.
- Aparelho sem nenhum dado do V-OPS e sem conta vai sozinho para a visita (`visitaPrimeiro`, em `vops-cloud.js`). Quem já entrou, link com `?` ou com voo no `#` vão para a entrada, que tem o botão "Dar uma olhada antes". `?entrar` abre sempre a entrada.
- Só funciona o que está em `LIVRE`; qualquer outro toque convida a entrar. Botão novo no Dashboard fica bloqueado até entrar nessa lista.
- Prefixos `PX-` e companhias inventadas de propósito. Não pôr dado real. A programação do Offvoos também não pode ser mostrada a visitante: os termos só toleram uso pessoal.
- Teste: `tests/visita.test.py`.

## 4.131.0 · Abrir o voo direto no Dashboard
- Cada linha da lista tem o botão "Abrir" (`verVoo`). Voo da pessoa: vai direto para ele. Voo que ninguém assumiu neste aparelho: janela só de leitura por cima da lista (`detalhe`, o mesmo conteúdo do painel do lado), com "Assumir este voo". Abrir não salva nem assume nada.
- Mostra só o que já está na programação do aeroporto. Passageiros e manifestos de outras pessoas não aparecem.
- A chave da linha é a posição na lista. O botão confere também o número do atendimento, para não abrir outro voo se a programação mudar com a lista na tela.
- Tocar na linha em telas de 1181 a 1340px não levava ao painel, que já tinha ido para cima da lista. Corrigido (`mostraPainel`).
- A etiqueta da situação quebra em duas linhas em tela larga: "Check-in aberto" cobria o tempo ao lado.
- Restringir unidades por equipe: ideia do dono para depois, não feita.
- Teste: `tests/abrir-voo-4_131_0.test.py`.

## 4.132.0 · Radar das aeronaves
- `apps-script-offvoos.gs` lê o adsb.lol (rede aberta de ADS-B, dados ODbL 1.0) com a chave na propriedade `ADSB` do script. Uma consulta de área a cada 4 ou 5 minutos; o trajeto do dia só quando uma aeronave acompanhada aparece ou some. Teto de 450 consultas por dia; com 429 ou chave recusada, para 1 hora.
- Avisos no celular, só para voo assumido: aeronave do voo anterior voltando, o próprio voo voltando e "voltou antes do previsto" (decolagem + tempo da unidade, com folga de 20 min ou 1/4 do tempo). Nunca diz o motivo.
- `vops-avisos.js` preenche as caixas `[data-radar]` (Dashboard, Status e decolagem), perguntando pelo POST com o login da equipe: vão só prefixo, saída e tempo de voo. A decolagem nunca é anotada sozinha: a pessoa toca em "Usar".
- Sem a chave, nada aparece. Crédito "Flight data: adsb.lol, ODbL 1.0" obrigatório onde os dados aparecem.
- Limites: medido só em Jacarepaguá (Maricá falha, Cabo Frio quase nada); sem sinal em alto-mar; hora do pouso pode mudar se a aeronave esperar no ar.
- Testes: `tests/radar-avisos-4_132_0.test.js` e `tests/radar-caixa-4_132_0.test.py`.

## 4.133.0 · Visita no app inteiro
- Escolha do Caio (02/01/2027): passear por todas as telas, com dados de exemplo. `vops-visita.js` cria dois voos de hoje, dois de ontem (finalizados, com desembarque) e três próximos voos.
- `inventaCadastros` troca na memória a equipe por unidade (`EQ`), as aeronaves e quem contrata, atende e transporta (`VOPSCadastro.INICIAIS`). Cadastro novo com pessoa ou empresa de verdade: trocar ali também.
- Ver, abrir, recolher, marcar e gerar funcionam. Copiar, enviar, criar, importar, salvar, apagar e links externos convidam a entrar. Botão novo fica bloqueado até entrar em `LIVRE` ou `LIVRE_ON`.
- Teste: `tests/visita.test.py`.

## 4.134.0 · Copiar a folha do RH
- "Copiar como imagem" na janela da folha: põe a folha (PNG) na área de transferência para colar no WhatsApp. Word e PDF não podem ser copiados por navegador. Só aparece onde o navegador permite copiar imagem.

## 4.135.0 · Buscar voo de qualquer dia e passageiro no Dashboard
- `vops-busca.js` (só lê). Até 2 letras a busca filtra só a lista do dia, como antes. Com 3 ou mais, mostra embaixo os voos de outros dias: os da pessoa (todos os anos, inclusive desembarque livre) e a programação dos últimos 7 dias guardada no aparelho, de qualquer aeroporto.
- Passageiro: só nos voos da própria pessoa (LGPD). Cada palavra vale do começo do nome ("ana" não acha Mariana), sem acento. Dá para misturar: "mv27 geralt". Telefone e documento não entram na busca nem aparecem.
- Os nomes dos voos finalizados estão em `vops-listas.js`. `completa()` lê na conta só os meses que têm voo ainda sem lista neste aparelho, no máximo uma vez por dia cada um (1 leitura por mês, nenhuma gravação).
- Abrir voo da programação de outro dia muda o Dashboard para aquele dia e aeroporto e mostra a janela só de leitura.
- Enquanto a pessoa escreve só `#vod-res` é refeito: trocar o campo no meio da palavra atrapalhava o teclado do celular.
- Corrigido: com um voo finalizado aberto, ir para o Dashboard deixava a busca e os botões dele desligados (`lockFin` agora pula `#vod`).
- Busca em voos de outras pessoas: não feita; depende da decisão do dono sobre a lista só com dois nomes.
- Teste: `tests/busca-4_135_0.test.py`.

## 4.136.0 · Lista para colegas, só com dois nomes
- Pedido do dono: colegas de outras empresas confirmam se o passageiro que chegou está na lista. Na janela "Abrir" do Dashboard aparecem os passageiros da ida, só com o primeiro e o último nome (`vops-nomes.js`). Nunca cargo, empresa, telefone, documento ou nome do meio.
- **Sai desligada.** Só administrador liga, em Configurações, Administração, e só depois do ok da empresa. Desligar apaga as listas. Exige as regras 4.136.0 no Firebase.
- Quem lê: administrador e quem está em `/equipe`, de qualquer empresa, só no dia do voo. Quem grava: só a equipe da Locatrans, com os voos que ela assumiu. O administrador fora de `/equipe` não grava, para voo de teste não aparecer.
- O corte é feito antes de gravar, e a regra de `/listas` recusa nome com mais de duas palavras, número, minúscula ou campo a mais.
- Gasto: um documento por dia. Uma gravação por voo quando a lista muda; uma leitura a cada 2 min, só quando alguém abre um voo. Listas de dias passados são apagadas no primeiro envio do dia seguinte.
- Falta ligar a busca do Dashboard em `VOPSNomes.puxar()` e `lidos()`.
- Testes: `tests/nomes-colegas-4_136_0.test.js` e `.test.py`, `tests/regras-4_136_0.emulador.js`. Falta ver com duas contas de verdade.
