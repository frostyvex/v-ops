# Relatório de testes — V-OPS 4.33.0

## Resultado resumido

- Suítes JavaScript: **15 aprovadas**.
- Verificações/assertivas JavaScript contabilizadas: **231 aprovadas** (144 linhas `ok -` + 87 linhas `OK `).
- Falhas nas suítes JavaScript: **0**.
- Verificação de sintaxe: aprovada para `vops-cloud.js`, `desembarque-imagem.js`, `versao.js` e os cinco blocos JavaScript inline extraídos de `index.html`.
- Integridade dos arquivos ZIP: verificada após empacotamento.

## Cobertura da nova funcionalidade

Os testes `tests/aeronaves-4_33.test.js` verificam:
- Normalização de prefixo e preservação dos três campos.
- Recusa de campos inválidos.
- Deduplicação de prefixo.
- Presença do registro `PR-CGO | AW139 | Omni`.
- Migração do catálogo legado.
- Atualização e remoção efetiva do mapa em uso.
- Restrição da interface à conta administrativa.
- Existência dos três campos no modal.
- Recusa de duplicidade e edição do registro existente.
- Confirmação de exclusão.
- Persistência no documento Firestore compartilhado.
- Compatibilidade com documentos anteriores sem `aeronaves`.
- Preservação das listas de empresas e destinos e dos módulos existentes.

## Limitação da validação visual

A automação de navegador não conseguiu navegar para o site local de teste: o ambiente bloqueou a navegação com `net::ERR_BLOCKED_BY_ADMINISTRATOR` antes da execução dos cenários. Portanto, os testes JavaScript e de sintaxe passaram, mas a validação visual/interativa final precisa ser feita no Edge ou Firefox após publicar em um ambiente de teste.

## Segurança

`firestore.rules` foi inspecionado e não precisou de alteração. A regra existente permite escrita em `/config/listas` somente ao endereço `frostyvex@gmail.com` com e-mail verificado; a UI também verifica `VOPSCloud.isAdmin()`. A segurança efetiva permanece no Firestore, não apenas na interface.
