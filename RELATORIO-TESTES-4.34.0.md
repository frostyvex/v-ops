# Relatório de testes — V-OPS 4.34.0

## Resultado automatizado

- 16 suítes JavaScript executadas.
- 153 verificações aprovadas.
- 0 falhas nas suítes JavaScript.
- `node --check` aprovado para os módulos principais e scripts inline extraídos do HTML.
- O teste de compatibilidade antigo `desembarque-imagem-4_32.test.js` foi atualizado para validar o novo renderer 4.34.0, evitando expectativa obsoleta do renderer anterior.

## Cobertura do modelo de desembarque

- Normalização de horário para `HH:MM`.
- Frase operacional atual do V-OPS.
- Agrupamento de destinos compartilhados por veículo.
- Separação de destinos diferentes dentro do mesmo veículo.
- Rodapé com e sem preposto.
- Interpretação do texto manual organizado.
- Validação de dados obrigatórios.
- SVG quadrado com cabeçalho, faixa operacional, cartões e rodapé.
- Blocos azuis idênticos de 300 × 130 unidades para todos os veículos.
- Cartão branco aumenta quando existem passageiros/grupos adicionais, sem aumentar o bloco azul.
- Nomes e destinos longos quebram linha sem reduzir a tipografia.
- Seis veículos aumentam a prancha mantendo o formato quadrado.
- Branding configurável.
- PDF quadrado com imagem incorporada.
- Presença do editor e dos botões PNG/PDF no V-OPS.
- Preservação do cache offline e do módulo de preposto.

## Verificação visual e PDF

- SVG mestre renderizado para PNG 1254 × 1254 e inspecionado visualmente.
- PDF exportado pelo escritor usado no módulo (`makePdf`) e inspecionado: uma página quadrada de aproximadamente 595 × 595 pt.
- PDF renderizado novamente para PNG e inspecionado; sem conteúdo cortado ou deslocamentos relevantes.

## Limitação dos testes de navegador

As suítes Playwright legadas usam um servidor HTTP local. O navegador deste ambiente devolveu `net::ERR_BLOCKED_BY_ADMINISTRATOR` ao navegar para `localhost`, impedindo completar esses testes interativos. Isso não foi tratado como falha do código; requer validação manual do site publicado em Edge/Firefox.
