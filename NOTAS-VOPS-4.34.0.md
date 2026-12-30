# V-OPS 4.34.0 — Modelo mestre do Gerador Visual de Desembarque

## Objetivo

Substituir o renderizador anterior por um modelo SVG mestre de dimensões e hierarquia visual controladas. Os dados são preenchidos nos espaços do modelo, sem gerar um novo layout a cada desembarque.

## Alterações

- Modelo gráfico quadrado 1:1 em SVG, convertido para PNG no navegador.
- Exportação PDF em página quadrada a partir da mesma composição visual.
- Layout Design B: passageiros e destinos em colunas distintas.
- Passageiros com destino comum são agrupados e o destino aparece uma vez por grupo dentro do mesmo veículo.
- Cada veículo aparece em sua própria linha/cartão.
- Bloco azul de identificação do veículo permanece fixo em 300 × 130 unidades, independentemente da quantidade de passageiros ou grupos.
- Área branca do cartão pode aumentar para acomodar passageiros e destinos, sem reduzir tipografia.
- Para listas extensas, a prancha aumenta mantendo a proporção quadrada.
- Frase operacional preservada do V-OPS: `Aeronave [prefixo] completou a missão e pousou no Aerojac aprox às [HH:MM]`.
- Horários normalizados para o padrão `HH:MM`, com dois-pontos.
- Rodapé dinâmico: `Desembarque realizado pelo preposto [nome].` ou `Desembarque realizado corretamente.`.
- Editor permite conferir e corrigir prefixo, horário, empresa, veículos, passageiros e destinos antes da exportação.
- Correções feitas no editor são isoladas da ficha operacional original.
- Branding com cores e identificação configuráveis para futura adoção por SBM Offshore ou outras empresas.
- Entrada de texto manual organizado continua disponível. Capturas de tela/imagens ainda exigem extração de texto antes de serem coladas; OCR não foi incluído nesta versão.
- Identificação do Preposto e catálogo administrativo de aeronaves da 4.33.0 foram preservados.

## Arquivos principais

- `desembarque-imagem.js`: modelo SVG, validação e exportadores PNG/PDF.
- `index.html`: editor estruturado, prévia e botões de exportação no fluxo atual de desembarque.
- `versao.js`: versão única atualizada para 4.34.0.
- `preview-desembarque-modelo-4.34.0.html`: prévia autônoma do mesmo modelo.
- `tests/desembarque-imagem-4_34.test.js`: testes do modelo mestre.

## Compatibilidade

O modelo não substitui os dados originais do voo e não altera os fluxos de check-in, status, confirmação de passageiros, catálogo administrativo ou abertura externa dos formulários Teams.
