# Publicação V-OPS 4.35.5 — produção

Destino: `frostyvex/v-ops` (somente repositório principal).
Site: https://frostyvex.github.io/v-ops/

## Antes de substituir
1. Guarde uma cópia local da versão atualmente publicada no GitHub.
2. O arquivo `V-OPS_ROLLBACK_BASE_4.35.1_ORIGINAL.zip` desta entrega é cópia exata do ZIP 4.35.1 enviado pelo usuário; ele é um ponto de restauração de código conhecido, mas não garante ser byte a byte a versão que estava hospedada caso tenham ocorrido alterações posteriores diretamente no GitHub.
3. Não publique este pacote no repositório `v-ops.beta`.

## Publicar
1. Extraia o ZIP de produção.
2. Envie todo o conteúdo extraído diretamente para a raiz de `frostyvex/v-ops`, substituindo arquivos existentes.
3. Não crie uma pasta externa dentro do repositório.
4. Confirme que `index.html`, `versao.js`, `sw.js`, `v-drops.js` e `vops-diagnostics.js` aparecem lado a lado na raiz.
5. Confirme que `assistant/vops-assistant.user.js` e `.txt` estão na pasta `assistant/`.

## Verificação após GitHub Pages publicar
- https://frostyvex.github.io/v-ops/versao.js?v=4.35.5 deve mostrar `self.VOPS_VERSAO='4.35.5'`.
- https://frostyvex.github.io/v-ops/v-drops.js deve abrir código JS.
- https://frostyvex.github.io/v-ops/vops-diagnostics.js deve abrir código JS.
- Abrir o app e confirmar `Versão 4.35.5` na tela inicial e no menu.
- Confirmar cartão `V-Drops · SharePoint` na tela inicial.
- Instalar/atualizar o Assistant 0.3.4 somente depois de confirmar a página principal publicada; no SharePoint, conferir o marcador de versão 0.3.4.

## Rollback
Se houver problema, restaurar o conteúdo do backup conhecido e publicar novamente. Depois, fechar as abas antigas e reabrir o site para ativar a versão restaurada. O service worker criará cache pelo número de versão.
