# Fase 28 — menu, escolha de modo e construção de equipes
Leia BASE-COMUM.md. Entregue a experiência de entrada e seleção de catálogo, mantendo o fluxo existente das criaturas originais.
Experiência de entrada
- Home com identidade visual própria. Disponibilizar seleção de experiência (Original e Pacotes de criaturas) e manter o modo original como padrão. Quando existir pacote Pokémon autorizado instalado e validado, identificá-lo pelo nome definido no manifesto no seletor. Se não existir, exibir estado de instalação/indisponibilidade com instruções claras, sem fingir que é jogável.
- Após escolha do catálogo, exibir cardápio de batalha contra bot, batalha local, online, duplas, replays e exploração conforme capacidades realmente implementadas. Não duplicar aplicações ou refazer HUD inteiro. Mudar catálogo não deve exigir recompilar.
- Criar tela de gerenciamento de conteúdo, instalação pelo seletor de arquivos ou pasta local conforme segurança do navegador e servidor local, previews, cobertura e relatório de autorização/créditos. Mostrar pacote/versão, quantidade importada e habilitada, requisitos e erros. Usar fluxo do Asset Studio existente. Ações destrutivas exigem confirmação apropriada; jamais remover original.
- Team Builder filtra apenas criaturas do catálogo escolhido e validado. Busca, filtros, dados e retrato autorizado, seleção de formas, stats, movimentos, itens/habilidades suportados, tamanho, ordem, salvar, editar, export/import seguro. Evitar referência cruzada acidental.
- Integrar tela de combate com namespaced IDs, quatro opções de ataque quando previsto nas regras do formato, HP/status, custo/usos, troca, seleção de alvo, status de turno, confirmação, log e resultado. Exibir nome e arte provenientes do pacote. Manter layout próprio, adaptável e acessível.
- Escolher arena própria e visualização desktop/AR. A escolha de catálogo pode persistir em configurações, mas o modo original deve sempre ser acessível mesmo sem pacote externo.
- UI de versão incompatível, pacote faltante, importação parcial, desinstalação, reconexão e replay com pacote antigo. Não bloquear menu inteiro por asset ausente.
Testes e aceite
- Playwright percorre entrada Original, equipe e batalha até terminar. Alterna ao segundo catálogo de demonstração, monta duas equipes e joga uma partida.
- Verificar isolamento de equipes, export/import cross-catalog rejeitado corretamente, seleção inválida, pacote desativado e retorno ao menu.
- Screenshots desktop e viewports pequenos; corrigir espaços, foco, contraste, controles, overflow, loading, erro e navegação.
- Quando houver pacote Pokémon autorizado, testar o nome do catálogo instalado, seleção de combatente e partida real. Reportar se o modo específico permanece pendente.
