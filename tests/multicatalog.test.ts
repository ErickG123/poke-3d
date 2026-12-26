import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
  copyFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { zipSync, strToU8 } from "fflate";
import {
  inspectCatalog,
  installCatalog,
  withCatalogSource,
} from "../apps/server/src/catalog-store";
import {
  catalogCreatures,
  moveById,
  registerCatalog,
  qualifiedId,
  animationFrame,
  validateTeamBundle,
} from "../packages/catalog/src/index";
import { effectForMove } from "../packages/effects/src/index";
import {
  createBattle,
  resolve as turn,
  bot,
} from "../packages/battle-engine/src/index";
import type { Choice } from "../packages/battle-engine/src/index";
import { makeReplay, replayFrames } from "../packages/replay/src/index";
import { normalizeCatalog } from "../apps/server/src/catalog-normalize";
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
describe("catálogos locais", () => {
  it("resolve os 16 movimentos demonstrativos com efeitos próprios", () => {
    const demo = inspectCatalog("content/demo");
    registerCatalog(demo, "/api/catalog-assets/rift-demo/1.0.0");
    const covered = new Set<string>();
    for (const creature of catalogCreatures(demo.ref)) {
      for (const move of creature.moves) {
        const battle = createBattle(
          [[creature.id], [qualifiedId(demo.ref, "geode")]],
          19,
        );
        const next = turn(battle, [
          { kind: "attack", move },
          { kind: "attack", move: qualifiedId(demo.ref, "shell") },
        ]);
        expect(next.sides[0].team[0].uses[move]).toBe(
          battle.sides[0].team[0].uses[move] - 1,
        );
        expect(effectForMove(moveById[move]).id).toBe(move);
        covered.add(move);
      }
    }
    expect(covered.size).toBe(16);
  });
  it("isola IDs iguais, versões e replays sem alterar o catálogo original", () => {
    const demo = inspectCatalog("content/demo");
    registerCatalog(demo, "/api/catalog-assets/rift-demo/1.0.0");
    const other = structuredClone(demo);
    other.ref = { id: "other-test", version: "1.0.0", hash: "a".repeat(64) };
    other.manifest.id = other.ref.id;
    registerCatalog(other, "/api/catalog-assets/other-test/1.0.0");
    const a = qualifiedId(demo.ref, "cinder"),
      b = qualifiedId(other.ref, "cinder");
    expect(a).not.toBe(b);
    expect(() => createBattle([[a], [b]], 1)).toThrow(
      "Catálogos incompatíveis",
    );
    expect(() => createBattle([[a], ["cinder"]], 1)).toThrow();
    expect(catalogCreatures(demo.ref)).toHaveLength(6);
    const bundle = {
      format: "rift-teams-1",
      catalog: demo.ref,
      teams: [[a], []],
    };
    expect(validateTeamBundle(bundle, demo.ref).teams[0]).toEqual([a]);
    expect(() => validateTeamBundle(bundle, other.ref)).toThrow(
      "Catálogo incompatível",
    );
    expect(() =>
      validateTeamBundle({ ...bundle, teams: [[b], []] }, demo.ref),
    ).toThrow();
    expect(() =>
      registerCatalog(
        { ...demo, ref: { ...demo.ref, hash: "b".repeat(64) } },
        "/x",
      ),
    ).toThrow();
    const teams: [string[], string[]] = [
      [a, qualifiedId(demo.ref, "bramble")],
      [qualifiedId(demo.ref, "geode")],
    ];
    let battle = createBattle(teams, 42);
    const choices: [Choice, Choice][] = [];
    while (battle.phase === "choosing" && choices.length < 200) {
      const pair: [Choice, Choice] = [bot(battle, 0), bot(battle, 1)];
      choices.push(pair);
      battle = turn(battle, pair);
    }
    expect(battle.phase).toBe("finished");
    const replay = makeReplay(42, "forest", teams, choices, battle);
    expect(replayFrames(replay).at(-1)).toEqual(battle);
    expect(() => replayFrames({ ...replay, catalog: other.ref })).toThrow();
    expect(() => replayFrames({ ...replay, catalog: undefined })).toThrow();
  });
  it("instala de forma idempotente, rejeita colisão e ZIP inseguro", () => {
    const root = mkdtempSync(resolve(tmpdir(), "rift-test-"));
    try {
      const first = installCatalog("content/demo", root);
      expect(installCatalog("content/demo", root).ref).toEqual(first.ref);
      const changed = resolve(root, "changed");
      mkdirSync(changed);
      const manifest = JSON.parse(
        readFileSync("content/demo/manifest.json", "utf8"),
      );
      manifest.name = "Alterado";
      writeFileSync(
        resolve(changed, "manifest.json"),
        JSON.stringify(manifest),
      );
      for (const f of manifest.files)
        copyFileSync(resolve("content/demo", f.path), resolve(changed, f.path));
      expect(() => installCatalog(changed, root)).toThrow(
        "Versão já instalada",
      );
      const bad = resolve(root, "bad.zip");
      writeFileSync(bad, zipSync({ "../escape.png": strToU8("bad") }));
      expect(() => withCatalogSource(bad, () => true)).toThrow();
      const good = resolve(root, "good.zip");
      const files = Object.fromEntries(
        [
          "manifest.json",
          ...manifest.files.map((f: { path: string }) => f.path),
        ].map((name) => [
          name,
          new Uint8Array(readFileSync(resolve("content/demo", name))),
        ]),
      );
      writeFileSync(good, zipSync(files));
      expect(withCatalogSource(good, inspectCatalog).ref).toEqual(first.ref);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
  it("normaliza metadados XML explícitos e preserva tempos", () => {
    const root = mkdtempSync(resolve(tmpdir(), "rift-normalize-"));
    try {
      const input = resolve(root, "input"),
        output = resolve(root, "output");
      mkdirSync(input);
      const manifest = JSON.parse(
        readFileSync("content/demo/manifest.json", "utf8"),
      );
      manifest.creatures = manifest.creatures.slice(0, 1);
      manifest.files = manifest.files.slice(0, 1);
      const file = manifest.files[0].path;
      copyFileSync(resolve("content/demo", file), resolve(input, file));
      const actions = ["idle", "walk", "attack", "cast", "hit", "faint", "win"];
      const frames = actions
        .flatMap((action, row) =>
          Array.from(
            { length: 24 },
            (_, col) =>
              `<Frame action="${action}" direction="${Math.floor(col / 3)}" frame="${col % 3}" x="${col * 96}" y="${row * 96}" duration="100"/>`,
          ),
        )
        .join("");
      const xml = Buffer.from(
        `<Animation width="96" height="85" pivotX="48" pivotY="69">${frames}</Animation>`,
      );
      writeFileSync(resolve(input, "meta.xml"), xml);
      manifest.normalization = {
        [file]: {
          metadata: "meta.xml",
          sha256: sha(xml),
          authorization: "Original",
        },
      };
      writeFileSync(resolve(input, "manifest.json"), JSON.stringify(manifest));
      normalizeCatalog(input, output);
      const result = inspectCatalog(output);
      expect(result.manifest.creatures[0].timings).toHaveLength(168);
      expect(result.manifest.files[0].sourceHash).toBe(
        manifest.files[0].sha256,
      );
      const ref = { ...result.ref, id: "timing-test" };
      result.manifest.id = ref.id;
      registerCatalog({ ref, manifest: result.manifest }, "/api/test");
      expect(animationFrame(qualifiedId(ref, "cinder"), 0, 0, 150)).toBe(1);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
