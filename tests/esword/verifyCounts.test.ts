import sqlite3InitModule, { type Database } from "@sqlite.org/sqlite-wasm";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Migrated from esword-db: src/test/java/com/codified/esword/VerifyCountsTest.java
// Uses the official SQLite WebAssembly build instead of a native module, so it also
// runs in browser-based Node environments such as StackBlitz. It includes FTS5,
// which the BibleFTS full-text table needs.
const dbPath = fileURLToPath(
  new URL("../../kjv+matches.bbli", import.meta.url),
);

describe("VerifyCounts: row counts of the kjv+matches.bbli tables", () => {
  let db: Database;

  beforeAll(async () => {
    const sqlite3 = await sqlite3InitModule();
    const { capi, wasm } = sqlite3;
    // Load the file into an in-memory, read-only database: the file on disk is never touched.
    const bytes = new Uint8Array(readFileSync(dbPath));
    const pointer = wasm.allocFromTypedArray(bytes);
    db = new sqlite3.oo1.DB();
    const rc = capi.sqlite3_deserialize(
      db.pointer!,
      "main",
      pointer,
      bytes.length,
      bytes.length,
      capi.SQLITE_DESERIALIZE_FREEONCLOSE | capi.SQLITE_DESERIALIZE_READONLY,
    );
    db.checkRc(rc);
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
