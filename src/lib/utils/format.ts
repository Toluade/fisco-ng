import { CURRENCY_SYMBOLS } from "@/lib/tax/types";
import type { ForeignCurrency } from "@/lib/tax/types";

// ─── Currency formatting ──────────────────────────────────────────────────────

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const nairaFormatterDecimal = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatNaira(value: number, decimals = false): string {
  if (decimals) return nairaFormatterDecimal.format(value);
  return nairaFormatter.format(value);
}

/** An amount in its own currency; kobo/cents show only when there are any. */
export function formatMoney(amount: number, currency: ForeignCurrency): string {
  const formatted = new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${CURRENCY_SYMBOLS[currency]}${formatted}`;
}

/** "2026-03-10" → "10 Mar" */
export function formatShortDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(isoDate));
}

export function formatPercent(rate: number, decimals = 1): string {
  return `${(rate * 100).toFixed(decimals)}%`;
}

// ─── Input parsing ────────────────────────────────────────────────────────────

/** Whether text is a number, or on its way to being one (digits, commas, one dot). */
export function isNumericInput(raw: string): boolean {
  return /^[\d,]*\.?\d*$/.test(raw);
}

/**
 * Parses a user-typed naira value, stripping commas, ₦ signs, and spaces.
 * Returns 0 for any non-numeric / empty input.
 */
export function parseNairaInput(raw: string): number {
  const cleaned = raw.replace(/[₦,\s]/g, "").trim();
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : Math.max(0, parsed);
}

/**
 * Formats a number for display in a currency input field (no symbol, with commas).
 */
export function formatInputValue(value: number): string {
  if (value === 0) return "";
  return new Intl.NumberFormat("en-NG", { maximumFractionDigits: 6 }).format(value);
}
