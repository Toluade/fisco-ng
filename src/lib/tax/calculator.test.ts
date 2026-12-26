import { describe, expect, it } from "vitest";
import { applyBrackets, calculateTax } from "./calculator";
import type { ForeignCurrency, Month, Payment, SelfEmployedInputs } from "./types";
import { MONTHS } from "./types";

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

describe("freelancer tax", () => {
  let nextId = 0;
  function payment(
    month: Month,
    amount: number,
    currency: ForeignCurrency,
    rateToNgn: number | null
  ): Payment {
    return { id: String(nextId++), month, date: null, amount, currency, rateToNgn };
  }

  function calculate(payments: Payment[], overrides: Partial<SelfEmployedInputs> = {}) {
    return calculateTax({
      employmentType: "self-employed",
      year: 2026,
      payments,
      monthlyExpenses: Object.fromEntries(MONTHS.map((m) => [m, 0])) as Record<Month, number>,
      annualRent: 0,
      currentMonth: 11,
      ...overrides,
    });
  }

  it("converts each payment at its own rate, across currencies", () => {
    const result = calculate([
      payment("mar", 2000, "USD", 1500),
      payment("apr", 1000, "GBP", 2000),
    ]);
    expect(result.ytdGrossIncome).toBe(5_000_000);
    expect(result.ytdTaxOwed).toBeCloseTo(690_000);
  });

  it("combines payments in the same month and keeps their original amounts", () => {
    const { monthlyTaxBreakdown: rows } = calculate([
      payment("mar", 1000, "USD", 1500),
      payment("mar", 1000, "USD", 1400),
      payment("mar", 50_000, "NGN", null),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows![0].grossIncomeNgn).toBe(2_950_000);
    expect(rows![0].incomeByCurrency).toEqual({ USD: 2000, NGN: 50_000 });
  });

  it("leaves payments without a rate out of the tax, and counts them", () => {
    const rated = payment("mar", 2000, "USD", 1500);
    const result = calculate([rated, payment("may", 9000, "EUR", null)]);
    expect(result.ytdTaxOwed).toBe(calculate([rated]).ytdTaxOwed);
    expect(result.missingRateCount).toBe(1);
    expect(result.monthlyTaxBreakdown!.map((r) => [r.month, r.missingRateCount])).toEqual([
      ["mar", 0],
      ["may", 1],
    ]);
  });

  it("splits the year's tax across months without changing the total", () => {
    const result = calculate(
      [payment("jan", 3000, "USD", 1500), payment("jun", 3000, "USD", 1350)],
      { annualRent: 1_200_000 }
    );
    const monthly = result.monthlyTaxBreakdown!.reduce((sum, r) => sum + r.taxOwed, 0);
    expect(monthly).toBeCloseTo(result.ytdTaxOwed!);
  });
});
