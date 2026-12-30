# Instruções — V-OPS 4.32.0

## Publicação completa

1. Faça backup do repositório atualmente publicado.
2. Extraia `v-ops-site-4.32.0-gerador-visual-desembarque.zip`.
3. Substitua o conteúdo da raiz do site pelos arquivos da pasta `v-ops-site` extraída, mantendo também as pastas `manual`, `tests` e `vendor`.
4. Publique primeiro em uma cópia de teste do GitHub Pages.
5. Abra o site no Edge e no Firefox, teste PC e celular e confira a prévia do desembarque.
6. Só depois de validar, publique a mesma versão no endereço oficial.

## Aplicação somente do patch

O arquivo `v-ops-patch-4.32.0-gerador-visual-desembarque.zip` contém somente arquivos criados ou alterados nesta atualização, com caminhos relativos à raiz do site. Extraia-o sobre a raiz do repositório, preservando os demais arquivos.

## Prévia independente

Abra `preview-desembarque-4.32.0.html` localmente no Edge/Firefox. O arquivo precisa ficar na mesma pasta que `desembarque-imagem.js`. Ele gera uma imagem de demonstração com quatro veículos usando o mesmo renderer integrado ao V-OPS.

## Arquivos centrais desta atualização

- `index.html` — integração da prévia e dos botões de geração/download.
- `desembarque-imagem.js` — parser de texto estruturado, layout Canvas e exportação PNG.
- `versao.js` — versão 4.32.0.
- `sw.js` — inclusão do renderer no cache offline.
- `tests/desembarque-imagem-4_32.test.js` — testes do novo recurso.
- `tests/preposto-4_31_3.test.js` — teste da identificação do preposto atualizado para a versão corrente.

## Atenção

A versão atual não lê automaticamente screenshots nem usa IA generativa/OCR. O texto dessas imagens precisa ser extraído antes de ser colado. O formulário Teams continua sendo aberto no fluxo externo já existente.
