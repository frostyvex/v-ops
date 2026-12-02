# V-OPS 1.4 — Relatório de testes, limitações e funcionalidades preservadas

## Resultado em uma linha

O motor de conta e sincronização passou em **30 de 30 verificações automatizadas** (`node tests/engine.test.js`) e a página carrega sem erros com a configuração do Firebase já preenchida. Os 12 testes de aceitação que dependem de login Google real e de dois dispositivos **ainda não foram executados** — nenhum deles foi declarado como aprovado.

---

## 1. O que foi realmente executado

Comando: `node tests/engine.test.js` · resultado: `Aprovados: 30 · Falhas: 0`

O teste usa um `localStorage` falso e um Firestore falso com a mesma interface do adaptador real, e exercita o código de produção de `vops-cloud.js` (não uma cópia).

**Teste de carregamento da página** (Chromium via Playwright, servidor local, `firebase-config.js` já preenchido):

| Verificação | Resultado |
|---|---|
| Página carrega sem erro de JavaScript no console | ok (0 erros) |
| Tela de acesso aparece (`#vops-gate` visível) | ok |
| Botão "Entrar com Google" ativo (não no estado de configuração pendente) | ok |
| `window.VOPSCloud.versao` = `1.4.0` | ok |
| `window.VOPS_FIREBASE.projectId` = `v-ops-8aa9f` | ok |
| Selo de sincronização oculto antes do login | ok |

| # | Verificação | Resultado |
|---|---|---|
| 1 | Índice do voo (dia, hora, flags) e hash estável | ok |
| 2 | Detecção de 2 voos e 6 passageiros locais | ok |
| 3 | Migração importa 2 voos e mantém os locais intactos | ok |
| 4 | Segunda migração não duplica (2 já importados) | ok |
| 5 | Alteração local chega à nuvem e estado vira Sincronizado | ok |
| 6 | Alteração de outro aparelho é aplicada localmente | ok |
| 7 | Conflito preserva as duas versões e não sobrescreve | ok |
| 8 | Exclusão propaga como lápide e some do aparelho | ok |
| 9 | Conta B começa vazia; dados da conta A seguem na nuvem | ok |
| 10 | Conta A recupera os dados pelo espelho local | ok |
| 11 | Backup válido aceito; arquivo estranho recusado | ok |
| 12 | Importar sem substituir não duplica; adiciona registro novo | ok |
| 13 | Sair limpa voos e memórias, preserva tema, zoom e tabela de equipamentos | ok |
| 14 | Rótulos de estado (Sem conexão / Falha) | ok |

## 2. Os 12 testes obrigatórios do projeto

| Teste | Situação | Evidência |
|---|---|---|
| 1. Entrar com conta Google | **Pendente** | exige `apiKey`/`appId` e domínio autorizado |
| 2. Cadastrar voo e marcar check-in | **Pendente** (interface) | lógica de gravação validada no teste 5 |
| 3. Abrir em outro dispositivo | **Pendente** | exige dois navegadores com Firebase real |
| 4. Registros recuperados | **Pendente** | hidratação validada no teste 10 |
| 5. Alterar no segundo dispositivo | **Pendente** | recebimento validado no teste 6 |
| 6. Isolamento entre contas | **Motor ok** (teste 9) | falta confirmar com dois logins reais |
| 7. Atualizar a página | **Pendente** | sessão persistente configurada (`browserLocalPersistence`) |
| 8. Sair e entrar de novo | **Motor ok** (teste 13) | falta confirmar com login real |
| 9. Migração dos dados locais | **Motor ok** (testes 2–4) | falta conferir a janela de conferência no navegador |
| 10. Perda e retorno de conexão | **Parcial** | fila e estado offline validados; falta simular no navegador |
| 11. Exportar e importar backup | **Motor ok** (teste 11–12) | download real do arquivo não executado |
| 12. Funcionalidades operacionais | **Pendente** | nenhuma linha da lógica operacional foi alterada |

Nada acima foi marcado como aprovado sem execução.

## 3. Limitações encontradas

1. **Configuração do console pendente.** O `firebase-config.js` já está preenchido, mas o provedor Google e o Firestore ainda precisam ser ativados no console. Enquanto isso, o site abre em modo somente neste aparelho.
2. **Conflito resolvido por preservação, não por fusão automática.** Quando o mesmo voo muda em dois aparelhos, a nuvem mantém a versão mais recente e a versão deste aparelho é salva como cópia (`<id>-c<timestamp>`), com aviso na tela. O usuário decide qual apagar. Não há merge campo a campo — seria arriscado em dados operacionais.
3. **Exclusão é lápide, não remoção física.** O documento fica com `del: 1` para que os outros aparelhos saibam apagar. Ocupa espaço mínimo e pode ser limpo manualmente no console.
4. **Cota gratuita.** Se a cota diária do Spark estourar, a sincronização para e o app avisa; a fila continua no aparelho. Não há upgrade automático nem cobrança.
5. **Offline do SDK.** O service worker guarda o SDK do Firebase em cache após a primeira visita. Na primeiríssima abertura sem internet, o login não é possível (limite técnico de qualquer app Firebase).
6. **Sync legado por chave de equipe mantido.** O cartão "Equipe compartilhada" (Apps Script) continua funcionando e é independente da conta Google. Não foi removido para não quebrar quem já usa.
7. **Sem compartilhamento entre contas**, por escopo: cada UID vê só a própria árvore.

## 4. Funcionalidades preservadas

Nenhuma linha foi alterada em: leitura de manifesto (texto, planilha e PDF), detecção de empresa, mudanças digitadas, cálculos de horário e pouso, check-in, status do voo, desembarque MODEC, desembarque Locatrans, regras de passageiros, lista do rádio, comunicações, relatórios, finalizar/reabrir voo, memória de edições, tema, zoom e navegação.

A integração é aditiva: `vops-cloud.js` é um arquivo novo, carregado depois do app, que apenas (a) envolve `save()` e `del()` para avisar a nuvem, (b) hidrata e espelha as mesmas chaves `localStorage` que o app já usava e (c) desenha a tela de acesso, o perfil e o cartão de conta. Se o arquivo for removido, o painel 1.3.0 continua funcionando como antes.

Chaves locais preservadas: `loc6i`, `loc6_<id>`, `loc6_pm`, `loc6_ce`, `loc6_cg`, `loc6_eq`, `loc6t`, `vopsz`.

## 5. Como repetir os testes

```bash
node tests/engine.test.js      # 30 verificações do motor
```

Depois de preencher `firebase-config.js` e publicar as regras, refaça os testes 1 a 12 em dois navegadores (um normal e um anônimo) e registre o resultado neste arquivo.
