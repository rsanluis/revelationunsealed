import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/BookDAOTest.java

describe("BookDAOTest", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  test("testFindAll", () => {
    expect(db.findAllBooks()).toHaveLength(66);
  });

  test("testFindById", () => {
    expect(db.findBookById(1)).toEqual({
      id: 1,
      title: "Genesis",
      shortTitle: "Gen",
      chapters: 50,
    });
  });
});
