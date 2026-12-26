import type { DatabaseSync } from "node:sqlite";

const migrations = [
  `
    CREATE TABLE IF NOT EXISTS matches (id TEXT PRIMARY KEY, finished TEXT NOT NULL, winner INTEGER, replay TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL, rating INTEGER NOT NULL DEFAULT 1000, played INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS tournaments (code TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS room_snapshots (code TEXT PRIMARY KEY, format INTEGER NOT NULL, rules TEXT NOT NULL, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS doubles_snapshots (code TEXT PRIMARY KEY, format INTEGER NOT NULL, data TEXT NOT NULL);
  `,
];

export function migrateDatabase(db: DatabaseSync): void {
  const version = Number(db.prepare("PRAGMA user_version").get()?.user_version);
  if (!Number.isInteger(version) || version < 0 || version > migrations.length)
    throw Error("Versão de banco incompatível");
  db.exec("PRAGMA journal_mode=WAL");
  for (let index = version; index < migrations.length; index++) {
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(migrations[index]);
      db.exec("PRAGMA user_version=" + (index + 1));
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}
