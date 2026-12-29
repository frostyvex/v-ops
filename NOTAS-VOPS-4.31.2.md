V-OPS — versão 4.31.2 (prévia de ajustes iniciais)

Alterações incluídas:
1. Botão “Gerar Status do Voo”: persiste S.gen imediatamente ao clicar, antes da geração dos três textos.
2. A geração do status ordena uma cópia da seleção de no-show para não alterar a ordem do estado original.
3. Desembarque: instrução mais clara para colar OS e pedir ao V-OPS para separar passageiros por carro/destino.
4. Desembarque: novo painel recolhível para colar o relatório completo já organizado em outra ferramenta/IA. O texto é preservado integralmente, inclusive quando contém quatro ou mais carros; não passa pelo parser de OS.
5. O texto manual pode ser aplicado, atualizado, desativado para voltar ao relatório automático ou apagado. O conteúdo fica no registro do voo.
6. Versão do site atualizada para 4.31.2 para renovar a identificação/cache do PWA.

Validação executada:
- 12 suítes de testes JavaScript existentes: aprovadas.
- 8 verificações estáticas específicas: aprovadas.
- Teste isolado do relatório manual com quatro carros e observação: aprovado.
- 5 blocos JavaScript inline: sintaxe aprovada.
- Não foi possível executar um teste visual completo no navegador neste ambiente; o Chromium local foi bloqueado pelo ambiente. Portanto, o teste final no navegador real ainda é necessário.

Atenção:
- Esta é uma prévia de teste, não publique diretamente sobre a versão ativa antes de testar em uma cópia/branch.
- Não foi feita ainda a reorganização geral de navegação/layout.
- Não foi iniciada a integração direta com Microsoft Graph/SharePoint.
- Os arquivos originais do upload não foram alterados.
