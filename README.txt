V-OPS Assistant Beta 0.1.3
===========================

OBJETIVO DESTA VERSÃO
Adicionar preenchimento manual de 7 campos de texto do formulário moderno da lista SharePoint MODEC MV23.

ARQUIVOS PARA O REPOSITÓRIO
Substitua estes dois arquivos na pasta assistant do repositório v-ops.beta:
- assistant/vops-assistant.user.js
- assistant/vops-assistant.user.js.txt

Não é necessário alterar o index.html nesta versão.

CAMPOS PREENCHIDOS PELO TESTE DEMO
1. Preposto Responsável 1
2. Aeronave
3. Nº Atendimento do Voo
4. Cia Aérea
5. Tipo de Aeronave e Modelo
6. Desembarque
7. Observações

SEGURANÇA
- O preenchimento só começa quando o usuário clica em “Preencher 7 campos de texto”.
- Apenas campos de texto/textarea reconhecidos pelos rótulos são alterados.
- O script não preenche datas, horários, menus de escolha, caixas de seleção ou anexos.
- O script não clica em Salvar, não envia o formulário e não chama APIs de gravação do SharePoint.
- Campos não encontrados são informados no painel; não há tentativa de adivinhar outro campo.
- Os dados DEMO são inventados e devem ser usados apenas no formulário de teste, sem salvar.

COMO PUBLICAR E TESTAR
1. No GitHub, abra a pasta assistant do repositório v-ops.beta.
2. Substitua os dois arquivos listados acima e faça Commit changes.
3. No Edge, abra: https://frostyvex.github.io/v-ops.beta/assistant/vops-assistant.user.js
4. No Tampermonkey, confirme a atualização/substituição do script V-OPS Assistant Beta.
5. Recarregue a página Beta e envie novamente o pacote fictício.
6. Volte ao formulário New item da lista MV23 e recarregue a página.
7. Confira se o painel mostra BETA 0.1.3 · TESTE.
8. Clique em “Preencher 7 campos de texto”.
9. Confira os campos destacados em verde e o relatório no painel. Não clique em Save.

LIMITAÇÃO CONHECIDA
A estrutura do DOM do SharePoint pode variar conforme o formulário/tenant. A sintaxe do script foi validada, mas o preenchimento real precisa ser confirmado no navegador autenticado. Se algum campo aparecer como “não localizado”, envie uma captura da tela e do relatório do painel para ajustarmos o mapeamento com segurança.
