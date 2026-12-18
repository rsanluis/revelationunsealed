import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_06_Matches_Test.java

describe("SearchDAOImpl_06_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
    H8431
    תּוֹחֶלֶת
    tôcheleth
    to-kheh'-leth
    From H3176; expectation: - hope.
    Total KJV occurrences: 6
    Psa 39:7  And now, H6258 Lord, H136 what H4100 wait H6960 I for? my hope H8431 is in thee. 
   */
  test("testSearchByKeyword_H8431_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("H8431", "OldTestament");
    expect(resultsList).toHaveLength(6);
    expect(countMatches(resultsList)).toBe(6);
  });
});
