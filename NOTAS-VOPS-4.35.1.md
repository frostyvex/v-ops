# V-OPS 4.35.1 — Planilha operacional: lote diário, prévia editável e observação

## Novidades

- Adicionado no topo da tela **Voos** o botão **Copiar todos os voos de hoje (N)**.
- A ação reúne os atendimentos operacionais salvos neste navegador/aparelho para a data local atual, ordenados pelo horário programado.
- Mantidos os botões de cópia individual na lista e no relatório rápido.
- A aba **Status do Voo** continua exibindo o bloco de status/relatório antes do bloco **Planilha operacional**.
- A prévia da planilha agora permite editar os campos diretamente, antes da cópia. As alterações ficam em `opPlanilhaOverrides` e não substituem os dados originais do voo.
- `NO SHOW` e `MATERIAL` podem ser revisados na própria prévia com `Sim`/`Não`.
- `OBSERVAÇÃO` ganhou controles `Sim`/`Não`, no padrão visual de RT e Malote. Ao escolher `Sim`, aparece a caixa de texto. O texto aparece na 14ª coluna e é omitido da exportação quando `Não` estiver selecionado.
- Campos sem informação ficam visualmente em branco; foi removido o marcador `— vazio —`.
- A saída mantém as 14 colunas oficiais, 13 TABs por registro e LF entre registros.

## Persistência e escopo

- As edições manuais de exportação ficam no registro local do atendimento, em `opPlanilhaOverrides`.
- A observação usa `opPlanilhaObs` e `opPlanilhaObsOn`.
- O relatório operacional original (`m`, `man`, `op21` etc.) não é reescrito pelas correções específicas da planilha.
- O botão diário reúne dados locais deste aparelho. Não consulta registros de outros dispositivos nem nuvem.

## Mantido fora do escopo

- Integração SharePoint/formulários.
- Integração com V-OPS Assistant.
- Envio automático para planilha online.
- Alterações nos fluxos de Check-in, Status, Desembarque, Perfil do Preposto ou catálogo de aeronaves fora do necessário para a exportação.
