# Fase 02 — integração com Blender e geração procedural

Leia BASE-COMUM.md. Crie um pipeline de produção executável sem modelagem manual. Use Blender 5.2 LTS como alvo e registre a versão efetivamente utilizada.

## Toolchain

- Descobrir executável pelo PATH, variável de ambiente documentada e instalações Windows comuns. Capturar versão, testar bpy, exportador glTF e capacidade de render. Se não houver Blender, disponibilizar bootstrap/documentação da fonte oficial e executar tarefas independentes; não inventar registros.
- Criar CLI cross-platform que execute Blender em background com argumentos seguros, código de saída e logs por job. Suportar seeds, ajustes, cache por hash, diretórios separados de fontes e outputs, regeneração seletiva, timeout e diagnóstico.
- Definir formatos de configuração de assets e arenas usando JSON Schema ou Zod no lado TS e validação no Python. Definir escala, eixos, origem, bounding boxes, material, nomes, sockets, categoria e orçamento. Registrar versão de gerador, hash da entrada, versão Blender e saída.
- Programar geradores bpy/Geometry Nodes quando adequado para rochas, terreno, plataformas, árvores, folhagem, cristais, construções modulares, objetos de ambiente e props. Cada família deve ter parâmetros e variações de seed. Usar topologia, formas, escalas e paletas coerentes. Evitar visual de blocos vazios.
- Implementar geração de materiais compatíveis com exportação glTF. Quando shader do Blender não exportar corretamente, converter/bakear quando viável ou implementar equivalente no Three.js. Incluir iluminação de preview e materiais controlados em runtime.
- Criar exportação .blend e GLB; normalizar transformações, pivot, escala, materiais, nomes e geometria. Usar texturas e compressão conforme teste de compatibilidade.
- Gerar previews frontais, laterais, superiores e em perspectiva, contact sheets e relatórios de assets. Implementar validação de GLB, reimportação, triângulos, tamanho, texturas, bounds, objetos sem material, transformações indesejadas e caminho inválido. Proibir dependência obrigatória de edição manual.

## Primeiro lote

Gere automaticamente pelo menos: plataforma orgânica, três pedras distintas, duas árvores estilizadas, vegetação baixa, prop de ruína e modular de arena. Componha uma pequena cena original. Salve fontes e export downstream. Crie manifesto de origem e previews. Teste em navegador na próxima fase e retorne a este gerador para correções; não trate render do Blender como prova de qualidade in-game.

## Aceitação

- Um comando gera arquivos reais; repetir com mesma configuração produz saída semanticamente equivalente e manifests consistentes.
- Alterar seed ou parâmetros gera variações visuais coerentes; cache/invalidação funciona.
- GLB reimporta e validadores detectam fixture inválida.
- Previews são inspecionados, e defeitos evidentes recebem correções.
- Se não houver Blender no ambiente, registre BLOCKED para execução e continue com testes unitários da CLI/configuração, sem alegar export real.

Atualize docs/assets/ e estado.
