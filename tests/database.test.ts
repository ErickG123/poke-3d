import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { migrateDatabase } from "../apps/server/src/database";

describe("migrações SQLite", () => {
  it("preserva dados legados e pode ser executada novamente", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(
        "CREATE TABLE tournaments (code TEXT PRIMARY KEY, data TEXT NOT NULL)",
      );
      db.prepare("INSERT INTO tournaments VALUES (?, ?)").run("123456", "{}");
      migrateDatabase(db);
      migrateDatabase(db);
      expect(db.prepare("PRAGMA user_version").get()?.user_version).toBe(1);
      expect(
        db.prepare("SELECT data FROM tournaments WHERE code=?").get("123456")
          ?.data,
      ).toBe("{}");
      expect(
        db.prepare("SELECT count(*) AS n FROM doubles_snapshots").get()?.n,
      ).toBe(0);
    } finally {
      db.close();
    }
  });

  it("recusa versões futuras sem alterar os dados", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec("PRAGMA user_version=99");
      expect(() => migrateDatabase(db)).toThrow("Versão de banco incompatível");
      expect(db.prepare("PRAGMA user_version").get()?.user_version).toBe(99);
    } finally {
      db.close();
    }
  });
});
