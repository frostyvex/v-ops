# V-OPS 1.4 — Configuração do Firebase e publicação

Projeto criado: **v-ops** · ID **`v-ops-8aa9f`**
Plano: **Spark (gratuito)** — sem cartão, sem faturamento, sem Blaze.

Tempo estimado: 15 a 20 minutos. Faça na ordem.

---

## 1. Ativar o login Google

A tela que você viu (com "How do I get started?") é a **página inicial** do Authentication: o serviço ainda não foi inicializado neste projeto. Não existe aba "Sign-in method" antes desse clique — é por isso que ela não aparece.

1. Abra <https://console.firebase.google.com/project/v-ops-8aa9f/authentication>.
2. Clique no botão **Começar** (em inglês, **Get started**), no alto da página, ao lado do título "Authentication".
   Esse clique provisiona o serviço e recarrega a página já na aba **Sign-in method** (Métodos de login).
3. Na lista de provedores, clique em **Google**.
4. No painel que abre: chave **Ativar** (Enable) → escolha o seu e-mail em **E-mail de suporte do projeto** → **Salvar**.
5. Ainda em Authentication, aba **Settings** → **Authorized domains** (Domínios autorizados).
   Devem estar na lista: `localhost` e `v-ops-8aa9f.firebaseapp.com`.
6. Clique em **Add domain** e adicione: `frostyvex.github.io`
   (sem `https://`, sem barra no fim). Sem isso o login falha com `auth/unauthorized-domain`.

Atalho: depois do passo 2, a aba de provedores tem endereço próprio —
<https://console.firebase.google.com/project/v-ops-8aa9f/authentication/providers>

Não é preciso exigir domínio `@locatrans.com.br`: qualquer conta Google entra.

---

## 2. Criar o Cloud Firestore

1. Abra <https://console.firebase.google.com/project/v-ops-8aa9f/firestore>.
2. **Criar banco de dados**.
3. Local: `southamerica-east1` (São Paulo) — menor latência no Brasil.
4. Modo: **Produção** (as regras do passo 3 já bloqueiam tudo que não é do dono).
5. **Criar**. A criação leva cerca de 1 minuto.

---

## 3. Publicar as regras de segurança

1. No Firestore, aba **Regras**.
2. Apague o conteúdo e cole o arquivo **`firestore.rules`** inteiro (está na pasta do projeto).
3. **Publicar**.

O que as regras garantem:

| Regra | Efeito |
|---|---|
| `request.auth != null` | ninguém sem login lê ou grava |
| `request.auth.uid == uid` | cada pessoa só entra na própria árvore `/users/{uid}` |
| `match /{document=**} { allow ... if false }` | qualquer outro caminho é negado |
| validação de `id`, `upd`, `schema` | gravação fora do formato é recusada |

O UID vem do token do Firebase, não da interface — trocar o UID no navegador não dá acesso a outra conta.

---

## 4. Preencher a configuração pública

1. Engrenagem ⚙ → **Configurações do projeto** → aba **Geral**.
2. Em **Seus apps**, clique em **`</>`** (Web) → apelido `V-OPS Web` → **Registrar app** (não marque Hosting).
3. O console mostra o bloco `firebaseConfig`. Copie **dois valores**:
   - `apiKey` → linha `apiKey: ""` do arquivo `firebase-config.js`
   - `appId` → linha `appId: ""` do mesmo arquivo
4. Salve o arquivo. Os outros campos (`authDomain`, `projectId`, `storageBucket`) já estão preenchidos com `v-ops-8aa9f`.

Esse bloco é público por natureza — ele aparece no código de qualquer site Firebase. O que protege os dados são as regras do passo 3. **Não** coloque no repositório chaves de conta de serviço, `serviceAccount.json` nem chaves de administrador.

Enquanto `apiKey` e `appId` estiverem vazios, o site abre em **modo somente neste aparelho** e mostra o aviso de configuração pendente — nada quebra e nada é perdido.

---

## 5. Publicar no GitHub Pages

1. Copie para o repositório `frostyvex/painel-voos` (branch `main`) os arquivos:
   `index.html`, `vops-cloud.js`, `firebase-config.js`, `sw.js`, `firestore.rules`, `manifest.webmanifest` e a pasta `vendor/`.
   O `firestore.rules` não é usado pelo site; fica no repositório como documentação da configuração.
2. Commit e push.
3. Em **Settings → Pages**, confirme: branch `main`, pasta `/ (root)`.
4. Aguarde 1 a 2 minutos. O endereço continua <https://frostyvex.github.io/painel-voos/>.
5. Abra o site, faça **Ctrl+Shift+R** (recarregar sem cache) para o service worker novo (`v-ops-1.4.0`) assumir.

O `sw.js` guarda `index.html`, `vops-cloud.js`, `firebase-config.js` e o SDK do Firebase em cache, então o app continua abrindo offline depois da primeira visita.

---

## 6. Testar o login

1. Abra o site em uma janela anônima.
2. **Entrar com Google** → escolha a conta → autorize.
3. O cabeçalho deve mostrar a foto e o nome, e o selo **Sincronizado**.
4. Console do Firebase → Firestore → coleção `users` → deve aparecer o seu UID com a subcoleção `voos`.

Se aparecer erro:

| Mensagem | Causa | Correção |
|---|---|---|
| `auth/unauthorized-domain` | domínio não autorizado | passo 1.5 |
| `auth/operation-not-allowed` | Google desativado | passo 1.3 |
| `auth/popup-blocked` | pop-up bloqueado | o app tenta redirecionamento sozinho; libere pop-ups |
| `permission-denied` | regras não publicadas | passo 3 |
| `resource-exhausted` | cota diária gratuita | o app avisa e mantém tudo local; volta ao normal no dia seguinte |

---

## 7. Estrutura do banco

```
users/{uid}                         (documento raiz — não usado, negado pelas regras)
└── voos/{vooId}
      id        string   igual ao id do voo no app
      upd       number   milissegundos da última gravação (base do conflito)
      dev       string   identificador do aparelho que gravou
      rev       number   versão do documento
      schema    number   1
      data      map      o objeto do voo exatamente como o app salva
      del       number   1 = lápide de exclusão (ausente nos voos ativos)
      conflictOf string  presente só em cópias de conflito
└── meta/prefs
      pm, ce, cg  map/array  memória de edições, empresas e cargos aprendidos
      upd, schema
```

`data` é o mesmo JSON que o app já gravava em `localStorage` (`loc6_<id>`): nada do conteúdo operacional foi remodelado.

---

## 8. Cotas do plano Spark

| Recurso | Gratuito por dia | Uso típico do V-OPS |
|---|---|---|
| Leituras | 50.000 | ~1 por voo aberto e por sincronização |
| Gravações | 20.000 | 1 por alteração salva |
| Exclusões | 20.000 | 1 por voo apagado |
| Armazenamento | 1 GiB | ~10 KB por voo |

Se a cota estourar, o app mostra **Falha na sincronização**, mantém a fila no aparelho e reenvia depois. Nada é descartado e nenhum upgrade é feito automaticamente.
