import { stripVTControlCharacters } from "node:util";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { removeStrongs, run } from "../../src/esword/cli.js";
import { EswordDatabase } from "../../src/esword/database.js";

describe("findBooksByTitle", () => {
  let db: EswordDatabase;

  beforeAll(async () => {
    db = await EswordDatabase.open();
  });

  afterAll(() => {
    db?.close();
  });

  const titles = (title: string) =>
    db.findBooksByTitle(title).map((book) => book.title);

  test.each([
    ["Genesis", ["Genesis"]],
    ["GENESIS", ["Genesis"]],
    ["gen", ["Genesis"]],
    ["Php", ["Philippians"]],
    ["1sa", ["1 Samuel"]],
    ["song of solomon", ["Song of Solomon"]],
    ["Psalm", ["Psalms"]],
    ["Job", ["Job"]],
    ["Joh", ["John"]],
    ["Phil", ["Philippians", "Philemon"]],
    ["Jud", ["Judges", "Jude"]],
    ["Jude", ["Jude"]],
    ["Jo", []],
    ["Genesi", []],
  ])("%s", (title, expected) => {
    expect(titles(title)).toEqual(expected);
  });
});

describe("esword verses", () => {
  const verses = async (...args: string[]) => {
    const lines: string[] = [];
    const write = (text: string) => lines.push(stripVTControlCharacters(text));
    const code = await run(["verses", ...args], { out: write, err: write }, () =>
      EswordDatabase.open(),
    );
    return { code, text: lines.join("\n") };
  };

  test("without options shows the usage", async () => {
    const { code, text } = await verses();
    expect(code).toBe(0);
    expect(text).toContain("Usage: esword verses");
  });

  test("shows one verse", async () => {
    const { code, text } = await verses("-v", "Genesis:3:1");
    expect(code).toBe(0);
    expect(text).toMatch(/^Genesis 3:1 {2}Now the serpent/m);
    expect(text).not.toContain("Genesis 3:2");
  });

  test("shows a range of verses", async () => {
    const { code, text } = await verses("--verse", "genesis:3:3-9");
    expect(code).toBe(0);
    const refs = text.match(/^Genesis 3:\d+/gm);
    expect(refs).toEqual([3, 4, 5, 6, 7, 8, 9].map((v) => `Genesis 3:${v}`));
  });

  test("accepts -verse", async () => {
    const { code, text } = await verses("-verse", "Rev:1:1");
    expect(code).toBe(0);
    expect(text).toMatch(/^Revelation 1:1 /m);
  });

  test.each([
    ["Phil:1:1", "Specify one of: Philippians, Philemon"],
    ["Jud:1:1", "Specify one of: Judges, Jude"],
    ["Xyz:1:1", "Unknown book title [Xyz]"],
    ["Gen:51:1", "Genesis has 50 chapters"],
    ["Gen:3:25", "Genesis 3 has 24 verses"],
    ["Gen:3:9-3", "Invalid verse range [9-3]"],
    ["Gen3:1", "Invalid verse reference [Gen3:1]"],
  ])("rejects %s", async (reference, message) => {
    const { code, text } = await verses("-v", reference);
    expect(code).toBe(1);
    expect(text).toContain(message);
  });
});

describe("hide strongs", () => {
  const esword = async (...args: string[]) => {
    const lines: string[] = [];
    const write = (text: string) => lines.push(stripVTControlCharacters(text));
    const code = await run(args, { out: write, err: write }, () =>
      EswordDatabase.open(),
    );
    return { code, text: lines.join("\n") };
  };

  test("removeStrongs removes single, adjacent and parenthesized numbers", () => {
    expect(
      removeStrongs(
        "And they heard<num>H8085</num> <sup>(</sup><num>H853</num><sup>)</sup> the voice<num>H6963</num> of any<num>H4480</num> <num>H3605</num> beast.<num>H2416</num>",
      ),
    ).toBe("And they heard the voice of any beast.");
    expect(
      removeStrongs(
        "Then said the high priest,<num>G749(G1487</num> <num>G686</num><sup>)</sup> Are<num>G2192</num> these things so?",
      ),
    ).toBe("Then said the high priest, Are these things so?");
  });

  test.each(["-hs", "--hide-strongs"])("verses %s", async (option) => {
    const { code, text } = await esword("verses", option, "-v", "Genesis:3:8");
    expect(code).toBe(0);
    expect(text).toContain(
      "Genesis 3:8  And they heard the voice of the LORD God walking in the garden",
    );
    expect(text).not.toMatch(/[HG]\d/);
  });

  test("verses keeps the numbers without -hs", async () => {
    const { text } = await esword("verses", "-v", "Genesis:3:8");
    expect(text).toContain("heardH8085 (H853) the voiceH6963");
  });

  test("search -v -hs", async () => {
    const { code, text } = await esword(
      "search", "-c", "Bible", "-s", "horses", "-v", "-hs",
    );
    expect(code).toBe(0);
    expect(text).toContain(
      "Genesis 47:17  And they brought their cattle unto Joseph:",
    );
    expect(text).not.toMatch(/[HG]\d/);
  });
});
