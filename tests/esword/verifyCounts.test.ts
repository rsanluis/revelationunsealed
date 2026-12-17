import Database from "better-sqlite3";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Migrated from esword-db: src/test/java/com/codified/esword/VerifyCountsTest.java
const dbPath = fileURLToPath(
  new URL("../../kjv+matches.bbli", import.meta.url),
);

describe("VerifyCounts: row counts of the kjv+matches.bbli tables", () => {
  let db: Database.Database;

  beforeAll(() => {
    db = new Database(dbPath, { readonly: true, fileMustExist: true });
  });

  afterAll(() => {
    db?.close();
  });

  const getRowSizeFromTable = (tableName: string): number =>
    (db.prepare(`select count(*) as count from "${tableName}"`).get() as {
      count: number;
    }).count;

  test.each([
    ["Bible", 31102],
    ["BibleFTS", 31102],
    ["Details", 1],
    ["Book", 66],
    ["Context", 12],
    ["WordMatchesBible", 26971],
    ["WordMatchesDan", 2383],
    ["WordMatchesDanRev", 4036],
    ["WordMatchesRev", 2258],
  ])("%s has %i rows", (tableName, expected) => {
    expect(getRowSizeFromTable(tableName)).toBe(expected);
  });
});
