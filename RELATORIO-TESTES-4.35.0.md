# Relatório de testes — V-OPS 4.35.0

## Resultado consolidado

- **20/20 suítes JavaScript aprovadas.**
- **0 falhas** nas suítes JavaScript.
- `node --check planilha-operacional.js`: aprovado.
- Teste de exportação tabulada: 22 verificações aprovadas.
- Teste da função do botão quadrado em isolamento Node VM: aprovado.
- Verificação estrutural do botão na lista de voos e no modal Relatório: aprovada.

## Cobertura TSV

Foram validados os oito exemplos fornecidos:

- ordem fixa das 14 colunas;
- 13 TABs por registro;
- 14 campos por registro;
- múltiplos registros em linhas independentes;
- observação vazia mantida como 14ª coluna;
- acentos e nomes preservados;
- data `DD/MM/AAAA` e data ISO válida;
- horários em 24 horas, inclusive normalização de `H/h` e AM/PM para `HH:MM`;
- troca `NNxNN`;
- `Sim`/`Não` para No Show e Material;
- preposto salvo no atendimento prevalecendo sobre o perfil atual;
- campos ausentes ou marcadores de traço sem serem transformados em dados inventados.

## Cobertura do novo atalho

- Botão quadrado presente nos cartões de voos operacionais da lista, antes de abrir o voo.
- Botão quadrado presente no cabeçalho do modal Relatório do voo.
- Dimensão fixa de 44 × 44 px na linha de ações.
- Os dois atalhos chamam a mesma função de cópia de um registro.
- O payload resultante foi validado em isolamento: 13 TABs e 14 campos.

## Referência StatusDeVoo v0.64

O código enviado pelo usuário foi inspecionado. Foram alinhadas as convenções de horário com `h/H`, horário programado separado da decolagem real, unidade curta e companhia no formato compacto. A 14ª coluna Observação foi mantida conforme a especificação V-OPS.

## Limitação do ambiente

O smoke test Playwright (`tests/planilha-operacional-4_35.test.py`) foi tentado, mas a navegação local para `http://127.0.0.1` foi bloqueada pelo ambiente com `ERR_BLOCKED_BY_ADMINISTRATOR`. Portanto:

- não foi possível verificar interação visual real pelo navegador nesta sessão;
- não foi possível colar diretamente em uma instância aberta do Excel ou Google Sheets;
- a estrutura TSV, a função de cópia isolada e os pontos de interface foram testados em código.

A validação final de clique/cópia e colagem deve ser feita no Edge/Firefox do ambiente operacional antes de publicar para a equipe.
