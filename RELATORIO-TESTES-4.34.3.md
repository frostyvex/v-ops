# V-OPS 4.34.3 — Relatório de testes

## Resultado JavaScript
- 19 arquivos de teste executados.
- 163 asserções `ok` registradas.
- 0 suítes com falha.
- Sintaxe de `desembarque-imagem.js` validada com `node --check`.

## Cobertura nova
- Tipografia de passageiros em 30 px / peso 800.
- Destinos em 24 px / peso 800.
- Bloco azul horizontal fixo de 300 × 130 px.
- Barra vermelha de separação do veículo restaurada.
- Ícones de pessoa/grupo sem a placa quadrada do SVG original.
- Quebras de destinos comuns em linhas naturais.
- Horário junto da expressão `aprox às`, sem ficar isolado.
- Editor e exportações PNG/PDF preservados.

## Renderização
- SVG de demonstração gerado a partir do mesmo renderer usado pelo app.
- Prévia PNG e PDF geradas.
- PDF conferido como saída quadrada.

## Limitação da validação E2E
Os 27 scripts Python legados foram tentados com a pasta do app. Os scripts que chegam à navegação falham antes de carregar a aplicação por `net::ERR_BLOCKED_BY_ADMINISTRATOR` ao acessar `http://localhost`. Isso é uma limitação do navegador de teste neste ambiente e não foi contado como falha funcional do V-OPS. A validação completa no Edge/Firefox do usuário permanece necessária.
