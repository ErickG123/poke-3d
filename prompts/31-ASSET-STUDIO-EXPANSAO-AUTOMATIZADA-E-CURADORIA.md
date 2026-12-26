# Fase 31 — Asset Studio, expansão automatizada e curadoria
Leia BASE-COMUM.md. Consolide o workflow operacional para que o Codex consiga ampliar catálogos autorizados automaticamente sem modelagem ou edição manual.
Workflow
- Desenvolver/expandir jobs locais de discover, import, validate, normalize, generate-preview, map-moves, activate e rollback. Usar lista permitida de operações, schemas, staging, logs, timeout, cancelamento e cache por hash. Nunca executar código do pacote.
- Criar dashboard de pacotes, cobertura por geração/grupo definido no próprio manifesto, criaturas/formas, retratos, direções, ações, movimentos, habilidades, compatibilidade, origem e limitações. Filtros installed/ready/incomplete/unsupported e diagnóstico acionável.
- Criar comando de batch para processar todos os arquivos autorizados disponíveis. Relatar quantos candidatos, quantos instalados, validados e efetivamente jogáveis, motivos de rejeição e recursos faltantes. Importar incrementalmente sem carregar tudo na memória.
- Meta inicial de demonstração: ao menos seis combatentes completos e 16 movimentos mapeados para o segundo catálogo, quando o pacote tiver conteúdo autorizado suficiente; três arenas originais jogáveis. Pacotes menores podem ser ativados se satisfizerem os requisitos do formato. Expandir o catálogo conforme insumos e qualidade comprovada. Não prometer cobertura de todas as espécies sem arquivos/autorizações e métricas.
- Criar health check de referência de asset, IDs, atlas, animações, efeitos, variantes, formatos e origens. Testar lotes de dados grandes com fixtures originais/sintéticas. Implemente lazy loading, atlas e budgets apropriados.
- Aumentar variedade de efeitos originais e presets de animação parametrizados, sem gerar designs reconhecíveis de personagens de terceiros. Se faltar arte específica, marcar lacuna e indicar qual arquivo autorizado precisa ser disponibilizado.
- Organizar créditos e manifestos por pacote/arquivo, restrição local-only ou redistribuível, licença/autor, relatório de uso. Permitir configuração por arquivo e automação de validação ao invés de preenchimento manual repetitivo.
Aceitação
- Instalar pacote de teste multi-criatura em um comando/fluxo, gerar previews e promover conteúdo validado. Reexecução idempotente; cancelar job preserva estado seguro.
- Executar matriz criatura × movimento mapeado, cobertura de animações e render sample por cenário/anatomia. Capturar previews, inspecionar e corrigir defeitos.
- Incluir evidência separada do pacote Pokémon específico quando arquivos autorizados estiverem presentes. Se ausentes, concluir automação e reportar com precisão a dependência, sem substituir por cópias.
- Reexecutar QA e performance original, especialmente menu, catálogo, atlas, memória e geração.
