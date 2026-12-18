import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { EswordDatabase } from "../../src/esword/database.js";

// Migrated from esword-cli: src/test/java/com/codified/esword/dao/DetailsDAOTest.java

describe("DetailsDAOTest", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  test("testFindById", () => {
    expect(db.findDetailsById("KJV+")).toEqual({
      abbreviation: "KJV+",
      title: "King James Version w/ Strong's Numbers",
      information:
        "<p>This is the 1769 King James Version of the Holy Bible (also known as the Authorized Version) " +
        "with the words of Jesus Christ in red.  Includes Strong's numbers for looking up the original Hebrew or Greek word " +
        "in a lexicon.</p><p>Derivative Work, Copyright &copy; 2002-2019 by Rick Meyers. All rights reserved.</p>",
      version: 4,
      oldTestament: 1,
      newTestament: 1,
      apocrypha: 0,
      strongs: 1,
      rightToLeft: 0,
    });
  });
});
