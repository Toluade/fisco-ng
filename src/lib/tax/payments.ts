import type { CurrencyTotals, Month, Payment } from "./types";
import { MONTHS } from "./types";

// ─── Dates ───────────────────────────────────────────────────────────────────

/** Local calendar date as YYYY-MM-DD (toISOString would shift it to UTC). */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function monthOfDate(isoDate: string): Month {
  return MONTHS[Number(isoDate.slice(5, 7)) - 1];
}

// ─── Identity ────────────────────────────────────────────────────────────────

// Not crypto.randomUUID: it is missing when the app is opened over plain http
export function newPaymentId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// ─── Conversion ──────────────────────────────────────────────────────────────

/** Naira value at the payment's own rate, or null when its rate is missing. */
export function paymentToNgn(
  payment: Pick<Payment, "amount" | "currency" | "rateToNgn">
): number | null {
  if (payment.currency === "NGN") return payment.amount;
  if (!payment.rateToNgn || payment.rateToNgn <= 0) return null;
  return payment.amount * payment.rateToNgn;
}

export interface PaymentTotals {
  ngn: number;
  /** Original amounts behind `ngn`; payments without a rate are left out. */
  byCurrency: CurrencyTotals;
  missingRateCount: number;
}

export function totalPayments(payments: Payment[]): PaymentTotals {
  const totals: PaymentTotals = { ngn: 0, byCurrency: {}, missingRateCount: 0 };
  for (const payment of payments) {
    const ngn = paymentToNgn(payment);
    if (ngn === null) {
      totals.missingRateCount += 1;
      continue;
    }
    totals.ngn += ngn;
    totals.byCurrency[payment.currency] =
      (totals.byCurrency[payment.currency] ?? 0) + payment.amount;
  }
  return totals;
}
