import { FIRST_TAX_YEAR, MONTHS } from "../tax/types";
import type { ForeignCurrency, Month, Payment } from "../tax/types";

// ─── Old month-by-month data ─────────────────────────────────────────────────

/** Reads a key the app no longer writes. Used once, to build the first yearly record. */
function readLegacy<T extends object>(key: string): Partial<T> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return typeof parsed === "object" && parsed !== null ? (parsed as Partial<T>) : {};
  } catch {
    return {};
  }
}

// ─── Yearly records ──────────────────────────────────────────────────────────

const RECORDS_KEY = "fisco-ng:records";

export interface YearRecord {
  payments: Payment[];
  monthlyExpenses: Record<Month, number>;
  annualRent: number;
}

export interface FreelancerRecords {
  years: Record<number, YearRecord>;
  lastCurrency: ForeignCurrency; // pre-selected for the next payment
}

export function emptyYearRecord(): YearRecord {
  return {
    payments: [],
    monthlyExpenses: Object.fromEntries(MONTHS.map((m) => [m, 0])) as Record<Month, number>,
    annualRent: 0,
  };
}

/**
 * Builds the first year's record from the old month-by-month data, which had no
 * year, no dates and one rate for everything. That rate is dropped on purpose:
 * foreign payments stay out of the tax until their real rate is entered.
 */
function migrateLegacyRecords(): FreelancerRecords {
  const incomes = readLegacy<Record<Month, number>>("fisco-ng:ytd-incomes");
  const expenses = readLegacy<Record<Month, number>>("fisco-ng:ytd-expenses");
  const { incomeCurrency: currency = "NGN" } = readLegacy<{ incomeCurrency: ForeignCurrency }>(
    "fisco-ng:currency-prefs"
  );
  const empty = emptyYearRecord();
  return {
    years: {
      [FIRST_TAX_YEAR]: {
        ...empty,
        payments: MONTHS.filter((m) => (incomes[m] ?? 0) > 0).map((m) => ({
          id: `legacy-${m}`,
          month: m,
          date: null,
          amount: incomes[m]!,
          currency,
          rateToNgn: null,
        })),
        monthlyExpenses: { ...empty.monthlyExpenses, ...expenses },
      },
    },
    lastCurrency: currency,
  };
}

export function loadRecords(): FreelancerRecords {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FreelancerRecords | null;
      if (parsed && typeof parsed.years === "object" && parsed.years !== null) {
        return parsed;
      }
    }
  } catch {
    // Unreadable — fall back to whatever the old keys hold
  }
  return migrateLegacyRecords();
}

export function saveRecords(records: FreelancerRecords): void {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch {
    // localStorage unavailable — silently fail
  }
}
