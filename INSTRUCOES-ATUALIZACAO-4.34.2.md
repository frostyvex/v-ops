# Atualização V-OPS 4.34.2 — Vetores e marca MODEC

## Recomendada: pacote completo
1. Faça backup da versão 4.34.1.
2. Extraia `v-ops-site-4.34.2-vetores-modec.zip`.
3. Publique o conteúdo da pasta `v-ops-site` na raiz do repositório GitHub Pages.
4. Aguarde a publicação e atualize o navegador. Se o dispositivo mantiver os arquivos antigos, feche/reabra o site para permitir que o service worker use a versão nova.

## Atualização incremental
1. Extraia `v-ops-patch-4.34.2-vetores-modec.zip` diretamente na raiz do repositório, preservando os caminhos.
2. Confirme que `desembarque-imagem.js`, `versao.js`, os testes e a pasta `assets/source-vectors/` foram atualizados.
3. Publique a atualização.

## Verificação visual
- Abra `preview-vetores-4.34.2.html` no navegador para ver o exemplo PR-JBQ.
- Compare a imagem com o modelo aprovado.
- Confira o símbolo MODEC, os quatro vetores e o afastamento entre ícones, nomes, textos e bordas.
- Gere PNG e PDF dentro do V-OPS.
- Confira a geração em desktop e celular antes de disponibilizar para toda a equipe.

## Observação técnica
Os vetores e o símbolo foram embutidos no `desembarque-imagem.js`. A pasta `assets/source-vectors/` conserva os arquivos originais recebidos para facilitar futuras alterações; a renderização não depende de buscar esses arquivos em rede.
