import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_09_Matches_Test.java

describe("SearchDAOImpl_09_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
   * H8086
   * שְׁמַע
   * shema‛
   * shem-ah'
   * (Chaldee); corresponding to H8085: - hear, obey.
   * Total KJV occurrences: 9
   * Compare to the keyword 'obey' where matches in the entire Bible spans 66 verses and 69 matches
   */
  test("testSearchByKeyword_H8086_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("H8086", "OldTestament");
    expect(resultsList).toHaveLength(9);
    expect(countMatches(resultsList)).toBe(9);
  });

  /*
   * Mat_11:25  At that time Jesus answered and said, I thank thee, O Father, Lord
   * of heaven and earth,
   * because thou hast hid these things from the wise and prudent, and hast
   * revealed them unto babes.
   *
   * Luk_10:21  In that hour Jesus rejoiced in spirit, and said, I thank thee, O
   * Father, Lord of heaven
   * and earth, that thou hast hid these things from the wise and prudent, and
   * hast revealed them unto
   * babes: even so, Father; for so it seemed good in thy sight.
   *
   * G3516
   * νήπιος
   * nēpios
   * nay'-pee-os
   * From an obsolete particle νη ne; implying negation and G2031; not speaking,
   * that is, an infant (minor);
   * figuratively a simple minded person, an immature Christian: - babe, child (+
   * -ish).
   * Total KJV occurrences: 14
   */
  test("testSearchByKeyword_Babes_AndContext_Bible", () => {
    // 3-6-9 match
    // 3 matches in Old Testament
    // 6 matches in New Testament
    // 9 matches in Total
    let resultsList = db.searchByKeywordAndContext("babes", "OldTestament");
    expect(resultsList).toHaveLength(3);
    expect(countMatches(resultsList)).toBe(3);
    resultsList = db.searchByKeywordAndContext("babes", "NewTestament");
    expect(resultsList).toHaveLength(6);
    expect(countMatches(resultsList)).toBe(6);
    resultsList = db.searchByKeywordAndContext("babes", "Bible");
    expect(resultsList).toHaveLength(9);
    expect(countMatches(resultsList)).toBe(9);
  });
});
