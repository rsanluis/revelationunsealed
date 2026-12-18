import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { EswordDatabase } from "../../src/esword/database.js";
import { getSimpleGematriaValue } from "../../src/gematria.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/DerivedOrCalculatedVerses_23_69_Test.java

const NUMBER_DIVINE_PERFECTION_3 = 3;

describe("DerivedOrCalculatedVerses_23_69_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  test("testDerivedMatch_23_69_Test", () => {
    const resultsList = db.searchByBookChapterAndVerse("Exodus", 3, 14);
    expect(resultsList).toHaveLength(1);
    const { scripture } = resultsList[0];
    const matches = scripture.split("I AM").length - 1;
    // Notice that I AM is repeated exactly 3 times for this 1 verse
    expect(matches).toBe(NUMBER_DIVINE_PERFECTION_3);
    const simpleGematriaValue = getSimpleGematriaValue("I AM");
    expect(simpleGematriaValue).toBe(23);
    expect(NUMBER_DIVINE_PERFECTION_3 * simpleGematriaValue).toBe(69);
    // Confirmatory test: WordMatchesTest.testWordMatchesBible_23_Matches_Test
  });
});
