import { hasPersistedNumber, isValidDateRange } from "./form-state";

describe("shared form state", () => {
  it("accepts empty ranges and chronological Jalali dates", () => {
    expect(isValidDateRange("", "1405-01-01")).toBe(true);
    expect(isValidDateRange("1404-12-29", "1405-01-01")).toBe(true);
  });

  it("rejects a date range ending before it starts", () => {
    expect(isValidDateRange("1405-01-02", "1405-01-01")).toBe(false);
  });

  it("does not confuse an empty field with a persisted zero", () => {
    expect(hasPersistedNumber(0)).toBe(true);
    expect(hasPersistedNumber("")).toBe(false);
  });
});
