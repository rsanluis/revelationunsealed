import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_35_Matches_Test.java

describe("SearchDAOImpl_35_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
    H7093
    קֵץ
    qêts
    kates
    Contracted from H7112; an extremity; adverbially (with prepositional prefix) after: -  + after, (utmost) border, end, [in-] finite, X process.
    Total KJV occurrences within Major Prophets: 35
   */
  test("testSearchByKeyword_H7093_AndContext_MajorProphets", () => {
    const resultsList = db.searchByKeywordAndContext("H7093", "MajorProphets");
    expect(resultsList).toHaveLength(30);
    expect(countMatches(resultsList)).toBe(35);
  });

  test("testSearchByKeyword_Authority_AndContext_NewTestament", () => {
    const resultsList = db.searchByKeywordAndContext(
      "authority",
      "NewTestament",
    );
    expect(resultsList).toHaveLength(32);
    expect(countMatches(resultsList)).toBe(35);
  });

  test("testSearchByKeyword_Flood_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("flood", "OldTestament");
    expect(resultsList).toHaveLength(32);
    expect(countMatches(resultsList)).toBe(35);
  });

  test("testSearchByKeyword_Blood_AndContext_PaulsLetters", () => {
    const resultsList = db.searchByKeywordAndContext("blood", "PaulsLetters");
    expect(resultsList).toHaveLength(33);
    expect(countMatches(resultsList)).toBe(35);
  });
});
