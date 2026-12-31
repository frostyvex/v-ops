# V-OPS — Instruções para agentes de desenvolvimento

> **Leia primeiro o guia do projeto:** https://github.com/frostyvex/v-ops-guia (`GUIA-PARA-IAS.md`). O repositório é privado: se não tiver acesso, peça ao dono do projeto. Não copie o conteúdo dele para cá.

## Objetivo e escopo
Este repositório contém o V-OPS, aplicação de operações de voo e solo, incluindo módulos de check-in, status de voo, desembarque, geração de imagem, planilha operacional, V-Drops e V-OPS Assistant (userscript Tampermonkey para SharePoint MODEC).

O Codex pode trabalhar no projeto completo. O escopo inicial de execução deve priorizar auditoria, testes e correções isoladas, sem alterar a produção.

## Regra de proteção da produção
- Nunca faça commits diretamente na branch `site` sem autorização explícita e revisão final.
- Nunca publique, faça merge, force-push, altere GitHub Pages ou atualize a branch `site` como parte de uma tarefa de desenvolvimento sem autorização explícita.
- Antes de editar, confirme a branch atual e leia o estado mais recente dos arquivos envolvidos.
- Use branches de trabalho isoladas. A branch de backup `backup/site-before-vdrops-2026-12-30` deve permanecer intacta.
- Não faça reset, rebase destrutivo, force-push, remoção de branches ou substituição ampla de arquivos.
- Antes de qualquer integração, apresente um resumo dos arquivos alterados, o diff, testes executados, limitações e riscos. Aguarde autorização para publicar.

## Preservação do projeto
- Não reconstrua a aplicação nem substitua arquivos inteiros para corrigir problemas localizados.
- Não altere módulos visuais, layout, identidade, check-in, status de voo ou desembarque quando a tarefa for restrita a V-Drops/Assistant.
- Preserve contratos de dados, nomes de campos, chaves de armazenamento, IDs do SharePoint, rotas, interfaces públicas e compatibilidade, salvo quando a alteração for necessária e documentada.
- Prefira mudanças pequenas, aditivas e reversíveis.
- Não remova funcionalidades existentes nem código de fallback sem demonstrar que é seguro.
- Verifique mudanças recentes do repositório antes de editar, pois outros trabalhos visuais podem ocorrer em paralelo.

## Regras operacionais
- Horários devem usar formato de 24 horas `HH:MM`; nunca usar `12H45`.
- Não inferir dados operacionais ausentes. Diferencie campo vazio/desconhecido de uma resposta explícita "Não".
- Tipos de voo SharePoint: Regular, Fretado, VIP, Humanitário e Aproveitamento. BAC/BACALHAU, MV27 e TEMIS são Fretado. As demais, inclusive MV32 e MV33, são Regular por padrão (mais de 90% dos voos). Qualquer unidade MODEC ou SBM pode ter voo fretado, VIP ou comitiva. Sugestões devem permanecer editáveis; não automatize classificações incertas.
- Humanitário corresponde a problemas pessoais ou de saúde que não configuram urgência de retorno. Aproveitamento corresponde ao uso de assentos disponíveis para passageiros adicionais. VIP é seleção manual.
- A configuração de unidade MV27 é 2h30; não reintroduzir 2h36.
- FPIB, FPMR, FPPA e FPSA são rotas SBM, não unidades MODEC.

## V-Drops e V-OPS Assistant
- V-Drops prepara dados e transfere pacotes/imagens; não salva o item SharePoint e não deve clicar em Salvar/Enviar no formulário.
- O Assistant preenche campos e auxilia o anexo sob ação do usuário; nunca submeta o formulário automaticamente.
- Preserve a associação da imagem ao atendimento e à unidade, a expiração do payload (atualmente 15 minutos) e a validação de tamanho/formato (atualmente limite de 8 MB), salvo revisão justificada.
- Evite anexar imagem a atendimento diferente. Valide metadados e estado da transferência.
- Mantenha o fluxo de copiar imagem para Teams e o envio ao Assistant como destinos independentes da mesma imagem.
- Preserve alternativas de clipboard/paste e fallback de salvar PNG.
- Não presuma que o people-picker do SharePoint foi selecionado apenas porque o texto do Preposto foi preenchido. Registre e teste separadamente a seleção da sugestão.
- Não introduza autenticação Microsoft/Graph/Entra nem dependências corporativas sem autorização e análise de viabilidade.
- O Preposto deve poder persistir entre dispositivos usando infraestrutura existente quando apropriado; não misture dados de perfil com registros operacionais `loc6_*`.

## Segurança e dados
- Não registre, copie para fixtures públicas ou exponha dados pessoais reais, manifestos, credenciais, tokens, cookies, IDs de usuários ou dados corporativos sensíveis.
- Use dados sintéticos nos testes e exemplos.
- Nunca grave credenciais ou segredos no repositório.
- Não faça chamadas ou ações em formulários SharePoint reais que possam criar, alterar ou salvar registros sem autorização explícita.
- Não trate um teste de preenchimento como prova de que o salvamento ou anexo foi concluído.

## Testes e validação
- Primeiro leia a documentação e os módulos relacionados antes de editar.
- Identifique a origem de cada campo e o formato esperado pelo SharePoint.
- Execute testes automatizados e verificações estáticas disponíveis; não invente que testes foram executados.
- Para mudanças de userscript, verifique os metadados, versões, domínios `@match`, bridge DOM, expiração, compatibilidade desktop/mobile e ausência de submissão automática.
- Para mudanças de service worker/cache, avalie impacto no cache e versionamento; não incremente versão de produção em branch de trabalho sem plano explícito.
- Relate claramente testes não executados, limitações do ambiente e validações que dependem de teste manual.
- Não declare compatibilidade com Edge, Firefox, Safari, Android ou iOS sem evidência de teste correspondente.

## Documentação e colaboração
- Respeite o idioma e a terminologia do projeto; documentação e mensagens operacionais devem ser em português brasileiro quando apropriado.
- Antes de mudanças abrangentes, proponha um plano curto e liste os arquivos que pretende alterar.
- Atualize documentação apenas quando ela ficar efetivamente desatualizada pela mudança.
- Não apague notas históricas ou relatórios de auditoria sem autorização.
- Se houver conflito entre instruções do usuário e este arquivo, siga a instrução explícita mais recente do usuário, desde que não viole segurança ou integridade do projeto.
