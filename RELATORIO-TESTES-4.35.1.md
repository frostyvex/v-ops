# Relatório de testes — V-OPS 4.35.1

## Resultado automatizado

- 20/20 suítes JavaScript existentes executadas com sucesso.
- A suíte da planilha contém 29 verificações, incluindo:
  - Ordem fixa das 14 colunas.
  - Oito exemplos de referência.
  - Exatamente 13 TABs e 14 campos por linha.
  - Várias linhas separadas por LF.
  - Última coluna vazia preservada.
  - Normalização de data, hora e troca.
  - Edição manual sem reescrever os campos originais do voo.
  - Observação ligada/desligada e presença na 14ª coluna.
  - Seleção diária, ordenação por hora e cópia de múltiplos voos.
- `node --check` aprovado para `planilha-operacional.js` e `versao.js`.
- Cinco blocos de script inline do `index.html` extraídos e aprovados em `node --check`.
- `python3 -m py_compile` aprovado para o teste Playwright da planilha.
- Verificação de integridade dos arquivos de atualização realizada durante o empacotamento.

## Limitação de ambiente

O teste de navegação Playwright não conseguiu abrir `http://127.0.0.1` no ambiente de execução: Chromium retornou `net::ERR_BLOCKED_BY_ADMINISTRATOR`. Portanto, não foi possível concluir a conferência visual automatizada nem executar uma colagem real dentro dos aplicativos Excel e Google Sheets nesta sessão.

A validação automatizada cobre a estrutura do TSV e o payload enviado à função de cópia. A colagem real no Excel e no Google Sheets continua como teste manual recomendado antes da publicação para toda a equipe.

## Escopo preservado

Não foi iniciada integração com SharePoint, formulários de voos ou V-OPS Assistant. Check-in, Status, Desembarque, Perfil do Preposto e catálogo administrativo foram mantidos.
