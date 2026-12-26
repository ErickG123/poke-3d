import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { creatures, moveById } from "../packages/catalog/src/index";
import { spriteFraming } from "../packages/catalog/src/sprite-framing";
import { inspectCatalog } from "../apps/server/src/catalog-store";

const output = resolve("content/demo");
mkdirSync(output, { recursive: true });
const selected = creatures.slice(0, 6);
const moveIds = [...new Set(selected.flatMap((c) => c.moves))];
const files = selected.map((c) => {
  const path = c.id + ".png";
  const source = resolve("apps/web/public/generated/sprites", path);
  const sha256 = createHash("sha256")
    .update(readFileSync(source))
    .digest("hex");
  copyFileSync(source, resolve(output, path));
  return {
    path,
    sha256,
    authorization: "Arte procedural original do Arena Rift XR",
  };
});
const manifest = {
  format: 1,
  id: "rift-demo",
  version: "1.0.0",
  name: "Rift · Expedição",
  author: "Arena Rift XR",
  authorization: "Conteúdo procedural original deste projeto",
  distribution: "redistributable",
  rules: "1.2.0",
  moves: moveIds.map((id) => ({
    ...moveById[id],
    ...(["spark", "flare", "kiln", "sunring"].includes(id)
      ? { status: "scorch" }
      : ["jet", "tide", "undertow", "rain"].includes(id)
        ? { status: "chill" }
        : {}),
  })),
  creatures: selected.map((c) => ({
    ...c,
    sprite: c.id + ".png",
    framing: { pivotX: 48, ...spriteFraming(c.id) },
  })),
  files,
};
writeFileSync(
  resolve(output, "manifest.json"),
  JSON.stringify(manifest, null, 2),
);
process.stdout.write(JSON.stringify(inspectCatalog(output).ref) + "\n");
