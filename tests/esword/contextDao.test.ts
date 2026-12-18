import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/ContextDAOTest.java

describe("ContextDAOTest", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  test("testFindAll", () => {
    expect(db.findAllContexts()).toHaveLength(12);
  });

  test("testFindById", () => {
    expect(db.findContextById(5)).toMatchObject({
      context: "Wisdom",
      startId: 18,
      endId: 22,
    });
  });

  test("testFindByContext", () => {
    expect(db.findByContext("NewTestament")).toHaveLength(1);
  });

  test("testFindByContextNotFound", () => {
    expect(db.findByContext("ContextNotFound")).toHaveLength(0);
  });
});
