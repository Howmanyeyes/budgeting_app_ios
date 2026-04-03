import { describe, expect, it } from "vitest";
import { addMoneyMinor, subtractMoneyMinor, toMoneyMinor } from "./Money";

describe("Money minor units", () => {
  it("accepts integer minor units", () => {
    expect(toMoneyMinor(100)).toBe(100);
  });

  it("rejects floating-point values", () => {
    expect(() => toMoneyMinor(10.25)).toThrow("integer minor units");
  });

  it("adds and subtracts integer minor values", () => {
    const base = toMoneyMinor(500);
    const delta = toMoneyMinor(120);
    expect(addMoneyMinor(base, delta)).toBe(620);
    expect(subtractMoneyMinor(base, delta)).toBe(380);
  });
});

