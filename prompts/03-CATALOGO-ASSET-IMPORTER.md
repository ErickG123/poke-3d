# Fase 03 — catálogo de conteúdo e importador

Leia BASE-COMUM.md. Implemente um catálogo versionado, validado e consumível pela aplicação, com recursos originais e extensão por pacotes autorizados.

## Domínio e contratos

Defina IDs estáveis e JSON schemas para criaturas, variantes, estatísticas, tipos elementais, moves, habilidades, itens, arenas, efeitos, spritesheets, animações, modelos, texturas e áudio. Catalogue strings traduzíveis em pt-BR e inglês. Diferencie definição imutável de instância de combate. Defina versões, compatibilidade e migração; considere namespaces para conteúdo adicional.

Para cada asset registre assetId, categoria, autor/origem, licença ou autorização documentada, hash, fonte, versão, transformações, caminho runtime, dimensões/bounds, dependências, atribuição e status. Permita apenas referências/arquivos fornecidos com permissão adequada. Não raspagem de sites nem cópia de assets proprietários. Se a licença não permitir distribuição, mantenha restrição de uso explícita e impeça inclusão indevida no build público.

## Importador

- Aceitar pacote local com manifest, PNG, GLB, JSON e formatos de metadados conhecidos. Se aceitar XML de animações, utilizar parser seguro, limites e sem entidades externas. Documentar formato genérico. Não presumir organização de spritesheets por grade quando há metadados reais.
- Normalizar pivôs, direções, offsets, duração e escala. Validar caminhos, IDs, arquivos ausentes, dimensões, formatos, tamanho, hashes, licenças, referências órfãs e dependências cíclicas.
- Modo dry-run, relatório estruturado, importação atômica e incremental, cache, exclusão somente com comando explícito e rollback de metadados. Proteger contra path traversal e zip bombs; limitar bytes/quantidade.
- Criar visualização de catálogo e diagnóstico de cobertura de animações/efeitos. Integrar à geração própria.
- Criar seis criaturas originais do plano com nomes/silhuetas próprios, estatísticas e quatro movimentos válidos por combatente (compartilháveis). Definir 16 moves originais completos, quatro ou mais tipos elementais com matriz explícita, itens e habilidades do V1. Fixar valores iniciais e documentar intenção de balanceamento. Criar três definições de arena e ligações a conteúdo gerado conforme fases posteriores.
- Prever conteúdo provisório gerado para testar contratos e marcar seu status; o release precisa usar assets finais, sem substituir falta de conteúdo por links quebrados.

## Testes e aceite

- Catálogo completo passa schema/referências; fixtures inválidas falham com erro útil.
- Importar o mesmo pacote duas vezes não duplica entradas; alterar versão invalida cache corretamente.
- Pacote com caminho inseguro, arquivo ausente ou conteúdo não autorizado é rejeitado de forma local e explicável.
- Interface lista conteúdo real, cobertura e proveniência.
- Teste de catalog query por tipo, criatura, habilidade e ataque.

Registre manifesto, contratos e comandos. Avance com os recursos existentes.
