# Instruções — V-OPS 4.35.1

## Atualização completa

1. Baixe `v-ops-site-4.35.1-planilha-operacional.zip`.
2. Faça uma cópia de segurança do repositório atual.
3. Extraia o conteúdo do ZIP mantendo a pasta `v-ops-site` e sua estrutura.
4. Publique os arquivos do site no mesmo destino usado atualmente.
5. Abra o V-OPS no navegador e atualize a página. Se a versão antiga permanecer em cache, feche e reabra o site para o service worker buscar `versao.js` atualizado.

## Atualização incremental

1. Baixe `v-ops-patch-4.35.1-planilha-operacional.zip`.
2. Extraia na raiz do repositório, permitindo substituir os arquivos listados.
3. Publique a atualização.

O patch inclui `index.html`, `planilha-operacional.js`, `versao.js`, os testes de regressão atualizados e a documentação da versão.

## Como usar

### Copiar todos os voos do dia

Na tela inicial **Voos**, use o cartão **Planilha operacional · voos de hoje**. O botão informa quantos atendimentos operacionais foram encontrados e copia uma linha por voo, ordenada pelo horário programado.

A seleção diária considera apenas atendimentos salvos neste navegador/aparelho, na data local atual. Voos livres de desembarque e registros de treino/excluídos não entram na exportação.

### Conferir e editar uma linha

1. Abra o atendimento e entre na aba **Status do Voo**.
2. Após o bloco de status/relatório, localize **Planilha operacional**.
3. Edite diretamente as células da prévia. Data, troca e horários são validados e normalizados; No Show e Material usam `Sim`/`Não`.
4. Na seção **Observação por atendimento**, selecione `Sim` para escrever o texto que deve ir para a 14ª coluna. Selecione `Não` para manter a coluna vazia.
5. Use **Copiar linha deste atendimento** ou selecione atendimentos adicionais para copiar várias linhas em sequência.

As correções da prévia são específicas da exportação e não alteram os campos originais do relatório do voo. As células vazias continuam existindo na saída TSV, sem deslocar as colunas.

## Validação manual recomendada

- Copiar um voo individual pela lista.
- Copiar dois ou mais voos pela ação diária.
- No Status, editar Atendimento, Data, Horário, No Show e Material.
- Ativar Observação em `Sim`, digitar texto, copiar e conferir a coluna 14.
- Alterar Observação para `Não` e confirmar que a coluna 14 fica vazia.
- Colar os dados no Excel e no Google Sheets e confirmar a distribuição pelas 14 colunas.
