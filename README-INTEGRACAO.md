# V-OPS Assistant 0.3.2 — bridge V-Drops e anexo por imagem

- Userscript é executado também na página V-OPS hospedada em `frostyvex.github.io`. A detecção usa marcadores DOM do app (`v-drops.js`/manifest), compatível com o contexto isolado do userscript.
- O bridge DOM recebe pacote LIVE e imagem PNG do V-Drops.
- O armazenamento temporário da imagem usa Tampermonkey/Userscripts e expira em até 15 minutos.
- A imagem pode ser encaminhada diretamente do gerador ou colada no V-Drops pela Clipboard API/área de paste.
- A imagem é vinculada ao identificador interno do atendimento para impedir anexação cruzada.
- O Assistant nunca clica em Salvar no SharePoint.
