import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_111_Matches_Test.java

describe("SearchDAOImpl_111_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
   * There are 111 matches of 'horses' in the Bible. Horses are frequently
   * mentioned in the Bible
   * within the context of war.
   * To match the results using esword wordmatch from the commandline, do the
   * following:
   * ./esword wordmatch -c Bible -w horses
   * ./esword wordmatch -c Bible -w horses\'
   * then add the results of the two results together (109+2) for a total of 111
   */
  test("testSearchByKeyword_Horses_AndContext_Bible", () => {
    const resultsList = db.searchByKeywordAndContext("horses", "Bible");
    expect(resultsList).toHaveLength(105);
    expect(countMatches(resultsList)).toBe(111);
    // esword wordmatch -c Bible -w horses
    //   109 matches
    // esword wordmatch -c Bible -w horses\'
    //     2 matches
    //   111 total matches using wordmatch
  });
});
