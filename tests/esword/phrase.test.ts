import { stripVTControlCharacters } from "node:util";
import { describe, expect, test } from "vitest";
import { run } from "../../src/esword/cli.js";
import { EswordDatabase } from "../../src/esword/database.js";
import { highlightPhrase, phrasePattern } from "../../src/esword/scripture.js";

const highlight = (scripture: string, phrase: string) =>
  highlightPhrase(scripture, phrasePattern(phrase));

describe("highlightPhrase", () => {
  test("ignores Strong's numbers and tags between the words", () => {
    expect(
      highlight(
        "<red>that shall</red><num>G3195</num> <red>come to pass,</red><num>G1096</num>",
        "shall come to pass",
      ),
    ).toEqual({
      scripture:
        "<red>that <match>shall</match></red><num>G3195</num> <red><match>come to pass</match>,</red><num>G1096</num>",
      matches: 1,
    });
  });

  test("counts every occurrence, in any case", () => {
    expect(highlight("Holy, holy, holy", "HOLY").matches).toBe(3);
  });

  test.each([
    ["become", "come"],
    ["comes", "come"],
    ["Holy, holy", "holy holy"],
    ["heard<num>H8085</num> it", "H8085"],
    ["abc", "a.c"],
  ])("in %j does not find %j", (scripture, phrase) => {
    expect(highlight(scripture, phrase)).toEqual({ scripture, matches: 0 });
  });
});

describe("esword phrase", () => {
  const phrase = async (...args: string[]) => {
    const lines: string[] = [];
    const write = (text: string) => lines.push(stripVTControlCharacters(text));
    const code = await run(["phrase", ...args], { out: write, err: write }, () =>
      EswordDatabase.open(),
    );
    return { code, text: lines.join("\n") };
  };

  test("without options shows the usage", async () => {
    const { code, text } = await phrase();
    expect(code).toBe(0);
    expect(text).toContain("Usage: esword phrase");
    expect(text).not.toContain("Error");
  });

  test("shows only the counts", async () => {
    const { code, text } = await phrase("-c", "Bible", "-s", "shall come to pass");
    expect(code).toBe(0);
    expect(text.trim()).toBe("verses: 129   matches: 129");
  });

  test("-v shows the verses too", async () => {
    const { text } = await phrase("-c=Bible", "-s=shall come to pass", "-v");
    expect(text.match(/^[\w ]+ \d+:\d+ {2}/gm)).toHaveLength(129);
    expect(text).toMatch(/^Luke 21:36 {2}/m);
    expect(text).toContain("verses: 129   matches: 129");
  });

  test("-hs hides the Strong's numbers", async () => {
    const { text } = await phrase(
      "-v", "-hs", "-c", "GospelsActs", "-s", "shall come to pass",
    );
    expect(text).toContain("all these things that shall come to pass, and to stand");
    expect(text).not.toMatch(/[HG]\d/);
  });

  test.each([
    [["-s", "in the beginning"], "Missing search context"],
    [["-c", "Bible"], "Missing search string"],
    [["-c", "Bible", "-s", " "], "Missing search string"],
    [["-c", "Xyz", "-s", "in the beginning"], "Invalid search context [Xyz]"],
  ])("rejects %j", async (args, message) => {
    const { code, text } = await phrase(...args);
    expect(code).toBe(1);
    expect(text).toContain(message);
    expect(text).toContain("Usage: esword phrase");
  });
});
