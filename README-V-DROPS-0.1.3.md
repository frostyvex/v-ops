# V-Drops 0.1.3 / V-OPS 4.35.4

## Acesso na aplicação principal
- V-Drops tem entrada própria na tela Início e botão flutuante durante as telas do app.
- A tela prepara os dados do voo ativo para a lista SharePoint MV23.
- O Assistant é um userscript separado e precisa estar ativo no mesmo perfil do navegador.

## Diagnóstico global
- Ícone 🐞 no cabeçalho em todas as telas da aplicação (a navegação interna é SPA).
- Registra erros JavaScript, promises rejeitadas, falhas de recursos/rede, conexão e eventos explícitos de V-Drops/Teams/clipboard.
- Mantém até 400 eventos por até 7 dias no próprio dispositivo.
- Botão Copiar relatório permite enviar o diagnóstico.
- Não registra manifesto nem valores de campos operacionais.

## Imagem
- Copiar imagem para Teams continua disponível para colar no tópico.
- Enviar imagem ao V-Drops transfere ao Assistant.
- Colar imagem da área de transferência é alternativa.
- Salvar PNG permanece como fallback manual.
- O PDF não é apresentado na interface operacional.

## Segurança operacional
O V-Drops não salva o formulário SharePoint. O usuário confere e salva manualmente.
