import { describe, expect, test } from "vitest";
import {
  determineMonthAndDay,
  monthDay,
  Operation,
} from "../../src/dateUtil.js";

describe("joy test 1", () => {
  test("determineMonthAndDay: add from MonthDay returns October 30", () => {
    const description =
      "G5479 χαρά chara khar-ah' From G5463; cheerfulness, that is, calm delight: - gladness, X greatly, (X be exceeding) joy (-ful, -fully, -fulness, -ous).";
    expect(
      determineMonthAndDay(monthDay(10, 30), Operation.ADD, 5479, description),
    ).toBe("October 30");
  });
});

describe("joy test 2", () => {
  test("determineMonthAndDay: add from MonthDay returns October 30", () => {
    const description =
      "G5479 χαρά chara khar-ah' From G5463; cheerfulness, that is, calm delight: - gladness, X greatly, (X be exceeding) joy (-ful, -fully, -fulness, -ous).";
    expect(
      determineMonthAndDay(
        monthDay(10, 30),
        Operation.SUBTRACT,
        5479,
        description,
      ),
    ).toBe("October 30");
  });
});
