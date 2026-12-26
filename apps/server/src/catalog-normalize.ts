import { createHash, randomUUID } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve, sep } from "node:path";
import { PNG } from "pngjs";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { z } from "zod";
import { validateCatalog } from "../../../packages/catalog/src/index";
import { inspectCatalog, withCatalogSource } from "./catalog-store";

const actions = [
  "idle",
  "walk",
  "attack",
  "cast",
  "hit",
  "faint",
  "win",
] as const;
const metadataSchema = z.object({
  width: z.number().int().min(1).max(96),
  height: z.number().int().min(1).max(96),
  pivotX: z.number().int().min(0).max(96),
  pivotY: z.number().int().min(0).max(96),
  frames: z
    .array(
      z.object({
        action: z.enum(actions),
        direction: z.number().int().min(0).max(7),
        frame: z.number().int().min(0).max(2),
        x: z.number().int().min(0),
        y: z.number().int().min(0),
        duration: z.number().int().min(16).max(5000),
      }),
    )
    .length(168),
});
const normalizationSchema = z.record(
  z.string(),
  z.object({
    metadata: z.string().regex(/^[a-z][a-z0-9-]*\.(json|xml)$/),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    authorization: z.string().min(1).max(500),
  }),
);
const hash = (data: Buffer) => createHash("sha256").update(data).digest("hex");
export function normalizeCatalog(source: string, output: string) {
  if (existsSync(output)) throw Error("A saída já existe");
  return withCatalogSource(source, (directory) => {
    const root = realpathSync(directory);
    const read = (name: string) => {
      if (!/^[a-z][a-z0-9-]*\.(json|xml|png)$/.test(name))
        throw Error("Nome inválido");
      const path = resolve(root, name),
        stat = lstatSync(path);
      if (
        !path.startsWith(root + sep) ||
        stat.isSymbolicLink() ||
        !stat.isFile() ||
        stat.size > 16 * 1024 * 1024 ||
        !realpathSync(path).startsWith(root + sep)
      )
        throw Error("Arquivo inseguro");
      return readFileSync(path);
    };
    const raw = JSON.parse(read("manifest.json").toString("utf8"));
    const manifest = validateCatalog(raw);
    const maps = normalizationSchema.parse(raw.normalization ?? {});
    const stage = output + ".tmp-" + randomUUID();
    mkdirSync(stage);
    try {
      for (const file of manifest.files) {
        const image = read(file.path),
          map = maps[file.path];
        if (hash(image) !== file.sha256) throw Error("Hash de origem inválido");
        if (!map) {
          writeFileSync(resolve(stage, file.path), image);
          continue;
        }
        const meta = read(map.metadata);
        if (hash(meta) !== map.sha256)
          throw Error("Hash de metadados inválido");
        const text = meta.toString("utf8");
        let input: unknown;
        if (map.metadata.endsWith(".xml")) {
          if (
            /<!DOCTYPE|<!ENTITY/i.test(text) ||
            XMLValidator.validate(text) !== true
          )
            throw Error("XML inválido ou com entidades");
          const xml = new XMLParser({
            ignoreAttributes: false,
            attributeNamePrefix: "",
            parseAttributeValue: true,
            processEntities: false,
          }).parse(text);
          const a = xml.Animation;
          input = {
            width: a.width,
            height: a.height,
            pivotX: a.pivotX,
            pivotY: a.pivotY,
            frames: a.Frame,
          };
        } else input = JSON.parse(text);
        const m = metadataSchema.parse(input);
        if (
          image.length < 33 ||
          image.toString("hex", 0, 8) !== "89504e470d0a1a0a" ||
          image.readUInt32BE(16) * image.readUInt32BE(20) > 16_000_000
        )
          throw Error("PNG inválido ou grande");
        const png = PNG.sync.read(image);
        const target = new PNG({ width: 2304, height: 672 });
        const dx = 48 - m.pivotX,
          dy = 80 - m.pivotY;
        if (dx < 0 || dy < 0 || dx + m.width > 96 || dy + m.height > 96)
          throw Error("Pivô fora da célula");
        const timings = Array<number>(168).fill(0);
        for (const f of m.frames) {
          const action = actions.indexOf(f.action),
            index = (action * 8 + f.direction) * 3 + f.frame;
          if (
            timings[index] ||
            f.x + m.width > png.width ||
            f.y + m.height > png.height
          )
            throw Error("Quadro duplicado ou fora da imagem");
          timings[index] = f.duration;
          PNG.bitblt(
            png,
            target,
            f.x,
            f.y,
            m.width,
            m.height,
            (f.direction * 3 + f.frame) * 96 + dx,
            action * 96 + dy,
          );
        }
        if (timings.some((t) => !t)) throw Error("Animação incompleta");
        const normalized = PNG.sync.write(target);
        file.sourceHash = file.sha256;
        file.metadataHash = map.sha256;
        file.metadataAuthorization = map.authorization;
        file.sha256 = hash(normalized);
        for (const c of manifest.creatures.filter(
          (c) => c.sprite === file.path,
        )) {
          c.framing = { pivotX: 48, pivotY: 80, zoom: c.framing?.zoom ?? 1.25 };
          c.timings = timings;
        }
        writeFileSync(resolve(stage, file.path), normalized);
      }
      writeFileSync(
        resolve(stage, "manifest.json"),
        JSON.stringify(manifest, null, 2),
      );
      inspectCatalog(stage);
      renameSync(stage, output);
    } catch (error) {
      rmSync(stage, { recursive: true, force: true });
      throw error;
    }
  });
}
