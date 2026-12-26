# Orientação local

Codex descobre AGENTS.md na cadeia da raiz até o diretório de trabalho. Ao editar outra árvore, leia seu AGENTS.md aplicável. Um AGENTS.override.md tem precedência no mesmo diretório.

As regras abaixo são referências sob demanda. O índice não as carrega automaticamente.

- [Arquitetura](rules/architecture.md) para dependências e contratos.
- [TypeScript](rules/typescript-quality.md) para mudanças de código.
- [Frontend](rules/frontend.md) para interface e acessibilidade.
- [Backend](rules/backend-and-persistence.md) para transporte e SQLite.
- [QA](rules/testing-and-qa.md) para testes e evidências.
- [Assets](rules/assets-and-blender.md) para geração e importação.
- [AR](rules/ar-and-camera.md) para câmera e pose.
- [Segurança](rules/security-and-privacy.md) para entradas e dados.
- [SDD](rules/documentation-and-sdd.md) para especificação e retomada.

Skills em skills/ são descobertas pelo Codex a partir de .agents/skills. Templates em templates/ são opcionais e adaptáveis.

## Fluxos

- [Implementar feature](skills/implement-feature/SKILL.md)
- [Revisar arquitetura](skills/review-code-and-architecture/SKILL.md)
- [Corrigir defeito](skills/fix-and-validate-bug/SKILL.md)
- [Gerar assets](skills/generate-and-validate-assets/SKILL.md)
- [Validar batalha](skills/validate-battle-engine/SKILL.md)
- [Validar webcam](skills/validate-webcam-ar/SKILL.md)
- [QA de release](skills/run-release-qa/SKILL.md)
