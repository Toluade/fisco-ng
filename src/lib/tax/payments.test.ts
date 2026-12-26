import { describe, expect, it } from "vitest";
import { monthOfDate, paymentToNgn, toIsoDate, totalPayments } from "./payments";
import type { Payment } from "./types";

function payment(overrides: Partial<Payment>): Payment {
  return {
    id: "p",
    month: "mar",
    date: "2026-03-10",
    amount: 1000,
    currency: "USD",
    rateToNgn: 1500,
    ...overrides,
  };
}

describe("paymentToNgn", () => {
  it("uses the payment's own rate", () => {
    expect(paymentToNgn(payment({ amount: 2000, rateToNgn: 1500 }))).toBe(3_000_000);
  });

  it("needs no rate for naira", () => {
    expect(paymentToNgn(payment({ currency: "NGN", rateToNgn: null }))).toBe(1000);
  });

  it("returns null rather than guessing when the rate is missing", () => {
    expect(paymentToNgn(payment({ rateToNgn: null }))).toBeNull();
    expect(paymentToNgn(payment({ rateToNgn: 0 }))).toBeNull();
  });
});

describe("totalPayments", () => {
  it("adds mixed currencies, leaving out and counting missing rates", () => {
    const totals = totalPayments([
      payment({ amount: 2000, rateToNgn: 1500 }),
      payment({ amount: 500, rateToNgn: 1400 }),
      payment({ amount: 1000, currency: "GBP", rateToNgn: 2000 }),
      payment({ amount: 9999, rateToNgn: null }),
    ]);
    expect(totals).toEqual({
      ngn: 5_700_000,
      byCurrency: { USD: 2500, GBP: 1000 },
      missingRateCount: 1,
    });
  });
});

describe("dates", () => {
  it("reads the month from an ISO date", () => {
    expect(monthOfDate("2026-01-31")).toBe("jan");
    expect(monthOfDate("2026-12-01")).toBe("dec");
  });

  it("formats the local calendar date", () => {
    expect(toIsoDate(new Date(2026, 0, 1, 0, 5))).toBe("2026-01-01");
  });
});
