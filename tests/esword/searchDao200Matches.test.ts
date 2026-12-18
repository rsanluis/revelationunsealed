import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countMatches, EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/SearchDAOImpl_200_Matches_Test.java

describe("SearchDAOImpl_200_Matches_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  //
  // 200 is the ancient Hebrew code for Reysh that signifies the head person or
  // Prince.
  // https://letterpile.com/religion/Berisheet-Our-New-Beginning
  // https://raw.githubusercontent.com/rsanluis/esword-cli/main/images/names_of_god/Reysh.png
  //
  // All possible uses of H3519 in the entire KJV+ Bible:
  // {glory,glorious,gloriously,honour,honourable}
  //
  test("testSearchByKeyword_H3519_AndContext_OldTestament", () => {
    const resultsList = db.searchByKeywordAndContext("h3519", "OldTestament");
    expect(resultsList).toHaveLength(189);
    expect(countMatches(resultsList)).toBe(200);
  });
});
