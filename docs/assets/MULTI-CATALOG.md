# Produção de catálogos locais

O exemplo `content/demo` usa seis criaturas e 16 movimentos do projeto original. É uma seleção demonstrativa, com atlas originais e manifesto reproduzível. Não contém conteúdo Pokémon.

## Comandos

```powershell
npm run catalog:demo
npm run catalog -- inspect content/demo
npm run catalog -- dry-run C:\\conteudo-autorizado
npm run catalog -- install C:\\conteudo-autorizado
npm run catalog:batch -- C:\\pacotes
npm run catalog:normalize -- C:\\origem C:\\saida-nova
```

O comando batch apenas valida por padrão. Acrescente `--install` para instalar candidatos válidos. Também são aceitos arquivos ZIP planos com manifesto e PNGs. A instalação por CLI é carregada na próxima inicialização do servidor.

No Studio, coloque o pacote autorizado em `data/catalog-inbox/` ou `data/catalog-inbox.zip`. Abra Gerenciar pacotes, valide ou normalize, examine as prévias e promova a versão. A ação Instalar pasta de entrada instala diretamente um pacote já normalizado. A pasta ZIP tem precedência quando ambos existem.

## Manifesto

Use `content/demo/manifest.json` como exemplo completo. O manifesto declara ID, versão, autor, autorização, distribuição, regras, criaturas, movimentos e hashes SHA-256 dos arquivos. Cada arquivo exige autorização própria. Não declare autorização sem evidência. Recursos locais não devem ser enviados ao Git ou distribuídos no release.

O formato inicial aceita PNGs de 2304 × 672 pixels. Cada célula de 96 × 96 representa uma direção e quadro. As linhas seguem idle, walk, attack, cast, hit, faint e win. A ordem das direções é a do Sprite Runtime. Cada ação tem oito direções e três quadros.

Para outra disposição, adicione ao manifesto de origem um objeto `normalization` com uma entrada por PNG. Cada entrada declara `metadata`, `sha256` e `authorization`. Os metadados JSON contêm `width`, `height`, `pivotX`, `pivotY` e `frames`. Cada quadro declara `action`, `direction`, `frame`, `x`, `y` e `duration` em milissegundos. O XML equivalente usa `Animation` com atributos de dimensões e pivô e elementos `Frame` com os demais atributos. DTDs e entidades são recusados. O normalizador não infere coordenadas.

O resultado registra hashes de origem e metadados. Preserve os arquivos autorizados de origem. Saídas existentes são recusadas. Versões instaladas são imutáveis. Desativar uma versão preserva replays e permite reativação.
