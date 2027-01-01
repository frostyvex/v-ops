# Primeiro teste 0.3.2

1. Atualize o userscript para 0.3.2.
2. Confirme que ele está habilitado tanto no site V-OPS quanto no SharePoint.
3. Gere um relatório no V-OPS.
4. Teste **Copiar imagem para o Teams** e cole no tópico de voo.
5. Teste **Enviar imagem ao V-Drops**. A página deve informar que o Assistant recebeu a imagem.
6. Como alternativa, teste **Colar imagem da área de transferência**. O fluxo oferece botão para ler a Clipboard API e uma área para Ctrl+V/Colar.
7. Abra o formulário MV23 e toque em **Preencher campos e anexar imagem**. Confirme visualmente o PNG em Attachments.
8. Faça a conferência final; não clique em Salvar neste teste.

Se o V-Drops não carregar, a mensagem agora informa o endereço do arquivo `v-drops.js` que falhou. Publique o arquivo na mesma pasta do `index.html` e atualize o cache do site.
