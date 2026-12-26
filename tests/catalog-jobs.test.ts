import { describe, expect, it, vi } from "vitest";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { CatalogJobs } from "../apps/server/src/catalog-jobs";

describe("jobs locais de catálogo", () => {
  it("cancela, processa a fila e gera prévias em processo isolado", async () => {
    const root = mkdtempSync(resolve(tmpdir(), "rift-jobs-test-"));
    try {
      cpSync("content/demo", resolve(root, "catalog-inbox"), {
        recursive: true,
      });
      const jobs = new CatalogJobs(root);
      const canceled = jobs.start("preview");
      jobs.cancel(canceled.id);
      const inspect = jobs.start("inspect");
      await vi.waitFor(() => expect(inspect.state).toBe("succeeded"), {
        timeout: 20000,
      });
      expect(canceled.state).toBe("canceled");
      const preview = jobs.start("preview");
      await vi.waitFor(() => expect(preview.state).toBe("succeeded"), {
        timeout: 30000,
      });
      expect(preview.result).toMatchObject({ creatures: 6 });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 60000);
});
