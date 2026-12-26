# Experiências e critérios

## Fluxos

- Arena 3D inicia uma partida contra bot. Uma ação válida avança exatamente um turno. A derrota substitui automaticamente a criatura e o último combatente encerra a partida.
- Passagem local oculta a escolha do primeiro jogador até a resolução. Um monitor compartilhado não garante privacidade física.
- AR marcador exige permissão explícita. O marcador 0 deve estar visível. A perda oculta a cena e a recuperação restaura a pose. Composição manual mantém posição em tela sem rastreamento.
- Multiplayer usa código de seis dígitos, sessão de convidado e servidor autoritativo. Espectadores recebem snapshots sem poder enviar ações. A sessão em andamento só pode ser retomada enquanto o processo existir.
- Exploração usa rotas circulares livres de props centrais. Duplas locais contra bot e online têm dois slots, alvos selecionáveis e até seis membros por lado.
- Studio inspeciona atlas e cenas, valida hashes e permite edição declarativa de props e efeitos. Cenários salvos são selecionáveis em partidas locais. Presets não executam código.
- Competição local simula confrontos de bots em bracket de eliminação. Torneios online avançam pelo resultado autoritativo. Elo online só é atualizado por resultado autoritativo com dois perfis distintos e equipes do mesmo tamanho.

## Aceitação verificável

O estado de domínio deve permanecer consistente ao trocar visualização. Replays devem reconstruir o estado e rejeitar digest inválido. Um arquivo de cena deve respeitar limites, slots e referências. O teste de câmera sintética deve observar rastreamento, perda e recuperação. A validação física é independente e permanece pendente.
