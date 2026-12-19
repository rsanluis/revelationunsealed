import type { Database } from "@sqlite.org/sqlite-wasm";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { openDatabaseFile } from "../../src/esword/database.js";

// Migrated from esword-db: src/test/java/com/codified/esword/VerifyCountsTest.java
// Uses the official SQLite WebAssembly build instead of a native module, so it also
// runs in browser-based Node environments such as StackBlitz. It includes FTS5,
// which the BibleFTS full-text table needs.
describe("VerifyCounts: row counts of the kjv+matches.bbli tables", () => {
  let db: Database;

  beforeAll(async () => {
    // Load the file into an in-memory, read-only database: the file on disk is never touched.
    db = await openDatabaseFile();
  });

  afterAll(() => {
    db?.close();
  });

  const getRowSizeFromTable = (tableName: string): number =>
    db.selectValue(`select count(*) from "${tableName}"`) as number;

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
