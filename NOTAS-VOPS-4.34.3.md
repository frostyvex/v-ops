# V-OPS 4.34.3 — Hierarquia visual do desembarque refinada

## Objetivo
Aproximar o Gerador Visual de Desembarque da segunda referência visual aprovada pelo usuário, preservando a marca MODEC e os vetores oficiais enviados.

## Ajustes
- Nomes dos passageiros com tipografia maior (30 px) e peso forte (800).
- Destinos com tipografia em negrito e quebras editoriais para locais recorrentes, sem cortar nomes.
- Bloco azul de veículo com composição horizontal: ícone à esquerda, “CARRO” e número à direita.
- Bloco azul mantido fixo em 300 × 130 px, mesmo quando o cartão branco aumenta para acomodar mais passageiros/destinos.
- Barra vertical vermelha restaurada entre bloco do veículo e lista de passageiros.
- Silhuetas de pessoa e grupo derivadas dos vetores enviados, removendo apenas as placas/fundos quadrados.
- Faixa do voo dividida em duas linhas equilibradas para que o horário não fique isolado.
- Tarja “INFORMAÇÕES DE DESEMBARQUE – MODEC” com o símbolo de grupo à esquerda e detalhe vermelho à direita.
- Rodapé dinâmico do preposto mantido.

## Preservação
- Catálogo administrativo de aeronaves, modelos e companhias preservado.
- Perfil do Preposto preservado.
- Check-in, Status do Voo e demais módulos não alterados.
- PNG e PDF continuam saindo do mesmo SVG mestre.

## Artefatos
- `desembarque-imagem.js`: renderer atualizado.
- `preview-vetores-4.34.3.html`: prévia autônoma com botões PNG/PDF.
- `tests/desembarque-legibilidade-4_34_3.test.js`: regressões específicas para legibilidade.
