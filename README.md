# poke-3d

# Arena Rift XR

## Vercel e Neon

O build cloud mantém Vite e usa PostgreSQL para salas online. O desktop e o Studio continuam disponíveis localmente. Consulte o [runbook](docs/deployment/VERCEL-NEON.md) e o [relatório DEPLOY 01](docs/quality/DEPLOY-VERCEL-NEON-REPORT.md).

```powershell
npm ci
npm run build:vercel
```

O preview remoto exige configuração autorizada de Vercel e Neon. Nenhuma publicação foi realizada.

## Catálogos locais

O modo original permanece disponível offline. Com `npm run dev:full`, abra Pacotes de criaturas para jogar Rift · Expedição, gerenciar versões e acessar o fluxo de produção. O pacote Pokémon exige arquivos autorizados fornecidos localmente. Consulte [produção e instalação](docs/assets/MULTI-CATALOG.md) e [estado da release](docs/quality/MULTI-CATALOG-RELEASE.md).

Jogo original de batalhas por turnos no navegador, com arenas 3D, sprites direcionais, câmera local e salas multiplayer. O projeto está em desenvolvimento. Consulte [estado](docs/implementation/STATE.md) e [roteiro](docs/implementation/ROADMAP.md) antes de considerar qualquer release concluída.

O [relatório de entrega](RELEASE-REPORT.md) reúne versões, evidências e limitações.

## Executar

Requisitos de desenvolvimento · Node.js 24 (versão testada 24.18.0) e npm 11.

```powershell
npm ci
npm run dev:full
```

Abra http://127.0.0.1:5173. O servidor local responde em 127.0.0.1:3001. Para jogar apenas contra o bot, use `npm run dev`. Em Multiplayer, crie uma sala e compartilhe o código com outro navegador no mesmo computador. A origem e o servidor são restritos a localhost.

Para testar o build de produção local

```powershell
npm run build
npm start
```

Abra http://127.0.0.1:3001. Use Ctrl+C para encerrar.

## Jogo

Selecione um movimento ou troque de criatura. Em Configurar partida, escolha arena e modo bot ou local. No modo local, passe o controle ao segundo jogador depois da primeira escolha. Equipes permite salvar e importar formações. Replays conserva partidas locais concluídas no armazenamento do navegador. A visualização AR pode ser alternada durante uma partida sem reiniciar as regras.

Em AR marcador, abra o marcador para impressão e ajuste o quadrado preto para 100 mm. Mantenha a borda branca visível e permita a câmera quando solicitado. O rastreador usa distância focal aproximada. Composição manual sobrepõe a cena ao vídeo sem rastreamento. A câmera é processada localmente e encerrada ao sair da visualização. Câmera requer localhost ou HTTPS e permissão do navegador.

## Produção de conteúdo

```powershell
npm run asset:generate
npm run asset:validate
npm run sprites:generate
npm run sprites:validate
npm run effects:validate
```

A geração de cenas requer Blender 5.2 LTS. Defina `BLENDER_PATH` para o executável ou instale a distribuição portátil em `.tools/blender-*/`. O pipeline usa cache por fonte, configuração e versão. Os GLB de execução estão em `apps/web/public/generated`. Arquivos editáveis, previews e logs ficam em `artifacts/assets`. Sprites requerem Chromium do Playwright e são gerados a partir de modelos originais.

```powershell
npx playwright install chromium
npm run qa:all
npm run test:e2e
npm run release
npm run test:production
```

Para criar e verificar a câmera sintética, instale FFmpeg no PATH e execute `npm run test:ar`. A saída é gravada em `artifacts/qa/ar`. Essa fixture não valida uma webcam física.

## Importar conteúdo autorizado

Prepare uma pasta com `manifest.json` contendo `version: 1`, `id`, `author`, `license`, `authorization: true` e `files`, uma lista de objetos com `path` relativo e `sha256`. São aceitos PNG, GLB e JSON até 50 MB no total. A autorização deve ser verificável pelo responsável. A importação mantém o pacote em `data/imports` para revisão e não o publica automaticamente.

```powershell
npm run asset:import -- caminho/do/pacote --dry-run
npm run asset:import -- caminho/do/pacote
```

## Estrutura

- `apps/web` contém a interface e a captura de câmera.
- `apps/server` contém o servidor local, salas e persistência SQLite.
- `apps/studio` contém os laboratórios de conteúdo.
- `packages` contém regras, catálogo, renderer, rastreamento, replays e competição.
- `tools` contém os geradores e validadores.
- `docs` contém especificações, decisões e evidências.

## Solução de problemas

Se a câmera falhar, confira a permissão do site e use localhost. Se WebGL estiver indisponível, as regras de combate continuam acessíveis pelo painel. Se o Blender não for encontrado, defina `BLENDER_PATH`. WebXR depende de navegador, dispositivo e contexto seguro compatíveis. Nenhum teste físico de webcam ou celular foi realizado neste ambiente.

A execução local não publica serviços. Dados de partidas online são armazenados em `data/arena.sqlite`. Salas individuais e duplas restauram snapshots compatíveis após reinício. O tempo de indisponibilidade conta no prazo do turno. Consulte [consolidação](docs/implementation/CONSOLIDATION-V1-V4.md) para limites.
