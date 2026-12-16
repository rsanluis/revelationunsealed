import { describe, expect, test } from "vitest";
import { getHebrewGematriaValue } from "../../src/gematriaUtil.js";

describe("servant in ancient Hebrew", () => {
  test("Eved (עֶבֶד) — Ayin, Bet, Dalet — has a gematria value of 76", () => {
    // Ayin (70) + Bet (2) + Dalet (4) = 76
    expect(getHebrewGematriaValue("עֶבֶד")).toBe(76);
    expect(getHebrewGematriaValue("עבד")).toBe(76);
  });
});
