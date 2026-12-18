import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_369_Matches_Test.java

describe("SearchDAOImpl_369_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
   * Rev_14:8
   * And there followed another angel, saying, Babylon is fallen, is fallen, that
   * great city, because she made all nations
   * **drink** of the wine of the wrath of her fornication.
   */
  test("testSearchByKeyword_Drink_AndContext_Bible", () => {
    const resultsList = db.searchByKeywordAndContext("drink", "Bible");
    expect(resultsList).toHaveLength(327);
    expect(countMatches(resultsList)).toBe(369);
  });

  // Notice that 3-6-9 becomes a full circle with 3 slices of 3's
  // 2520 divided by 420 equals 6
  test("testSearchByKeyword_Flesh_AndContext_Bible", () => {
    const resultsList = db.searchByKeywordAndContext("flesh", "Bible");
    expect(resultsList).toHaveLength(369);
    expect(countMatches(resultsList)).toBe(420);
  });

  // G326
  // ἀναζάω
  // anazaō
  // an-ad-zah'-o
  // From G303 and G2198; to recover life (literally or figuratively): - (be a-) live again, revive.
  // Total KJV occurrences: 5
  //   esword search -c Bible -w g326
  //   verses: 5  matches: 5
  test("testSearchByKeyword_Father_AndContext_NewTestament", () => {
    const resultsList = db.searchByKeywordAndContext("father", "NewTestament");
    expect(resultsList).toHaveLength(326);
    expect(countMatches(resultsList)).toBe(369);
  });
});
