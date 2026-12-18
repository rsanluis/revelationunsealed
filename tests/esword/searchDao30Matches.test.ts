import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_30_Matches_Test.java

describe("SearchDAOImpl_30_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  test("testSearchByKeyword_End_AndBookIDs_27_66", () => {
    // Search both Daniel and Revelation
    const bookIDList = [27, 66];
    const resultsList = db.searchByKeywordAndBookIDs("end", bookIDList);
    expect(resultsList).toHaveLength(27);
    expect(countMatches(resultsList)).toBe(30);
  });
});
