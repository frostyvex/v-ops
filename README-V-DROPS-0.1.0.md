# V-Drops 0.1.0 — integração inicial

## O que foi adicionado
- Novo módulo independente `v-drops.js`.
- Botão flutuante **V-Drops · Preencher SharePoint** na aplicação V-OPS.
- Leitura somente leitura do atendimento ativo por meio de `window.vopsBridge.snapshot()`.
- Pré-visualização dos campos e classificação inicial do tipo de voo.
- Regras iniciais: BAC/BACALHAU e MV27 = Fretado; demais unidades = Regular por padrão, com escolha manual entre Regular, Fretado, Vip, Humanitário e Aproveitamento.
- Escolha do texto do campo Desembarque: Desembarque ou Retorno ao hotel. A intenção é anexar o mesmo relatório visual nos dois casos.
- Pacote LIVE com validade de 15 minutos e destino restrito a MV23 nesta primeira etapa.
- Userscript atualizado para receber pacotes LIVE na página V-OPS e lê-los no formulário SharePoint MV23.
- Perfil do Preposto preparado para sincronização entre dispositivos por documento separado `/users/{uid}/meta/preposto`, usando a conta Google já autenticada no V-OPS. Mantém cache local offline.

## Limitações conhecidas desta entrega
- O envio automático do PNG/PDF do desembarque ainda não está implementado. O V-Drops já distingue o texto “Desembarque” de “Retorno ao hotel”; a próxima etapa é transportar o Blob/PNG produzido pelo módulo existente e anexá-lo no Assistant.
- O mapeamento de alguns subcampos (descrições de malote/no-show/material, horários reais e campos opcionais) precisa ser conferido com dados reais antes de uso operacional.
- A sincronização do Preposto exige que o usuário entre na mesma conta Google do V-OPS em todos os dispositivos e que as regras Firestore publicadas permitam leitura/gravação no documento `meta/preposto` (as regras enviadas já permitem).
- A integração está limitada à unidade MV23 e ao formulário/lista MV23.
- Não houve teste de ponta a ponta em SharePoint real com pacote LIVE. Esta é uma primeira implementação técnica controlada, não uma versão liberada para operação.

## Arquivos alterados
- `index.html`: inclui `v-drops.js` e expõe snapshot somente leitura no bridge existente.
- `v-drops.js`: novo módulo.
- `preposto.js`: cache local e sincronização de perfil.
- `vops-cloud.js`: métodos de leitura/gravação do perfil em documento Firestore separado e chamada de sincronização após login.
- `sw.js`: inclui o novo módulo no cache offline.
- `assistant/vops-assistant.user.js`: recebe pacotes LIVE originados da página V-OPS e os disponibiliza no formulário MV23.
- Cópias `.txt` do userscript sincronizadas.

## Política de segurança operacional
O V-Drops não altera o registro do voo. O Assistant não salva o formulário SharePoint automaticamente. O usuário deve revisar os campos, anexar o relatório e salvar manualmente.
