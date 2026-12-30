# Instruções — V-OPS 4.34.0

## Recomendação

Faça backup do repositório ativo antes de publicar.

## Atualização incremental

1. Baixe `v-ops-patch-4.34.0-modelo-mestre-desembarque.zip`.
2. Extraia o conteúdo diretamente na raiz do repositório do V-OPS, substituindo os arquivos com o mesmo caminho.
3. Confira se `index.html`, `desembarque-imagem.js` e `versao.js` foram substituídos.
4. Publique o repositório normalmente.
5. Abra o V-OPS no Edge ou Firefox e force a atualização (Ctrl+F5). O service worker usa o identificador de versão central em `versao.js` para invalidar o cache anterior.

O patch inclui os arquivos de teste/documentação para manter o histórico coerente. Eles não são necessários para executar o site.

## Instalação completa

O ZIP completo contém a pasta `v-ops-site/`. Use-o somente se desejar substituir a cópia local inteira pelo pacote 4.34.0. Preserve seu backup antes da substituição.

## Conferência funcional

1. Abra um voo com desembarque Modec ou entre no modo de desembarque livre.
2. Confirme que os dados de aeronave, pouso, veículos, passageiros e destinos foram reconhecidos.
3. Abra `Conferir e editar dados do modelo`.
4. Corrija os campos necessários e confira o perfil do preposto exibido.
5. Selecione `Aplicar alterações e gerar PNG` ou `Gerar prévia do modelo`.
6. Revise a imagem e baixe PNG ou PDF.
7. Para um texto manual, use a área de colagem de desembarque completo; o texto original permanece disponível como versão textual alternativa.

## Limitações conhecidas

- A leitura automática de imagens/prints de OS (OCR) não está incluída. Cole o texto extraído ou organize os dados nos campos editáveis.
- A identificação do preposto vem do perfil local já existente.
- A prévia HTML autônoma pode ser aberta localmente; os botões de renderização/exportação exigem navegador moderno com Canvas, Blob e SVG.
- Os testes de navegação Playwright não puderam ser concluídos neste ambiente porque o navegador bloqueou navegação para `localhost` com `ERR_BLOCKED_BY_ADMINISTRATOR`. Os testes JavaScript, a renderização SVG via CairoSVG e a inspeção/renderização do PDF foram concluídos.
