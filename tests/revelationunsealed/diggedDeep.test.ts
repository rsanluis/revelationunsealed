import { describe, expect, test } from "vitest";
import {
  determineMonthAndDay,
  monthDay,
  Operation,
} from "../../src/dateUtil.js";

describe("digged deep", () => {
  test("determineMonthAndDay: add from MonthDay returns May 13", () => {
    const description =
      "Luke 6:48 He is like a man which built an house, and digged deep, G900 and laid the foundation on a rock: and when the flood arose, the stream beat vehemently upon that house, and could not shake it: for it was founded upon a rock.";
    expect(
      determineMonthAndDay(
        monthDay(10, 30),
        Operation.SUBTRACT,
        900,
        description,
      ),
    ).toBe("May 13");
  });
});
