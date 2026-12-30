# Instruções de atualização — V-OPS 4.35.0

## Recomendação

Faça backup do repositório/site atual antes de substituir arquivos. A versão 4.35.0 parte da 4.34.3 e acrescenta a exportação tabulada, sem substituir a arquitetura do V-OPS.

## Opção A — projeto completo

Use `v-ops-site-4.35.0-planilha-operacional.zip` para substituir o conteúdo do site pelo projeto completo.

## Opção B — atualização incremental

Extraia `v-ops-patch-4.35.0-planilha-operacional.zip` na raiz do repositório existente, preservando a estrutura de pastas. O patch contém apenas arquivos alterados/adicionados desde a versão 4.34.3:

- `index.html`
- `planilha-operacional.js` (novo)
- `versao.js`
- `sw.js`
- testes atualizados e novos em `tests/`
- documentação e exemplos TSV da versão

Confirme que o novo arquivo `planilha-operacional.js` está na mesma pasta de `index.html`.

## Publicação

1. Faça commit dos arquivos.
2. Publique pelo mecanismo já utilizado pelo repositório GitHub Pages.
3. Abra o site e aguarde o service worker atualizar o cache da versão 4.35.0.
4. Em PC e celular, abra um voo operacional e confira a seção **Exportação para planilha operacional** no final da aba **Status do Voo**.
5. Volte à lista de voos: cada atendimento operacional deve mostrar um botão quadrado com ícone de grade, entre **Abrir** e **Relatório**. Ele copia uma única linha TSV sem abrir o voo.
6. Abra **Relatório**: o mesmo botão quadrado deve aparecer no cabeçalho do modal.
7. Cole o conteúdo no Excel ou Google Sheets e confira as 14 colunas.

## Comportamento de cópia

- O atalho na lista e o atalho no relatório copiam somente um registro.
- A seção da aba Status permite copiar o atendimento atual ou vários registros em sequência.
- Cada linha tem 14 campos e 13 TABs.
- `OBSERVAÇÃO` é preservada mesmo vazia.
- Registros antigos sem preposto próprio usam o perfil atual e exibem aviso de conferência.
- Campos ausentes permanecem vazios; marcadores isolados `-`, `—` e `–` não são exportados como dados.

## Testes

Consulte `RELATORIO-TESTES-4.35.0.md` e `vops-4.35.0-testes-javascript.log`.
