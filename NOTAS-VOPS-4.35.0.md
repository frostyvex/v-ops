# V-OPS 4.35.0 — Exportação tabulada para planilha operacional

## Escopo

Finaliza a geração de uma linha TSV por atendimento, mantendo a ordem oficial das 14 colunas:

1. ATENDIMENTO
2. DATA
3. UNIDADE
4. AERONAVE
5. MODELO
6. CIA. AÉREA
7. TROCA
8. HORÁRIO DO VOO
9. CHECK-IN
10. DECOLAGEM
11. NO SHOW
12. MATERIAL
13. PREPOSTO
14. OBSERVAÇÃO

Cada registro é serializado com 13 TABs. A observação vazia continua preservada como 14ª célula, inclusive com TAB final.

## Interface

- A seção completa de conferência e cópia permanece na aba **Status do Voo**, depois do bloco de status/desembarque/transferência.
- A lista inicial de voos agora tem um botão quadrado dedicado para copiar a linha TSV daquele atendimento sem precisar abrir o voo.
- O mesmo botão quadrado aparece no cabeçalho do modal **Relatório do voo**.
- O atalho tem 44 × 44 px, usa a paleta atual do V-OPS e possui `title` e `aria-label`.
- Os dois atalhos usam a mesma função de geração e validação; copiam um único atendimento, não o texto do relatório.
- O cartão da aba Status mantém a prévia de 14 colunas, observação editável e seleção de atendimentos adicionais para cópia em sequência.

## Referência de processamento

Foi analisado o código do **StatusDeVoo v0.64** enviado pelo usuário, especialmente `VooParser.safe_time`, `parse_voo_de`, `extrair_horario_rotulado` e `atualizar_linha_sheets`.

Foram reaproveitadas as convenções relevantes para a exportação:

- Entradas de horário com `h` ou `H` são normalizadas para `HH:MM`; o TSV nunca devolve o sufixo `H`.
- O horário do voo (programado) continua separado da decolagem real.
- A companhia é exportada no formato curto, usando a primeira palavra, como no `atualizar_linha_sheets` do StatusDeVoo.
- A unidade mantém o identificador curto já utilizado pelo V-OPS (`Bacalhau`, `MV27` etc.).
- O preposto do registro prevalece; quando não existe no registro antigo, é usado o perfil atual, com aviso de conferência.

O programa de referência produz 13 campos. O V-OPS mantém a 14ª coluna **OBSERVAÇÃO**, solicitada para esta planilha, sem deslocar as demais.

## Limites de escopo

- Não foi adicionada leitura/importação de planilhas externas.
- Não foi iniciada integração com SharePoint, formulários de voo ou V-OPS Assistant.
- A exportação é determinística e usa os dados já salvos no atendimento.
- Nenhuma chamada ou gravação remota foi adicionada.

## Arquivos principais

- `index.html`: prévia, exportação na aba Status e botões rápidos na lista/relatório.
- `planilha-operacional.js`: normalização e geração TSV das 14 colunas.
- `versao.js`: versão 4.35.0.
- `sw.js`: cache offline do novo módulo.
- `tests/planilha-operacional-4_35.test.js`: testes de estrutura, dados e atalho de cópia.
- `tests/planilha-operacional-4_35.test.py`: smoke test Playwright de interação no navegador.
