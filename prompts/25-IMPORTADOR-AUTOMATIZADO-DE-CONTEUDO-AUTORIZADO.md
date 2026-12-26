# Fase 25 — importador automatizado de conteúdo autorizado
Leia BASE-COMUM.md. Evolua o importador existente para pipeline real de instalação, staging, revisão, promoção e rollback de pacotes.
Formato de entrada
Defina manifesto versionado com packageId, nome, versão, autor/contribuidores, origem, autorização/licença por recurso, escopo de uso/distribuição, hash, criaturas e formas, referências de sprites, retratos, movimentos, habilidades, stats definidos pelo pacote e mapeamentos de efeitos. Suporte arquivos locais fornecidos pelo responsável, pasta ou ZIP, formatos PNG, JSON, XML de metadados de animação conhecidos e GLB autorizado quando útil. Inclua documentação e um pacote de exemplo totalmente original gerado pelo pipeline existente.
- Implemente adaptadores para formatos tabulares/JSON e spritesheets com metadados tipo AnimData.xml (frame width/height, durações, sequências, offsets e direções). Não depender de layout específico sem validar a versão/estrutura.
- Permita importação de dados factuais fornecidos com o pacote, com aliases, locale, forms, IDs externos opcionais, matching determinístico e conflitos explícitos. Não copiar bases ou textos inteiros não autorizados. Não adivinhar nomes, formas ou animações ausentes.
- Descobrir arquivos na pasta escolhida, mapear metadados automaticamente, calcular hashes, validar referência de arquivos, nomes e créditos. Gerar relatório de ativos válidos, faltantes, não suportados e conflitantes. Permitir manifesto incremental e correção por configuração ao invés de manipulação manual de sprites.
- Implementar import CLI e Studio, dry-run, staging, preview, promoção transacional, versionamento, reimportação idempotente, cache, invalidação, rollback e desinstalação segura. Partidas/replays existentes não devem perder a versão referenciada.
- Validar tamanho, extensão real, zip traversal, symlinks, zip bomb, XML sem entidades externas, duplicação, IDs, paths, hashes, limites e estrutura. Não executar código de pacotes. Não expor diretórios locais a clientes online.
- Conteúdo autorizado somente local pode permanecer fora do build/distribuição pública. Criar ignore e manifestos sem vazar arquivos privados. Exibir origem/créditos na UI.
Testes e aceite
- Instalar pacote original de demonstração via CLI e Studio, sem edição manual, e promovê-lo ao registry.
- Testar importação parcial, formato inválido, dados faltantes, licença/restrição, cache, alteração de versão, colisão, rollback e ausência do pacote.
- Se houver pacote Pokémon autorizado fornecido pelo usuário, executar o fluxo sobre arquivos reais e registrar cobertura. Se não houver, finalizar o suporte genérico, marcar instalação específica NOT_RUN/BLOCKED e documentar como fornecer a pasta, sem buscar ou gerar réplicas.
- Testar que os recursos existentes do modo original permanecem intactos.
