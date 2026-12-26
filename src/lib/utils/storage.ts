import { FIRST_TAX_YEAR, MONTHS } from "../tax/types";
import type { ForeignCurrency, Month, Payment } from "../tax/types";

const STORAGE_KEY = "fisco-ng:ytd-incomes";

export type YtdStorage = Partial<Record<Month, number>>;

export function loadYtdIncomes(): YtdStorage {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed === "object" && parsed !== null) {
      return parsed as YtdStorage;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveYtdIncomes(incomes: YtdStorage): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(incomes));
  } catch {
    // localStorage unavailable (private mode, quota exceeded, etc.) — silently fail
  }
}

// ─── YTD Expenses ─────────────────────────────────────────────────────────────

const EXPENSES_KEY = "fisco-ng:ytd-expenses";

export type YtdExpensesStorage = Partial<Record<Month, number>>;

export function loadYtdExpenses(): YtdExpensesStorage {
  try {
    const raw = localStorage.getItem(EXPENSES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed === "object" && parsed !== null) {
      return parsed as YtdExpensesStorage;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveYtdExpenses(expenses: YtdExpensesStorage): void {
  try {
    localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
  } catch {
    // localStorage unavailable — silently fail
  }
}

// ─── Currency Prefs ───────────────────────────────────────────────────────────

const CURRENCY_KEY = "fisco-ng:currency-prefs";

export interface CurrencyPrefs {
  incomeCurrency: ForeignCurrency;
  exchangeRateToNgn: number;
}

export function loadCurrencyPrefs(): CurrencyPrefs | null {
  try {
    const raw = localStorage.getItem(CURRENCY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "incomeCurrency" in parsed &&
      "exchangeRateToNgn" in parsed
    ) {
      return parsed as CurrencyPrefs;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCurrencyPrefs(prefs: CurrencyPrefs): void {
  try {
    localStorage.setItem(CURRENCY_KEY, JSON.stringify(prefs));
  } catch {
    // silently fail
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
  const incomes = loadYtdIncomes();
  const currency = loadCurrencyPrefs()?.incomeCurrency ?? "NGN";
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
        monthlyExpenses: { ...empty.monthlyExpenses, ...loadYtdExpenses() },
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
