import { describe, expect, test } from "vitest";
import {
  getEnglishGematriaValue,
  getHebrewGematriaValue,
  getSimpleGematriaValue,
} from "../../src/gematria.js";

describe("gematria library tests", () => {
  describe("getSimpleGematriaValue", () => {
    test("A=1 ... Z=26", () => {
      expect(getSimpleGematriaValue("A")).toBe(1);
      expect(getSimpleGematriaValue("Z")).toBe(26);
      expect(getSimpleGematriaValue("ABCDEFGHIJKLMNOPQRSTUVWXYZ")).toBe(351);
    });

    test("is case-insensitive", () => {
      expect(getSimpleGematriaValue("jesus")).toBe(
        getSimpleGematriaValue("JESUS"),
      );
      expect(getSimpleGematriaValue("Jesus")).toBe(74);
    });

    test("ignores non-letters", () => {
      expect(getSimpleGematriaValue("Jesus Christ!")).toBe(151);
      expect(getSimpleGematriaValue("")).toBe(0);
      expect(getSimpleGematriaValue("123 ,.")).toBe(0);
    });
  });

  describe("getHebrewGematriaValue", () => {
    test("Latin letters use the Jewish gematria table", () => {
      expect(getHebrewGematriaValue("Jesus")).toBe(985);
      expect(getHebrewGematriaValue("jesus")).toBe(985);
    });

    test("Hebrew letters, including final forms", () => {
      expect(getHebrewGematriaValue("אבג")).toBe(6);
      // shalom: ש(300) ל(30) ו(6) ם(40)
      expect(getHebrewGematriaValue("שלום")).toBe(376);
      expect(getHebrewGematriaValue("ךםןףץ")).toBe(280);
    });

    test("ignores unmapped characters", () => {
      expect(getHebrewGematriaValue("")).toBe(0);
      expect(getHebrewGematriaValue("- 7 !")).toBe(0);
    });
  });

  describe("getEnglishGematriaValue", () => {
    test("A=6 ... Z=156, case-insensitive", () => {
      expect(getEnglishGematriaValue("a")).toBe(6);
      expect(getEnglishGematriaValue("Z")).toBe(156);
      expect(getEnglishGematriaValue("Jesus")).toBe(
        getEnglishGematriaValue("JESUS"),
      );
    });

    test("matches the samples published on gematrix.org", () => {
      expect(getEnglishGematriaValue("MARK OF BEAST")).toBe(666);
      expect(getEnglishGematriaValue("BEAST TEST")).toBe(666);
      expect(getEnglishGematriaValue("A SATANIC MARK")).toBe(666);
    });

    test("is always 6 x the simple gematria value for plain A-Z text", () => {
      const word = "Revelation Unsealed";
      expect(getEnglishGematriaValue(word)).toBe(
        6 * getSimpleGematriaValue(word),
      );
    });

    test("ignores unmapped characters", () => {
      expect(getEnglishGematriaValue("")).toBe(0);
      expect(getEnglishGematriaValue("123 ,.!")).toBe(0);
    });
  });
});
