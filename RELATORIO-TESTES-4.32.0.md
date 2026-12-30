# V-OPS 4.32.0 — Relatório de testes

## Resumo

- Suítes JavaScript executadas: **14**.
- Testes aprovados: **216**.
- Falhas: **0**.
- Sintaxe do novo renderer (`desembarque-imagem.js`): aprovada com `node --check`.
- Sintaxe dos cinco blocos JavaScript embutidos em `index.html`: aprovada com `node --check`.
- Integridade dos arquivos ZIP de entrega: verificada antes da distribuição.

## Cobertura do gerador visual

A suíte `tests/desembarque-imagem-4_32.test.js` contém 21 testes para:

- Formatação e validação de horário `HH:MM`.
- Frase operacional oficial do V-OPS.
- Agrupamento de passageiros por destino compartilhado.
- Separação de destinos diferentes no mesmo veículo.
- Associação entre passageiro e destino no texto manual.
- Rodapé com e sem nome do preposto.
- Validação de dados incompletos.
- Bloco azul de veículo com dimensões fixas.
- Renderização Canvas e exportação PNG.
- Layout quadrado com seis veículos e nomes extensos.
- Configuração de nome e paleta para identidade de outra empresa.
- Inclusão do novo módulo no HTML e no cache offline.

## Suítes executadas

| Suíte | Testes aprovados |
|---|---:|
| `apagar-4_26.test.js` | 7 |
| `comunicacoes-4_24.test.js` | 20 |
| `desembarque-imagem-4_32.test.js` | 21 |
| `destinos-4_8_2.test.js` | 9 |
| `ditado-4_8_1.test.js` | 8 |
| `lembretes-4_22.test.js` | 19 |
| `limpeza-4_11.test.js` | 8 |
| `listas-4_28.test.js` | 13 |
| `livre-4_9.test.js` | 26 |
| `nuvem-4_5.test.js` | 29 |
| `painel-4_23.test.js` | 19 |
| `preposto-4_31_3.test.js` | 26 |
| `radio-4_27.test.js` | 6 |
| `reabrir-4_25.test.js` | 5 |
| **Total** | **216** |

## Validação visual

A página `preview-desembarque-4.32.0.html` foi criada para abrir localmente ou no servidor de teste. Ela usa o próprio arquivo `desembarque-imagem.js`, com um exemplo de quatro veículos e os nomes/destinos fornecidos na solicitação.

Não foi possível executar uma inspeção visual automatizada nesta sessão: o navegador Playwright não tinha o binário necessário disponível e a tentativa com o Chromium do sistema foi bloqueada pelo ambiente ao navegar para o servidor local. Portanto, os testes aprovam a lógica, a estrutura, a geometria e a sintaxe, mas não substituem a conferência visual manual no Edge/Firefox.

## Limites conhecidos da implementação

1. O projeto recebido não possui uma integração de IA generativa nem OCR para imagens. O novo gerador consome os dados estruturados já existentes e aceita texto manual formatado; capturas de tela precisam ter o conteúdo extraído antes de colar.
2. O nome do preposto vem de `VOPSPreposto.get()`. O mecanismo de perfil existente é local ao navegador/dispositivo, sem sincronização entre aparelhos adicionada nesta versão.
3. O formulário Microsoft Teams continua sendo aberto externamente. Esta atualização não adiciona Microsoft Graph nem altera esse fluxo.
4. A identidade inicial é MODEC. O renderer aceita configuração programática de nome e paleta de outra empresa, mas seleção de marca na interface e logotipos oficiais não foram incluídos.

## Resultado

A bateria JavaScript executada passou integralmente. Recomenda-se aplicar primeiro em uma cópia de teste do site e conferir a prévia no Edge/Firefox, tanto em desktop quanto em celular, antes da publicação para a equipe.
