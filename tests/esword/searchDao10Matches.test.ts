import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_10_Matches_Test.java

describe("SearchDAOImpl_10_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
    H5943
    עִלַּי
    ‛illay
    il-lah'ee
    (Chaldee); corresponding to H5942; supreme (that is, God): - (most) high.
    Total KJV occurrences: 10
   */
  test("testSearchByKeyword_H5943_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("H5943", "OldTestament");
    expect(resultsList).toHaveLength(10);
    expect(countMatches(resultsList)).toBe(10);
  });

  test("testSearchByKeyword_Revelation_AndContext_Bible", () => {
    const resultsList = db.searchByKeywordAndContext("revelation", "Bible");
    expect(resultsList).toHaveLength(10);
    expect(countMatches(resultsList)).toBe(10);
  });
});
