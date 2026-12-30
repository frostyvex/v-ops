# V-OPS — versão 4.32.0

Atualização: **Gerador Visual de Desembarque MODEC**.

## O que mudou

1. O relatório de desembarque MODEC agora oferece geração de imagem PNG quadrada (1:1) no padrão Design B.
2. Os passageiros e destinos ficam em duas colunas. Passageiros com o mesmo destino são agrupados para que o destino apareça uma única vez por grupo.
3. Cada veículo fica em sua própria linha. O bloco azul de identificação do carro é sempre quadrado e tem dimensões fixas de 144 × 144 unidades do layout, independentemente da quantidade de passageiros ou destinos.
4. A altura do cartão do veículo cresce conforme o conteúdo; o bloco azul não encolhe. Destinos extensos também ampliam o cartão para evitar truncamento. A imagem permanece quadrada e aumenta sua resolução quando há muitos veículos ou passageiros.
5. O cabeçalho mantém o padrão MODEC, com título DESEMBARQUE e subtítulo RETORNO DE OPERAÇÃO. O ícone de helicóptero foi redesenhado sem a faixa vermelha que parecia sair dele.
6. A frase operacional foi conferida no código da versão recebida e preservada: `Aeronave [prefixo] completou a missão e pousou no Aerojac aprox às [HH:MM]`.
7. Horários da imagem são normalizados para `HH:MM`, sempre com dois-pontos.
8. O rodapé usa `Desembarque realizado pelo preposto [nome].` quando há identificação salva em `VOPSPreposto.get()`; sem nome, usa `Desembarque realizado corretamente.`.
9. A entrada de desembarque já organizado continua disponível. Ao ativar o texto manual, o gerador interpreta os blocos `Carro`, `🚹 passageiro` e `📍 destino`, preservando grupos de passageiros por destino. Também aceita linhas `Passageiro | Destino`.
10. A versão textual foi preservada como alternativa recolhida, com opções de copiar e compartilhar texto. A lógica atual de OS, cartões, check-in, status e abertura de formulários externos não foi substituída.

## Arquivos alterados

- `index.html` — inclusão do módulo, painel de prévia PNG e integração ao relatório MODEC.
- `desembarque-imagem.js` — novo renderer Canvas, agrupamento por destino, interpretação do texto organizado e exportação PNG.
- `versao.js` — versão 4.32.0.
- `sw.js` — inclusão do novo renderer no cache offline.
- `tests/desembarque-imagem-4_32.test.js` — testes do parser, agrupamento, rodapé, horário, estrutura e integração.
- `preview-desembarque-4.32.0.html` — prévia independente usando o mesmo renderer e dados demonstrativos.

## Integração do preposto

O gerador consulta `window.VOPSPreposto.get()` no momento da geração. Não mantém uma cópia própria do nome. Se o perfil estiver vazio, aplica o rodapé alternativo solicitado.

## Limites e cuidados

- A geração do PNG é local, via Canvas, sem serviço externo e sem geração de texto por IA.
- O parser do texto manual exige que o destino venha depois do grupo de passageiros (`📍 destino`) ou que cada linha associe explicitamente passageiro e destino (`Nome | Destino`). Se a associação não puder ser identificada, a imagem não inventa correspondências.
- O V-OPS recebido não contém integração com um modelo de IA nem OCR para capturas de tela. Esta versão usa os dados estruturados existentes e o parser de texto já disponível; imagens e capturas devem ter seu texto extraído antes de colar. Nenhuma integração de IA externa foi criada.
- A marca inicial é MODEC. O renderer aceita nome, texto de marca e paleta personalizados por configuração; a seleção visual de empresa e o uso de arquivos de logotipo oficiais ainda não fazem parte desta atualização.
- O recurso é aplicado ao relatório de desembarque MODEC. O retorno para hotelaria (`S.tr`) e o módulo Locatrans permanecem com o fluxo textual atual.
- O formulário Teams externo não é alterado.
- A validação visual final deve ser feita no Edge/Firefox após publicar em uma cópia de teste, incluindo imagens com 1, 4 e 6 veículos. A prévia HTML independente usa o mesmo renderer e os dados demonstrativos do exemplo.

## Testes

- Suíte nova do gerador: 21 testes aprovados.
- Todas as 14 suítes JavaScript: 216 testes aprovados, sem falhas.
- Verificação sintática: renderer e cinco blocos de script embutidos no `index.html` aprovados.
- Resultado detalhado está no arquivo `RELATORIO-TESTES-4.32.0.md`.
