import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_86_Matches_Test.java

describe("SearchDAOImpl_86_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  // H3925
  // לָמַד
  // lâmad
  // law-mad'
  // A primitive root; properly to goad, that is, (by implication) to teach
  // (the rod being an Oriental incentive): - [un-] accustomed, X diligently, expert,
  // instruct, learn, skilful, teach (-er, -ing).
  // Total KJV occurrences: 86
  test("testSearchByKeyword_H3925_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("H3925", "OldTestament");
    expect(resultsList).toHaveLength(80);
    expect(countMatches(resultsList)).toBe(86);
  });

  test("testSearchByKeyword_Vanity_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("vanity", "Bible");
    expect(resultsList).toHaveLength(79);
    expect(countMatches(resultsList)).toBe(86);
  });

  /*
    G2540
    καιρός
    kairos
    kahee-ros'
    Of uncertain affinity; an occasion, that is, set or proper time: - X always, opportunity, (convenient, due) season, (due, short, while) time, a while. Compare G5550.
    Total KJV occurrences: 86
   */
  test("testSearchByKeyword_G2540_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("G2540", "NewTestament");
    expect(resultsList).toHaveLength(81);
    expect(countMatches(resultsList)).toBe(86);
  });

  test("testSearchByKeyword_H7891_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("H7891", "OldTestament");
    expect(resultsList).toHaveLength(78);
    expect(countMatches(resultsList)).toBe(86);
  });

  test("testSearchByKeyword_Vision_Visions_AndContext_OldTestament", () => {
    const visionList = db.searchByKeywordAndContext("vision", "OldTestament");
    const matchesForVision = countMatches(visionList);
    expect(visionList).toHaveLength(58);
    expect(matchesForVision).toBe(64);

    const visionsList = db.searchByKeywordAndContext("visions", "OldTestament");
    const matchesForVisions = countMatches(visionsList);
    expect(visionsList).toHaveLength(22);
    expect(matchesForVisions).toBe(22);

    // 64 + 22 = 86 total matches for vision/visons in the Old Testament
    expect(matchesForVision + matchesForVisions).toBe(86);
  });
});
