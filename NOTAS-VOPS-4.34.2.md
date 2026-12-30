# V-OPS 4.34.2 — Vetores e identidade MODEC

## Alterações
- Substituída a marca MODEC desenhada por aproximação pelo símbolo oficial enviado pelo usuário, mantendo o wordmark MODEC ao lado.
- Substituídos os pictogramas de carro, pessoa, grupo de pessoas e helicóptero pelos vetores SVG fornecidos.
- Vetores e símbolo foram incorporados diretamente ao renderer, sem dependência de rede ou arquivos externos durante exportação.
- Removido o divisor vermelho vertical ao lado do helicóptero.
- Revistos tamanhos, alinhamentos e margens internas para impedir contato visual entre ícones, textos e bordas.
- Mantidos o modelo mestre, o layout Design B, os cartões fixos dos veículos, os destinos agrupados, a exportação PNG/PDF e as demais funcionalidades anteriores.

## Arquivos
- `desembarque-imagem.js`
- `versao.js`
- `tests/desembarque-imagem-4_34.test.js` (expectativa da versão atualizada)
- `tests/desembarque-assets-4_34_2.test.js`

## Observações
A marca fornecida é o símbolo circular MODEC; o texto MODEC permanece como wordmark tipográfico separado. O renderer continua pronto para futura troca de identidade por empresa, sem alterar os dados operacionais.
