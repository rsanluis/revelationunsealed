import { describe, expect, test } from "vitest";
import {
  determineExactMonthDayAndYear,
  determineMonthAndDay,
  monthDay,
  Operation,
} from "../../src/dateUtil.js";

describe("hope H8431", () => {
  test("determineExactMonthDayAndYear: zero-padded string is accepted", () => {
    expect(
      determineExactMonthDayAndYear("09/30/2007", Operation.ADD, 8431),
    ).toBe("October 30, 2030");
  });
});
