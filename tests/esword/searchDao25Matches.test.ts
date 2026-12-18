import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_25_Matches_Test.java

const NUMBER_GRACE_UPON_GRACE_25 = 25;

describe("SearchDAOImpl_25_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
   * H1290
   * בֶּרֶךְ
   * berek
   * beh'-rek
   * From H1288; a knee: - knee.
   * Total KJV occurrences: 25
   *
   * H1288 - A primitive root; to kneel; by implication to ***bless*** God (as an act of adoration)
   *
   * This is exactly what I did to derive the timeline:
   * 1) Fear the Lord
   *   Proverbs 9:10  The fear of the LORD is the beginning of wisdom:
   *   and the knowledge of the holy is understanding.
   * 2) Pray for wisdom
   *   James 1:5  If any of you lack wisdom, let him ask of God, that giveth to all men liberally,
   *   and upbraideth not; and it shall be given him.
   * 3) Bless God by praying on your knees
   *   1Kings 8:54  And it was so, that when Solomon had made an end of praying all this prayer and
   *   supplication unto the LORD, he arose from before the altar of the LORD, from kneeling on
   *   his knees with his hands spread up to heaven.
   */
  test("testSearchByKeyword_H1290_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("H1290", "OldTestament");
    expect(resultsList).toHaveLength(25);
    expect(countMatches(resultsList)).toBe(NUMBER_GRACE_UPON_GRACE_25);
  });
});
