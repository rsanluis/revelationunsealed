import { describe, expect, test } from "vitest";
import {
  determineMonthAndDay,
  monthDay,
  Operation,
} from "../../src/dateUtils.js";

// Ported from esword-cli: src/test/java/com/codified/esword/revelationunsealed/WithoutWitnessTest.java

describe("Servant", () => {
  test("determineMonthAndDay: subtract from MonthDay returns May 13", () => {
    const description =
      "H5649 עֲבַד ‛ăbad ab-ad' (Chaldee); from H5648; a servant: - servant.";
    expect(
      determineMonthAndDay(
        monthDay(10, 30),
        Operation.SUBTRACT,
        5649,
        description,
      ),
    ).toBe("May 13");
  });
});
