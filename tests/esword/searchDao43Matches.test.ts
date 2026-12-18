import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_43_Matches_Test.java

describe("SearchDAOImpl_43_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  test("testSearchByKeyword_H1101_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("H1101", "OldTestament");
    expect(resultsList).toHaveLength(41);
    expect(countMatches(resultsList)).toBe(43);
  });
});
