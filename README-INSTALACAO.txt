V-OPS Assistant Beta 0.3.2 — instalação e integração
====================================================

ARQUIVOS DO REPOSITÓRIO v-ops.beta
- index.html
- assistant/vops-assistant.user.js
- assistant/vops-assistant.user.js.txt
- assistant-beta.html e demais arquivos existentes do Beta

VERSÕES
- Página de instalação/diagnóstico: 0.3.2
- Userscript: 0.3.2
- V-Drops: 0.1.2 (módulo incluído no V-OPS 4.35.3)

NOVIDADES 0.3.2
- Userscript também executa na página do V-OPS, detectada por marcadores DOM do próprio aplicativo.
- A comunicação DOM funciona no contexto isolado do gerenciador de scripts.
- Recebe imagem temporária enviada diretamente pelo V-Drops.
- O V-OPS oferece leitura da área de transferência e área de colagem (Ctrl+V/Colar) como alternativa.
- A imagem fica no gerenciador de scripts por até 15 minutos.
- A anexação compara o identificador interno do atendimento para impedir o uso acidental de imagem de outro voo.
- O preenchimento e a anexação continuam sob comando do usuário; o Assistant nunca salva o item.

SAFARI / IPHONE
- Userscripts: https://apps.apple.com/br/app/userscripts/id1463298887
- Ative a extensão em Ajustes > Apps > Safari > Extensões.
- Configure a pasta do Userscripts e permita acesso somente aos sites V-OPS e SharePoint necessários.
- A tela de código do arquivo .user.js é esperada; a confirmação de instalação deve ser feita pelo menu da extensão.

AMBIENTES TESTADOS EM VERSÕES ANTERIORES
- Microsoft Edge no PC Windows: preenchimento e conferência aprovados na 0.2.5/0.2.4; a imagem da 0.3.2 ainda precisa de teste.
- Firefox Android no Galaxy S24+: preenchimento e conferência aprovados na 0.2.5/0.2.4; a imagem da 0.3.2 ainda precisa de teste.
- Safari no iPhone 13: preenchimento e conferência aprovados com Userscripts na 0.2.5; o bridge/clipboard da 0.3.2 ainda precisa de teste.
- Tablet Android: preenchimento e conferência aprovados em teste anterior; identificação do formato do dispositivo foi genérica.

PUBLICAÇÃO
1. Atualize os arquivos no repositório Beta preservando a estrutura.
2. Faça Commit changes e aguarde o GitHub Pages publicar.
3. Atualize o Userscript para 0.3.2 nos gerenciadores de scripts.
4. Confirme que ele está habilitado tanto no domínio GitHub Pages do V-OPS quanto em modec.sharepoint.com.
5. Teste a transferência de imagem antes de anexar qualquer registro real.

SEGURANÇA
- Nenhuma credencial é solicitada ou armazenada pelo userscript.
- Dados e imagens temporários expiram após 15 minutos.
- O Assistant não usa Graph API nem solicita consentimento administrativo.
- O Assistant nunca clica em Salvar no SharePoint.
