import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_60_Matches_Test.java

describe("SearchDAOImpl_60_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
    H2555
    חָמָס
    châmâs
    khaw-mawce'
    From H2554; violence; by implication wrong; by metonymy unjust gain: - cruel (-ty), damage, false, injustice, X oppressor, unrighteous, violence (against, done), violent (dealing), wrong.
    Total KJV occurrences: 60
   */
  test("testSearchByKeyword_H2555_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("H2555", "OldTestament");
    expect(resultsList).toHaveLength(59);
    expect(countMatches(resultsList)).toBe(60);
    // Uses of h2555: {violence,wrong,cruelty,unrighteous,false,violent,injustice,cruel,oppressor,damage}
  });
});
