import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
const output = resolve("artifacts/assets");
const runtime = resolve("apps/web/public/generated");
const hash = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const biomes = [
  "forest",
  "crater",
  "coast",
  "ice",
  "stadium",
  "village",
  "woodland",
  "ruins",
];
function blender() {
  const candidates = [
    process.env.BLENDER_PATH,
    ...(existsSync(".tools") ? readdirSync(".tools") : [])
      .filter((n) => n.startsWith("blender-"))
      .map((n) =>
        resolve(
          ".tools",
          n,
          process.platform === "win32" ? "blender.exe" : "blender",
        ),
      ),
    "blender",
  ].filter(Boolean);
  for (const p of candidates) {
    const r = spawnSync(p, ["--version"], { encoding: "utf8", timeout: 15000 });
    if (r.status === 0)
      return { path: p, version: r.stdout.split("\n")[0].trim() };
  }
  throw Error(
    "Blender não encontrado. Defina BLENDER_PATH para o executável Blender 5.2 LTS.",
  );
}
function validate(p) {
  const b = readFileSync(p);
  if (
    b.length < 20 ||
    b.toString("ascii", 0, 4) !== "glTF" ||
    b.readUInt32LE(4) !== 2 ||
    b.readUInt32LE(8) !== b.length
  )
    throw Error("GLB inválido: " + p);
  const n = b.readUInt32LE(12),
    j = JSON.parse(b.toString("utf8", 20, 20 + n));
  if (!j.meshes?.length || !j.materials?.length)
    throw Error("GLB sem malhas ou materiais: " + p);
  return {
    meshes: j.meshes.length,
    materials: j.materials.length,
    bytes: b.length,
    sha256: hash(p),
  };
}
mkdirSync(output, { recursive: true });
mkdirSync(runtime, { recursive: true });
if (process.argv.includes("--validate")) {
  for (const arena of biomes)
    process.stdout.write(
      JSON.stringify({ arena, ...validate(join(runtime, arena + ".glb")) }) +
        "\n",
    );
} else {
  const tool = blender(),
    source = resolve("tools/blender/generate.py"),
    manifest = [];
  for (const arena of biomes) {
    const dir = join(output, arena);
    mkdirSync(dir, { recursive: true });
    const config = { arena, seed: 319, output: dir };
    const key = createHash("sha256")
      .update(hash(source) + JSON.stringify(config) + tool.version)
      .digest("hex");
    const cache = join(dir, "job.json");
    const hit =
      existsSync(cache) &&
      JSON.parse(readFileSync(cache, "utf8")).key === key &&
      existsSync(join(dir, arena + ".glb")) &&
      existsSync(join(dir, arena + ".png"));
    if (!hit) {
      const r = spawnSync(
        tool.path,
        [
          "--background",
          "--factory-startup",
          "--python-exit-code",
          "1",
          "--python",
          source,
          "--",
          JSON.stringify(config),
        ],
        { encoding: "utf8", timeout: 600000, maxBuffer: 32 * 1024 * 1024 },
      );
      writeFileSync(
        join(dir, "build.log"),
        (r.stdout ?? "") + "\n" + (r.stderr ?? ""),
      );
      if (r.status !== 0)
        throw Error("Falha Blender: " + dir + " " + (r.error?.message ?? ""));
      writeFileSync(
        cache,
        JSON.stringify({ key, config, version: tool.version }, null, 2),
      );
    }
    const file = join(dir, arena + ".glb");
    const info = validate(file);
    writeFileSync(join(runtime, arena + ".glb"), readFileSync(file));
    manifest.push({
      assetId: "rift:scene:" + arena,
      origin: "Procedural original Arena Rift XR",
      license: "Project original",
      version: 1,
      seed: 319,
      tool: tool.version,
      cache: hit,
      source: "tools/blender/generate.py",
      ...info,
    });
  }
  writeFileSync(
    join(runtime, "manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  process.stdout.write(JSON.stringify(manifest, null, 2) + "\n");
}
