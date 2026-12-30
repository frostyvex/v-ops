# V-OPS 4.35.5 — promoção para produção

## Escopo
- Publicação do V-Drops na aplicação principal `frostyvex/v-ops`.
- Painel global de diagnóstico 🐞 mantido em todas as páginas do V-OPS.
- Atualização do Assistant de produção para 0.3.4, com correspondência exclusiva ao endereço principal e ao SharePoint MV23.
- Cache-busting explícito para `versao.js`, `v-drops.js`, `vops-diagnostics.js` e Service Worker.
- A tela inicial contém o cartão V-Drops · SharePoint.
- V-Drops oferece Salvar PNG, Copiar imagem para o Teams, Enviar imagem ao V-Drops e Colar imagem da área de transferência.

## Segurança operacional
- O Assistant não salva o formulário SharePoint.
- A cópia Beta não está incluída neste pacote.
- O Firebase de produção foi preservado da fonte V-OPS enviada pelo usuário.
- Não há alterações nas regras de negócio dos módulos operacionais nesta etapa.

## Versão
A versão exibida é originada por `versao.js`, agora 4.35.5. O `index.html` referencia esse arquivo com query de versão e registra `sw.js?v=4.35.5` para disparar atualização do Service Worker e criar um cache `vops-prod-v-ops-4.35.5`.
