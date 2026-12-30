# Atualização V-OPS 4.34.3 — Hierarquia visual do desembarque

## Recomendação
Faça backup da versão atual antes de substituir arquivos. Esta atualização parte diretamente do V-OPS 4.34.2.

## Patch incremental
1. Baixe `v-ops-patch-4.34.3-legibilidade-desembarque.zip`.
2. Extraia o conteúdo diretamente na raiz do repositório/site, preservando os caminhos relativos.
3. Publique os arquivos atualizados.
4. Verifique se `versao.js` indica 4.34.3 e aguarde a atualização do service worker ou recarregue o site com limpeza do cache.

## Projeto completo
O ZIP completo contém a pasta `v-ops-site/`. Use-o somente para substituir a cópia local inteira; preserve o backup antes.

## Conferência
Abra `preview-vetores-4.34.3.html` para conferir o exemplo PR-JBQ e testar exportação PNG/PDF. Depois, no V-OPS, teste um carro com um destino e o carro 146 com destinos diferentes.

## Observação dos testes
As 19 suítes JavaScript foram executadas localmente. Os testes Python de navegador exigem navegação para `localhost`; neste ambiente, o Chromium retornou `ERR_BLOCKED_BY_ADMINISTRATOR` antes de carregar o app. Faça a conferência final no navegador utilizado pela equipe.
