# Instruções de atualização — V-OPS 4.33.0

## Opção A — substituir o site completo
1. Faça backup do repositório atual.
2. Baixe e extraia `v-ops-site-4.33.0-catalogo-aeronaves.zip`.
3. Publique o conteúdo da pasta `v-ops-site` na raiz do repositório GitHub Pages, mantendo a estrutura de pastas.
4. Aguarde a publicação e atualize o navegador com recarga completa.

## Opção B — aplicar o patch
1. Faça backup do repositório atual.
2. Extraia `v-ops-patch-4.33.0-catalogo-aeronaves.zip` diretamente sobre a raiz do site/repositório (os arquivos já estão sem uma pasta-pai `v-ops-site`).
3. Confirme que os caminhos dos arquivos foram preservados.
4. Publique as alterações.

O patch contém os arquivos de aplicação modificados e os testes associados. Não substitua arquivos não incluídos.

## Como administrar o catálogo
1. Entre no V-OPS com a conta Google `frostyvex@gmail.com` (conta verificada).
2. Abra **Configurações**.
3. Localize **Administração · listas compartilhadas**.
4. Na seção **Aeronaves / modelo / cia aérea**, selecione **+ Cadastrar aeronave**.
5. Preencha os três campos e confirme em **OK · Salvar**.
6. Use **Editar** para alterar prefixo, modelo ou companhia; use **Excluir** para remover um registro, após confirmação.

O registro inicial `PR-CGO | AW139 | Omni` é incluído junto com o catálogo legado. Os prefixos antigos também passam a ser administráveis.

## Regras de validação
- Prefixo no formato `AA-AAA`, por exemplo `PR-CGO`.
- Modelo: de 2 a 40 caracteres.
- Companhia: de 2 a 60 caracteres.
- Não são aceitos prefixos duplicados.

## Compartilhamento e permissões
O catálogo é salvo em `/config/listas` usando a integração Firestore já existente. A escrita exige a conta administrativa com e-mail verificado; a leitura pela equipe continua obedecendo à regra existente de membros em `/equipe`. É necessário estar conectado à nuvem para salvar alterações.

Não é necessário publicar novas regras do Firestore: `firestore.rules` não foi alterado porque a regra existente já restringe a escrita ao administrador.

## Observação sobre dados históricos
Editar o vínculo de um prefixo altera as sugestões e os preenchimentos futuros. Não reescreve os registros de voos já salvos, preservando o histórico operacional.
