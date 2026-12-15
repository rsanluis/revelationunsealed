import { describe, expect, test } from "vitest";
import {
  determineMonthAndDay,
  monthDay,
  Operation,
} from "../../src/dateUtil.js";

// Ported from esword-cli: src/test/java/com/codified/esword/revelationunsealed/WithoutWitnessTest.java

describe("without witness", () => {
  test("determineMonthAndDay: add from MonthDay returns February 4", () => {
    const description =
      "Act 14:17 Nevertheless he left not himself without witness, G267 in that he did " +
      "good, and gave us rain from heaven, and fruitful seasons, filling our hearts with food and gladness.";
    expect(
      determineMonthAndDay(monthDay(5, 13), Operation.ADD, 267, description),
    ).toBe("February 4");
  });
});
