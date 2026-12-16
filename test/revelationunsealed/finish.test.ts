import { describe, expect, test } from "vitest";
import {
  determineMonthAndDay,
  monthDay,
  Operation,
} from "../../src/dateUtil.js";

describe("finish test 1: Add 535 days to May 13", () => {
  test("determineMonthAndDay: add from MonthDay returns October 30", () => {
    const description =
      "Luke 14:28 For which of you, intending to build a tower, sitteth not down first, and counteth the cost, whether he have sufficient to finish G535 it?";
    expect(
      determineMonthAndDay(monthDay(5, 13), Operation.ADD, 535, description),
    ).toBe("October 30");
  });
});

describe("finish test 2: Subtract 535 days from October 30", () => {
  test("determineMonthAndDay: subtract from MonthDay returns May 13", () => {
    const description =
      "Luke 14:28 For which of you, intending to build a tower, sitteth not down first, and counteth the cost, whether he have sufficient to finish G535 it?";
    expect(
      determineMonthAndDay(
        monthDay(10, 30),
        Operation.SUBTRACT,
        535,
        description,
      ),
    ).toBe("May 13");
  });
});
