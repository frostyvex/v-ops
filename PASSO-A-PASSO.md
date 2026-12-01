# Painel de Voos Locatrans · publicar, instalar e compartilhar

Arquivos desta pasta
- `index.html` · o painel (versão 8.0)
- `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png` · fazem o painel virar app e funcionar sem internet
- `apps-script.gs` · só para a parte 4 (dados compartilhados entre os celulares)

---

## Parte 1 · Publicar no GitHub Pages (grátis, uns 10 minutos)

1. Crie uma conta em **github.com** (grátis).
2. Canto superior direito: **+ → New repository**. Nome: `painel-voos`. Marque **Public**. Toque em **Create repository**.
3. Na página do repositório, toque em **uploading an existing file**. Arraste estes 5 arquivos: `index.html`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`. Depois **Commit changes**.
4. Vá em **Settings → Pages**. Em *Source* escolha **Deploy from a branch**. Em *Branch* escolha **main** e a pasta **/ (root)**. Toque em **Save**.
5. Espere 1 ou 2 minutos. Aparece o link: `https://SEU-USUARIO.github.io/painel-voos/`. Abra e teste. Esse é o link que você manda para os colegas.

Atenção
- Repositório público = qualquer pessoa pode **ler o código** (lista de empresas, nomes de analistas). Nenhum dado pessoal de colaborador fica no repositório.
- O GitHub Pages grátis exige repositório público. Confira os termos atuais do GitHub.

## Parte 2 · Instalar no celular (vira um app com ícone)

- **Android (Chrome):** menu ⋮ → **Instalar app** (ou *Adicionar à tela inicial*).
- **iPhone (Safari):** botão Compartilhar → **Adicionar à Tela de Início**.

Abra uma vez com internet. Depois disso o painel abre também **sem internet**. No iPhone, o Safari pode apagar dados de sites que ficam muito tempo sem uso; instalado na tela inicial costuma ser mais seguro.

## Parte 3 · Atualizar a versão

1. No repositório: **Add file → Upload files**, arraste o novo `index.html` (e os outros, se eu avisar) e faça **Commit**.
2. Em 1 ou 2 minutos os celulares pegam a versão nova na próxima abertura **com internet**.
3. Se um celular insistir na versão antiga: feche o app e abra de novo.
4. Quando eu mudar o `sw.js`, o número `VERSAO` dentro dele também muda. Suba o arquivo junto.

## Parte 4 · Dados compartilhados entre os celulares (opcional)

O que é compartilhado: **empresa, cargo e telefone** de cada colaborador e as **empresas novas**. Quando um colega corrige, os outros recebem. Vale a edição mais recente.

1. Em **sheets.google.com** crie uma planilha em branco. Nome: `Painel Voos Equipe`.
2. **Extensões → Apps Script**. Apague o que estiver lá, cole o conteúdo de `apps-script.gs` e salve.
3. Ícone de engrenagem (**Configurações do projeto**) → **Propriedades do script → Adicionar propriedade**: nome `CHAVE`, valor = uma senha da equipe (uma frase que só vocês saibam).
4. **Implantar → Nova implantação → App da Web**. *Executar como*: **Eu**. *Quem pode acessar*: **Qualquer pessoa**. Toque em **Implantar** e autorize. Se aparecer "app não verificado", toque em **Avançado → Acessar**. **Copie a URL** (termina em `/exec`).
5. No GitHub, abra `index.html`, toque no lápis, procure `const SYNC_URL=''` e cole a URL entre as aspas. **Commit**.
6. **Sem digitar nada:** mande para cada colega, pelo WhatsApp, o link com a chave no final: `https://SEU-USUARIO.github.io/painel-voos/?k=SUACHAVE`. Na primeira abertura a chave é salva no aparelho e some do endereço. (Use só letras e números na chave.) Quem preferir pode abrir o link normal e digitar a chave no cartão **Equipe compartilhada**.
7. Teste: edite um telefone num celular e, no outro, toque em **Sincronizar agora**.

**Ninguém precisa abrir a planilha.** Os colegas só usam o painel (lápis → Salvar). Ele envia sozinho, em segundo plano, e recebe o que os outros mudaram.

Dicas
- Você também pode **editar a planilha à mão** (aba *Colaboradores*): basta digitar o nome, a empresa, o cargo e o telefone. A hora e a chave são preenchidas sozinhas e a mudança chega aos celulares.
- Se mudar o código do Apps Script depois: **Implantar → Gerenciar implantações → lápis → Versão: Nova versão**. Senão a URL continua com o código antigo.
- Sem internet, o que o colega editar fica numa fila no aparelho e é enviado quando a conexão voltar.

## Parte 5 · Privacidade (importante)

- Nome e telefone de colaboradores são **dados pessoais** (LGPD). Combine com a empresa antes de usar e guarde só telefones de contato de trabalho.
- A chave **não é segurança forte**: quem tiver a chave e a URL consegue ler e escrever. Troque a chave (propriedade `CHAVE` + avisar a equipe) quando alguém sair.
- A planilha é sua: você vê tudo e pode apagar linhas ou a planilha inteira.

## Problemas comuns

- **"Chave incorreta":** a chave digitada não é igual à propriedade `CHAVE`. Toque em *Trocar chave*.
- **Não sincroniza:** confira se a URL termina em `/exec` e se *Quem pode acessar* está como **Qualquer pessoa**.
- **Cartão "Equipe compartilhada" não aparece:** `SYNC_URL` está vazio no `index.html`.
- **Não instala como app:** abra pelo link `https://` do GitHub Pages (não pelo arquivo baixado).
