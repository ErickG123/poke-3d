# Regras e contratos 1.2.0

CreatureDefinition é uma definição imutável com ID, elemento, atributos e quatro movimentos. Fighter contém HP, usos, guarda e condições. Battle contém duas equipes, índice ativo, seed, RNG, turno, fase e eventos sequenciais. Choice representa ataque, troca, tônico, investida ou desistência. Snapshot é serializável. Replay contém seed, equipes, escolhas e digest de integridade, com versão de regras explícita.

Cada turno valida as escolhas antes de copiar o estado. Trocas têm prioridade 6, tônicos 5 e movimentos usam sua prioridade. Velocidade e RNG desempatarão. A precisão é verificada antes do dano. O dano usa poder, ataque/defesa, fator 0,48, elemento, crítico de 1,5 com chance de 8% e variação de 0,9 a 1,1. Guarda reduz o dano pela metade. Cura recupera até 25% do HP máximo e cada equipe dispõe de dois tônicos de 25 HP.

O clima e o terreno são derivados da seed. Calor, névoa, bosque e pedra oferecem bônus elementais de 10% aos elementos correspondentes. A primeira incidência de um golpe do mesmo elemento da criatura defensora recebe redução de 20%. Movimentos específicos de brasa e maré podem aplicar queimadura ou frio com chance de 20%, por três turnos. Queimadura causa até 4 HP por turno e frio reduz velocidade em 20%. Flora recupera até 2 HP por turno. A investida fica disponível quando os usos acabam.

Uma derrota substitui automaticamente pelo primeiro reserva vivo. A ação do derrotado é descartada. Efeitos residuais são aplicados antes da seleção de reservas. Desistência termina imediatamente.

## Duplas 2.0.0

Cada lado tem dois slots e dois tônicos compartilhados. Trocas e itens precedem movimentos comuns. Prioridade, velocidade e sorteio determinístico ordenam as ações. Frio reduz a velocidade em 20%. Golpes de área atingem ambos os inimigos vivos com precisão e crítico independentes. Os IDs de área estão em isAreaMove. Golpes individuais seguem o slot escolhido após uma troca e redirecionam ao primeiro inimigo vivo quando necessário. Cura pode atingir o próprio usuário ou o aliado vivo, com retorno ao usuário se o aliado cair. Guarda protege o próprio usuário.

Clima, terreno, proteção elemental, condições e recuperação de flora seguem os valores individuais. Reservas entram após os efeitos residuais. Bot, cliente local e servidor usam o mesmo resolvedor. Replays de duplas 1.0.0 são rejeitados pela mudança de regras. Salas salvas com essa versão são preservadas e ignoradas na restauração.

A matriz elemental está em packages/catalog/src/index.ts. O RNG usa LCG de 32 bits. Eventos não dependem de duração visual. IDs são estáveis e mudanças incompatíveis exigem nova versão de regras. Replays incompatíveis são rejeitados.
