# V-OPS — versão 4.33.0

## Catálogo compartilhado de aeronaves, modelos e companhias aéreas

Esta atualização adiciona às Configurações uma seção administrativa para manter o vínculo entre prefixo, modelo e companhia aérea.

### Permissões
- Somente a conta Google `frostyvex@gmail.com` pode cadastrar, editar e excluir aeronaves.
- A interface verifica a conta administrativa por meio de `VOPSCloud.isAdmin()`.
- O Firestore continua sendo a autoridade de segurança: as regras existentes permitem escrita em `/config/listas` somente ao administrador com e-mail verificado.
- Usuários da equipe continuam com acesso de leitura conforme a lista `/equipe` já existente.

### Cadastro inicial e migração
- O catálogo inicial inclui todas as aeronaves anteriormente declaradas no código.
- Foi acrescentado `PR-CGO | AW139 | Omni`.
- O mapa fixo anterior foi transformado em dados iniciais. Depois que o catálogo compartilhado é aplicado, alterações e exclusões não são anuladas por uma cópia fixa no código.
- Documentos antigos do Firestore, sem o campo `aeronaves`, são migrados preservando o catálogo local inicial.

### Operações disponíveis
- Cadastrar prefixo, modelo e companhia em um único modal.
- Editar os três campos de um registro existente.
- Excluir com confirmação.
- Recusar prefixos inválidos, campos incompletos e prefixos duplicados.
- Salvar o catálogo no documento compartilhado `/config/listas`.

### Efeito nos voos
O catálogo alimenta as sugestões de modelo e companhia para novos preenchimentos e interpretações. Dados já gravados em voos anteriores não são reescritos retroativamente.

### Compatibilidade
- Preserva os cadastros de empresas e destinos já existentes.
- Preserva a Identificação do Preposto da versão 4.31.3.
- Preserva o Gerador Visual de Desembarque da versão 4.32.0.
- Não exige alteração de `firestore.rules`; as regras já restringem as escritas de `/config/listas` ao administrador.

## Arquivos da aplicação modificados
- `index.html`
- `vops-cloud.js`
- `versao.js`
- `desembarque-imagem.js` (atualização de identificação/comentário da versão)

Também foram atualizados/adicionados testes JavaScript em `tests/`.
