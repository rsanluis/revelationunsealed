import { describe, expect, test } from "vitest";
import {
  determineMonthAndDay,
  monthDay,
  Operation,
} from "../../src/dateUtils.js";

describe("Finish", () => {
  test("determineMonthAndDay: add from MonthDay returns October 30", () => {
    const description =
      "Luke 14:28 For which of you, intending to build a tower, sitteth not down first, and counteth the cost, whether he have sufficient to finish G535 it?";
    expect(
      determineMonthAndDay(monthDay(5, 13), Operation.ADD, 535, description),
    ).toBe("October 30");
  });
});
