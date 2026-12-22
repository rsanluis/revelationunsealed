import { stripVTControlCharacters } from "node:util";
import { describe, expect, test } from "vitest";
import { run } from "../../src/esword/cli.js";
import { EswordDatabase } from "../../src/esword/database.js";
import { lookupStrongs, parseStrongsCode } from "../../src/esword/strongs.js";

describe("parseStrongsCode", () => {
  test.each([
    ["H315", { number: 315, languages: ["Hebrew"] }],
    ["h315", { number: 315, languages: ["Hebrew"] }],
    ["G25", { number: 25, languages: ["Greek"] }],
    ["g0025", { number: 25, languages: ["Greek"] }],
    ["315", { number: 315, languages: ["Hebrew", "Greek"] }],
  ])("%s", (code, expected) => {
    expect(parseStrongsCode(code)).toEqual(expected);
  });

  test.each(["", "H", "X1", "H0", "H31a", "GH1"])("rejects %j", (code) => {
    expect(parseStrongsCode(code)).toBeUndefined();
  });
});

describe("lookupStrongs", () => {
  test("Hebrew entry", () => {
    expect(lookupStrongs(parseStrongsCode("H315")!)).toEqual([
      {
        code: "H315",
        language: "Hebrew",
        lemma: "אַחְרַח",
        transliteration: "ʼAchrach",
        pronunciation: "akh-rakh'",
        derivation: "from H310 (אַחַר) and H251 (אָח); after (his) brother;",
        definition: "Achrach, an Israelite",
        kjvDefinition: "Aharah.",
      },
    ]);
  });

  test("Greek entry, trimmed and without pronunciation", () => {
    const [entry] = lookupStrongs(parseStrongsCode("g25")!);
    expect(entry).toMatchObject({
      code: "G25",
      language: "Greek",
      lemma: "ἀγαπάω",
      transliteration: "agapáō",
      definition: "to love (in a social or moral sense)",
    });
    expect(entry!.pronunciation).toBeUndefined();
  });

  test("a bare number gives Hebrew then Greek", () => {
    expect(lookupStrongs(parseStrongsCode("315")!).map((e) => e.code)).toEqual([
      "H315",
      "G315",
    ]);
  });

  test("a number past the Greek range gives Hebrew only", () => {
    expect(lookupStrongs(parseStrongsCode("7000")!).map((e) => e.code)).toEqual([
      "H7000",
    ]);
  });
});

describe("esword strong", () => {
  const strong = async (...args: string[]) => {
    const lines: string[] = [];
    const write = (text: string) => lines.push(stripVTControlCharacters(text));
    const code = await run(["strong", ...args], { out: write, err: write }, () =>
      EswordDatabase.open(),
    );
    return { code, text: lines.join("\n") };
  };

  test("without options shows the usage", async () => {
    const { code, text } = await strong();
    expect(code).toBe(0);
    expect(text).toContain("Usage: esword strong");
  });

  test.each([
    ["-c", "H315"],
    ["--code", "h315"],
    ["-code", "H315"],
    ["-c=H315"],
  ])("shows the entry with %s", async (...args) => {
    const { code, text } = await strong(...args);
    expect(code).toBe(0);
    expect(text).toContain("H315  Hebrew  אַחְרַח  ʼAchrach  (akh-rakh')");
    expect(text).toContain("  Definition  Achrach, an Israelite");
    expect(text).not.toContain("G315");
  });

  test("a bare number shows both languages", async () => {
    const { text } = await strong("-c", "315");
    expect(text).toContain("H315  Hebrew");
    expect(text).toContain("G315  Greek  ἀναγκάζω  anankázō");
  });

  test.each([
    ["X1", "Invalid Strong's code [X1]"],
    ["H9000", "No Strong's entry for [H9000] in Hebrew"],
    ["G3205", "Strong's Greek numbering skips G2717 and G3203 to G3302"],
  ])("rejects %s", async (code, message) => {
    const { code: exitCode, text } = await strong("-c", code);
    expect(exitCode).toBe(1);
    expect(text).toContain(message);
  });
});
