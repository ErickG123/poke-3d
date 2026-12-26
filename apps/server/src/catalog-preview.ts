import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";
import { inspectCatalog, withCatalogSource } from "./catalog-store";

export function previewCatalog(source: string, output: string) {
  return withCatalogSource(source, (directory) => {
    const entry = inspectCatalog(directory);
    mkdirSync(output, { recursive: true });
    for (const c of entry.manifest.creatures) {
      const atlas = PNG.sync.read(readFileSync(resolve(directory, c.sprite)));
      const sheet = new PNG({ width: 768, height: 672 });
      for (let action = 0; action < 7; action++)
        for (let direction = 0; direction < 8; direction++)
          PNG.bitblt(
            atlas,
            sheet,
            direction * 3 * 96,
            action * 96,
            96,
            96,
            direction * 96,
            action * 96,
          );
      writeFileSync(resolve(output, c.id + ".png"), PNG.sync.write(sheet));
    }
    return {
      ref: entry.ref,
      creatures: entry.manifest.creatures.length,
      previews: entry.manifest.creatures.map((c) => c.id),
    };
  });
}
