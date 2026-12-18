import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_69_Matches_Test.java

describe("SearchDAOImpl_69_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  test("testSearchByKeyword_Obey_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("obey", "Bible");
    expect(resultsList).toHaveLength(66);
    expect(countMatches(resultsList)).toBe(69);
  });

  // G5140
  // τρεῖς, τρία
  // treis    tria
  // trice, tree'-ah
  // A primary (plural) number; “three”: - three.
  // Total KJV occurrences: 69
  test("testSearchByKeyword_G5140_AndContext_Bible", () => {
    const resultsList = db.searchByKeywordAndContext("g5140", "Bible");
    expect(resultsList).toHaveLength(60);
    expect(countMatches(resultsList)).toBe(69);
    // 69 divided by 3 = 23 which stands for "I AM"
    // 60 divided by 3 = 20 which stands for the "waiting period"
    // https://www.biblestudy.org/bibleref/meaning-of-numbers-in-bible/20.html
    // 2520 divided by 20 = 126
    // The English word "appointed" is listed 126 times in 126 King James Bible verses.
    // https://www.biblestudy.org/bibleref/meaning-of-numbers-in-bible/126.html
    // "Appointed" time
  });
});
