# V-OPS — versão 4.31.3

Microatualização: **Identificação do Preposto**.

## Alterações

1. Adicionada identificação obrigatória do preposto para qualquer navegador/aparelho que ainda não tenha um nome válido salvo. Isso inclui usuários que já utilizavam versões anteriores do V-OPS.
2. O nome deve conter pelo menos duas partes (nome e sobrenome), com limite de 80 caracteres. Aceita acentos, partículas, hífen e apóstrofo; rejeita campo vazio, apenas uma palavra, tokens inválidos e marcação HTML.
3. A identificação é armazenada em `localStorage`, separada dos registros dos voos, e permanece após reabrir o site.
4. Adicionada a seção **Perfil do Preposto** em Configurações, permitindo corrigir ou alterar o nome.
5. Criada a API central `window.VOPSPreposto.get()` / `getName()` para os módulos do V-OPS consultarem a identificação sem duplicar a lógica.
6. Atualizada a versão para 4.31.3 e incluído `preposto.js` no cache offline do service worker.

## Comportamento para quem já usa o V-OPS

Na primeira abertura da versão 4.31.3 em cada navegador/aparelho, o sistema procura a chave `vops_preposto_nome`. Como ela ainda não existe nas instalações anteriores, todos os usuários existentes sem um nome salvo verão o formulário obrigatório. Após salvar, o formulário não volta a bloquear o acesso naquele navegador/aparelho. O nome pode ser editado em **Configurações → Perfil do Preposto**.

O perfil fica salvo localmente. Em outro navegador ou aparelho, será solicitado novamente. Não foi feita sincronização do nome com a conta Google/Firebase.

## Escopo e limitações confirmadas na versão recebida

- O projeto recebido possui autenticação Google/Firebase para sincronização de voos, mas não possui integração Microsoft Graph/Forms/Teams.
- Os formulários Microsoft abertos em páginas externas não podem ser preenchidos automaticamente pelo código atual.
- O Apps Script atual sincroniza dados de colaboradores (empresa, cargo, telefone e listas auxiliares); não recebe atualmente um campo de preposto para planilhas operacionais.
- `window.VOPSPreposto.get()` fica disponível como fonte única para conectar às integrações futuras. Esta microatualização não altera o fluxo externo do Teams nem modifica a planilha existente.

## Arquivos alterados/adicionados

- `index.html` — carrega o módulo, contém o diálogo obrigatório e mostra o cartão de perfil em Configurações.
- `preposto.js` — validação, armazenamento local, exibição do diálogo, edição e API central.
- `versao.js` — versão 4.31.3.
- `sw.js` — inclui `preposto.js` no cache do PWA.
- `tests/preposto-4_31_3.test.js` — testes novos.
- `NOTAS-VOPS-4.31.3.md` — este relatório.

## Validação

- 13 suítes JavaScript do projeto executadas: **195 verificações aprovadas, 0 falhas**.
- Suíte específica do preposto: **26 testes aprovados**.
- Sintaxe dos 5 blocos JavaScript inline de `index.html`: aprovada com `node --check`.
- Sintaxe de `preposto.js`: aprovada com `node --check`.
- Teste visual automatizado em navegador: não concluído. O Chromium iniciou, mas a navegação local foi bloqueada pelo ambiente (`ERR_BLOCKED_BY_ADMINISTRATOR`). É necessário fazer a conferência final no Edge/Firefox após publicar em uma cópia de teste.

## Como consultar o nome em módulos futuros

```js
const nomePreposto = window.VOPSPreposto.get();
```

A função retorna o nome validado ou uma string vazia caso ainda não exista identificação válida.
