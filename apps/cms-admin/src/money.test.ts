import { it, expect } from "vitest";
import { aznToMinor, minorToAzn } from "./money";
it("stores AZN decimals as exact integer minor units", () => {
  expect(aznToMinor("25,90")).toBe("2590");
  expect(aznToMinor("30.05")).toBe("3005");
  expect(aznToMinor("0.29")).toBe("29");
  expect(minorToAzn("2500")).toBe("25");
});
it("rejects invalid, negative, excessive precision and out-of-range prices", () => {
  for (const value of ["", "-1", "25.999", "NaN", "1e5", "1000000.01"])
    expect(aznToMinor(value)).toBeUndefined();
});
