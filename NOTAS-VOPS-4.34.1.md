# V-OPS 4.34.1 — Faixa de identificação do voo

## Alterações
- Substituída a aparência preta/amarela da faixa superior por uma apresentação alinhada à paleta dinâmica do V-OPS.
- A faixa usa tokens de tema existentes (`--sf`, `--bd`, `--cd`, `--tx`, `--pr`, `--p2`, `--ac`), acompanhando os modos claro e escuro.
- Removido o elemento de quebra artificial que fazia a faixa ocupar duas linhas em dispositivos móveis.
- Definido `flex-wrap: nowrap`, `white-space: nowrap`, truncamento seguro para segmentos longos e tipografia/espaçamento compactos no celular.
- Preservada a informação de unidade, local, horário e prefixo; o título da aba continua sincronizado com os dados do voo.
- Nenhuma regra operacional, cadastro, armazenamento ou formulário foi alterado.

## Arquivos
- `index.html`
- `versao.js`
- `tests/desembarque-imagem-4_34.test.js` (expectativa da versão atualizada)
- `tests/faixa-voo-4_34_1.test.js` (novos testes da faixa)

## Compatibilidade
A faixa usa as variáveis globais de tema já existentes e funciona nos modos claro e escuro. Em telas estreitas, mantém os segmentos na mesma linha; se um nome de local for excepcionalmente longo, somente esse texto pode ser truncado visualmente, preservando horário e prefixo.
