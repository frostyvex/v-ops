# V-Drops 0.1.2 / V-OPS 4.35.3

## Imagem com dois destinos
- **Copiar imagem para o Teams:** copia o PNG para colar no tópico do voo.
- **Enviar imagem ao V-Drops:** transfere o PNG diretamente para o armazenamento temporário do Assistant.
- **Colar imagem da área de transferência:** alternativa se a transferência direta não estiver disponível; usa Clipboard API ou área de paste (Ctrl+V/Colar).
- **Salvar imagem (PNG):** permanece como fallback manual.
- **PDF:** não aparece na interface operacional. O renderer interno antigo é preservado para compatibilidade e testes.

O Assistant 0.3.2 precisa executar também na página V-OPS e no SharePoint. A imagem fica disponível por até 15 minutos. O SharePoint nunca é salvo automaticamente.

## Diagnóstico de carregamento

O Userscript 0.3.2 deve estar habilitado também na página do V-OPS hospedada em `frostyvex.github.io`. Se `window.VDrops` ainda não existir, o botão tenta carregar `v-drops.js` novamente e mostra a URL exata em caso de falha. Antes de transferir, V-Drops verifica se o Assistant 0.3.2 ou superior está ativo na página.
