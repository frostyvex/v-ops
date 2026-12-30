# V-OPS 4.34.2 — Relatório de testes

## Resultado
- 18 arquivos de testes JavaScript executados.
- 243 verificações reportadas como aprovadas.
- 0 falhas JavaScript.
- `node --check desembarque-imagem.js`: aprovado.
- `node --check versao.js`: aprovado.
- Prévia SVG convertida para PNG e PDF; PDF renderizado em imagem e inspecionado visualmente.

## Verificações da atualização
- Símbolo MODEC fornecido pelo usuário embutido no SVG final.
- Vetores de carro, pessoa, grupo de pessoas e helicóptero incorporados ao renderer.
- Os vetores não dependem de caminhos externos ou de rede durante a exportação.
- O símbolo MODEC e o wordmark têm espaço separado.
- O ícone de helicóptero tem margem interna na caixa azul; o divisor vermelho vertical anterior foi removido.
- Ícone de grupo e título da tarja mantêm espaço livre entre si.
- Ícones individuais dos passageiros mantêm distância fixa em relação aos nomes.
- Ícone de carro permanece dentro do bloco azul fixo de 300 × 130, separado do rótulo CARRO.
- Cartões azuis, grupos de destinos, nomes, rodapé e composição quadrada permanecem preservados.
- O PDF de amostra manteve uma página quadrada sem cortes ou sobreposições na inspeção renderizada.

## Limitação de validação
O teste de navegação Playwright no site local não pôde ser concluído: o navegador retornou `ERR_BLOCKED_BY_ADMINISTRATOR` ao acessar `localhost`. Portanto, a navegação integral no Edge/Firefox e a exportação real pelo Canvas do navegador ainda precisam ser conferidas na publicação de teste. A conversão visual SVG → PNG/PDF foi inspecionada separadamente.

## Arquivos funcionais alterados
- `desembarque-imagem.js`
- `versao.js`
- Testes de versão atualizados e novo teste de vetores.
- `assets/source-vectors/` guarda os originais enviados para manutenção futura.

Nenhuma regra de check-in, status de voo, catálogo administrativo, identificação do preposto ou integração Microsoft foi alterada nesta microatualização.
