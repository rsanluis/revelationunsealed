import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_300_Matches_Test.java

describe("SearchDAOImpl_300_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
   * https://web.archive.org/web/20230620142124/https://livingwordin3d.com/discovery/2017/02/27/hebrew-word-study-the-number-300-sheen/
   * In the New Testament, the words (me or I) are used interchangeably for g3165
   */
  test("testSearchByKeyword_G3165_AndContext_NewTestament", () => {
    const resultsList = db.searchByKeywordAndContext("g3165", "NewTestament");
    expect(resultsList).toHaveLength(275);
    expect(countMatches(resultsList)).toBe(300);
  });
});
