import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_42_Matches_Test.java

describe("SearchDAOImpl_42_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
   * G5056
   * τέλος
   * telos
   * tel'-os
   * From a primary word τέλλω tellō (to set out for a definite point or goal);
   * properly the point aimed at as a limit, that is,
   * (by implication) the conclusion of an act or state (termination [literally,
   * figuratively or indefinitely], result [immediate,
   * ultimate or prophetic], purpose); specifically an impost or levy (as paid): -
   * + continual, custom, end (-ing), finally, uttermost.
   * Compare G5411.
   * Total KJV occurrences: 42
   */
  test("testSearchByKeyword_G5056_AndContext_NewTestament", () => {
    const resultsList = db.searchByKeywordAndContext("G5056", "NewTestament");
    expect(resultsList).toHaveLength(41);
    expect(countMatches(resultsList)).toBe(42);
  });

  /*
   * G5064
   * τέσσαρες, τέσσαρα
   * tessares    tessara
   * tes'-sar-es, tes'-sar-ah
   * Neuter and a plural number; four: - four.
   * Total KJV occurrences: 42
   */
  test("testSearchByKeyword_G5064_AndContext_NewTestament", () => {
    const resultsList = db.searchByKeywordAndContext("G5064", "NewTestament");
    expect(resultsList).toHaveLength(35);
    expect(countMatches(resultsList)).toBe(42);
  });
});
