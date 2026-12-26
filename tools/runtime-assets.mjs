import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
const root = "apps/web/public";
const scenes = [
  "coast",
  "crater",
  "forest",
  "ice",
  "ruins",
  "stadium",
  "village",
  "woodland",
];
const sprites = [
  "basalt",
  "bramble",
  "burrow",
  "cinder",
  "coil",
  "emberling",
  "geode",
  "jelly",
  "moth",
  "stag",
  "tidefin",
  "zephyr",
];
const allowed = [
  "marker-print.svg",
  "marker.svg",
  "generated/manifest.json",
  ...scenes.map((id) => "generated/" + id + ".glb"),
  ...sprites.flatMap((id) => [
    "generated/sprites/" + id + ".json",
    "generated/sprites/" + id + ".png",
  ]),
].sort();
function walk(dir = "") {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const path = dir ? dir + "/" + e.name : e.name;
    if (e.isSymbolicLink()) throw Error("Link recusado: " + path);
    return e.isDirectory() ? walk(path) : [path];
  });
}
const actual = walk().sort();
if (JSON.stringify(actual) !== JSON.stringify(allowed))
  throw Error("Arquivos públicos fora do inventário aprovado");
const files = Object.fromEntries(
  allowed.map((path) => {
    const bytes = readFileSync(join(root, path));
    const content = /\.(json|svg)$/.test(path)
      ? bytes.toString("utf8").replaceAll("\r\n", "\n")
      : bytes;
    return [path, createHash("sha256").update(content).digest("hex")];
  }),
);
const inventory = "content/runtime-assets.json";
if (process.argv.includes("--write"))
  writeFileSync(inventory, JSON.stringify(files, null, 2) + "\n");
else if (
  JSON.stringify(files) !==
  JSON.stringify(JSON.parse(readFileSync(inventory, "utf8")))
)
  throw Error(
    "Hash de asset público divergente. Revise a geração antes de atualizar o inventário.",
  );
else console.log("PASS inventário de assets runtime");
