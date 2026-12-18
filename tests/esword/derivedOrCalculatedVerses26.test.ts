import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/DerivedOrCalculatedVerses_26_Test.java

describe("DerivedOrCalculatedVerses_26_Test", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  /*
   * 26 as a representation for the number of God
   *
   * Isaiah 45:22  Look unto me, and be ye saved, all the ends of the earth:
   * for I am God, and there is none else.
   *
   * https://www.biblegematria.com/pi-and-the-bible.html
   * https://raw.githubusercontent.com/rsanluis/esword-cli/main/images/numbers_in_bible/26/testDerivedMatch_26_VerseNumber_18584_Test.png
   */
  test("testDerivedMatch_26_VerseNumber_18584_Test", () => {
    const verseNumber = 18584;
    const resultsList = db.findAllVerses();
    // subtract by 1 since index starts at 0
    const verse = resultsList[verseNumber - 1];
    expect(verse.book).toBe(23); // Book    23 is Isaiah
    expect(verse.chapter).toBe(45); // Chapter 45
    expect(verse.verse).toBe(22); // Verse   22
    const valueOfVerseNumber = 1 + 8 + 5 + 8 + 4;
    expect(valueOfVerseNumber).toBe(26);
  });
});
