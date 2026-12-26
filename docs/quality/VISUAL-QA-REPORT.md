# Revisão visual da fase 22

## Atlas

A auditoria leu os PNG e metadados reais. Foram encontrados 2.016 quadros, 12 criaturas, oito direções e sete ações. A contagem de pixels na borda caiu de 114 quadros para zero após ampliar o enquadramento e ajustar a queda. Isso mede contato com borda, sem comprovar ausência de clipping anatômico.

| Criatura  | Quadros na borda antes | Depois | Evidência                                              |
| --------- | ---------------------: | -----: | ------------------------------------------------------ |
| cinder    |                      6 |      0 | [atlas](../../artifacts/qa/visual-audit/cinder.png)    |
| tidefin   |                      6 |      0 | [atlas](../../artifacts/qa/visual-audit/tidefin.png)   |
| bramble   |                      6 |      0 | [atlas](../../artifacts/qa/visual-audit/bramble.png)   |
| geode     |                      6 |      0 | [atlas](../../artifacts/qa/visual-audit/geode.png)     |
| zephyr    |                     65 |      0 | [atlas](../../artifacts/qa/visual-audit/zephyr.png)    |
| emberling |                      6 |      0 | [atlas](../../artifacts/qa/visual-audit/emberling.png) |
| coil      |                      0 |      0 | [atlas](../../artifacts/qa/visual-audit/coil.png)      |
| basalt    |                      0 |      0 | [atlas](../../artifacts/qa/visual-audit/basalt.png)    |
| moth      |                     11 |      0 | [atlas](../../artifacts/qa/visual-audit/moth.png)      |
| stag      |                      6 |      0 | [atlas](../../artifacts/qa/visual-audit/stag.png)      |
| jelly     |                      2 |      0 | [atlas](../../artifacts/qa/visual-audit/jelly.png)     |
| burrow    |                      0 |      0 | [atlas](../../artifacts/qa/visual-audit/burrow.png)    |

[Antes](../../artifacts/qa/visual-before/coverage.json) e [depois](../../artifacts/qa/visual-audit/coverage.json). Os quadros usam a mesma geometria procedural com transformações locais. A revisão integral de articulações, contato e animações ainda está NOT_RUN. A direção e a escala são compartilhadas com o runtime em sprite-framing.ts.

## Movimentos

Cada movimento foi resolvido no motor com um dono e chamado no renderer em Chromium. O harness acelera os quadros e não comprova qualidade artística de hit/miss. Os efeitos usam parâmetros de família, ainda sem timeline completa.

| Movimento  | Criatura no harness | Runtime                  |
| ---------- | ------------------- | ------------------------ |
| ash        | emberling           | PASS chamada renderizada |
| bloom      | zephyr              | PASS chamada renderizada |
| canopy     | moth                | PASS chamada renderizada |
| cauter     | burrow              | PASS chamada renderizada |
| cinderstep | burrow              | PASS chamada renderizada |
| dew        | stag                | PASS chamada renderizada |
| drop       | zephyr              | PASS chamada renderizada |
| fault      | basalt              | PASS chamada renderizada |
| flare      | cinder              | PASS chamada renderizada |
| foam       | jelly               | PASS chamada renderizada |
| grit       | basalt              | PASS chamada renderizada |
| jet        | tidefin             | PASS chamada renderizada |
| kiln       | burrow              | PASS chamada renderizada |
| leaf       | zephyr              | PASS chamada renderizada |
| mist       | jelly               | PASS chamada renderizada |
| pollen     | stag                | PASS chamada renderizada |
| prism      | basalt              | PASS chamada renderizada |
| pulse      | emberling           | PASS chamada renderizada |
| quake      | geode               | PASS chamada renderizada |
| rain       | jelly               | PASS chamada renderizada |
| reef       | coil                | PASS chamada renderizada |
| root       | stag                | PASS chamada renderizada |
| sap        | moth                | PASS chamada renderizada |
| shard      | geode               | PASS chamada renderizada |
| shell      | geode               | PASS chamada renderizada |
| slate      | basalt              | PASS chamada renderizada |
| spark      | emberling           | PASS chamada renderizada |
| stone      | emberling           | PASS chamada renderizada |
| sunring    | burrow              | PASS chamada renderizada |
| tide       | tidefin             | PASS chamada renderizada |
| undertow   | jelly               | PASS chamada renderizada |
| vine       | stag                | PASS chamada renderizada |

[Dados de execução](../../artifacts/qa/performance/battles.json). O movimento grit foi associado a basalt. A versão de regras passou a 1.2.0 e replays incompatíveis são rejeitados.

## Cenários

[Contato das arenas](../../artifacts/qa/visual/arenas-contact.png), [desktop](../../artifacts/qa/visual/desktop.png), [duplas](../../artifacts/qa/visual/Batalha-em-duplas.png) e [exploração](../../artifacts/qa/visual/Exploração.png). A revisão visual integral dos três dioramas e de todos os impactos permanece NOT_RUN.

## Reprodução

`npm run sprites:generate` requer Chromium. `npm run qa:visual-audit` mede transparência e gera contatos. `npm run qa:visual` captura telas. `npm run qa:profile` percorre movimentos no renderer.
