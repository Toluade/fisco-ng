import { describe, expect, it } from "vitest";
import { applyBrackets } from "./calculator";

describe("applyBrackets", () => {
  it("charges nothing on the first ₦800,000", () => {
    expect(applyBrackets(800_000).annualTax).toBe(0);
  });

  it("charges each slice of income at its own band's rate", () => {
    // 800k @ 0% + 2.2m @ 15% + 2m @ 18%
    expect(applyBrackets(5_000_000).annualTax).toBeCloseTo(690_000);
  });

  it("always returns every band, even those not reached", () => {
    expect(applyBrackets(0).bandBreakdown).toHaveLength(6);
    expect(applyBrackets(1_000_000).bandBreakdown).toHaveLength(6);
  });
});
