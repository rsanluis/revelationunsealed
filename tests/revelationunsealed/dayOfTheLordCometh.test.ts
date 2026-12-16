import { describe, expect, test } from "vitest";
import {
  determineMonthAndDay,
  monthDay,
  Operation,
} from "../../src/dateUtil.js";

describe("day of the LORD cometh", () => {
  test("determineMonthAndDay: add from MonthDay returns May 13", () => {
    const description =
      "Zec 14:1 Behold, the day H3117 of the LORD cometh, and thy spoil shall be divided in the midst of thee.";
    expect(
      determineMonthAndDay(monthDay(10, 30), Operation.ADD, 3117, description),
    ).toBe("May 13");
  });
});
