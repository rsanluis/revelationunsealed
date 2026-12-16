import { describe, expect, test } from "vitest";
import {
  determineMonthAndDay,
  monthDay,
  Operation,
} from "../../src/dateUtil.js";

describe("servant", () => {
  test("determineMonthAndDay: subtract from MonthDay returns May 13", () => {
    const description =
      "H5649 עֲבַד ‛ăbad ab-ad' (Chaldee); from H5648; a servant: - servant. The gematria value for Strong's H5649 (abad, עֲבַד) is 76—the exact same value as H5650 (eved, עֶבֶד).";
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
