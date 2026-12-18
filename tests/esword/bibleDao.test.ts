import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/BibleDAOTest.java

describe("BibleDAOTest", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  test("testCount", () => {
    expect(db.countVerses()).toBe(31102);
  });

  test("testGetByBookId", () => {
    expect(db.findVersesByBook(31)).toHaveLength(21);
  });

  test("testGetByBookIdAndChapterId", () => {
    expect(db.findVersesByBookAndChapter(31, 1)).toHaveLength(21);
  });

  test("testGetByScriptureId", () => {
    expect(db.getVerse(1, 1, 1)?.scripture).toBe(
      "In the beginning<num>H7225</num> God<num>H430</num> created<num>H1254</num> " +
        "<sup>(</sup><num>H853</num><sup>)</sup> the heaven<num>H8064</num> and the earth.<num>H776</num>",
    );
  });

  test("testGetByScriptureIdNotFound", () => {
    expect(db.getVerse(0, 1, 1)).toBeUndefined();
  });
});
