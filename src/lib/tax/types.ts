// ─── Employment Type ────────────────────────────────────────────────────────

export type EmploymentType = "employed" | "self-employed";

// ─── Foreign Currency ─────────────────────────────────────────────────────────

export type ForeignCurrency = "NGN" | "USD" | "GBP" | "EUR";

export const CURRENCY_SYMBOLS: Record<ForeignCurrency, string> = {
  NGN: "₦", USD: "$", GBP: "£", EUR: "€",
};

// ─── Month identifiers ───────────────────────────────────────────────────────

export type Month =
  | "jan"
  | "feb"
  | "mar"
  | "apr"
  | "may"
  | "jun"
  | "jul"
  | "aug"
  | "sep"
  | "oct"
  | "nov"
  | "dec";

export const MONTHS: Month[] = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
];

export const MONTH_LABELS: Record<Month, string> = {
  jan: "January", feb: "February", mar: "March", apr: "April",
  may: "May", jun: "June", jul: "July", aug: "August",
  sep: "September", oct: "October", nov: "November", dec: "December",
};

// ─── Tax Year ────────────────────────────────────────────────────────────────

export const FIRST_TAX_YEAR = 2026; // NTA 2025 bands apply from 1 January 2026

// ─── Payment ─────────────────────────────────────────────────────────────────

export interface Payment {
  id: string;
  month: Month;             // follows `date` whenever there is one
  date: string | null;      // YYYY-MM-DD; null only for entries from before dates were kept
  amount: number;           // in `currency`
  currency: ForeignCurrency;
  rateToNgn: number | null; // CBN rate on `date`; null for NGN or when not entered yet
}

/** Sums of original amounts, per currency. */
export type CurrencyTotals = Partial<Record<ForeignCurrency, number>>;

// ─── Tax Bracket ─────────────────────────────────────────────────────────────

export interface TaxBracket {
  label: string;
  from: number;   // inclusive lower bound (annual)
  to: number;     // exclusive upper bound (annual); Infinity for last band
  rate: number;   // 0–1
}

// ─── Relief Item ─────────────────────────────────────────────────────────────

export interface ReliefItem {
  label: string;
  annualAmount: number;
  monthlyAmount: number;
  source?: string; // e.g. "Section 30(vi)"
}

// ─── Deduction Item ──────────────────────────────────────────────────────────

export interface DeductionItem {
  label: string;
  annualAmount: number;
  monthlyAmount: number;
  rate?: number;
}

// ─── Band Result ─────────────────────────────────────────────────────────────

export interface BandResult {
  label: string;
  rate: number;
  taxableInBand: number;  // income portion falling in this band (annual)
  taxInBand: number;      // tax owed for this band (annual)
}

// ─── Tax Inputs ──────────────────────────────────────────────────────────────

export interface EmployedInputs {
  employmentType: "employed";
  monthlyGrossIncome: number;
  annualRent: number;         // full annual rent paid
  includePension: boolean;
  includeNhf: boolean;
  includeNhis: boolean;
}

export interface SelfEmployedInputs {
  employmentType: "self-employed";
  year: number;
  payments: Payment[];
  monthlyExpenses: Record<Month, number>;
  annualRent: number;              // full annual rent paid
  currentMonth: number;            // 0-indexed (0 = Jan, 11 = Dec) — last filled month
}

export type TaxInputs = EmployedInputs | SelfEmployedInputs;

// ─── Monthly Tax Row ─────────────────────────────────────────────────────────

export interface MonthlyTaxRow {
  month: Month;
  grossIncomeNgn: number;  // each payment converted at its own rate
  incomeByCurrency: CurrencyTotals; // original amounts behind grossIncomeNgn
  missingRateCount: number; // payments left out for want of a rate
  expenses: number;        // work expenses in NGN
  taxOwed: number;         // incremental tax this month (NGN)
  netIncome: number;       // grossIncomeNgn − taxOwed
}

// ─── Tax Calculation Result ───────────────────────────────────────────────────

export interface TaxCalculationResult {
  // Annualised figures
  annualGrossIncome: number;
  annualDeductions: DeductionItem[];
  totalAnnualDeductions: number;
  annualReliefs: ReliefItem[];
  totalAnnualReliefs: number;
  annualTaxableIncome: number;
  annualTax: number;

  // Band-by-band breakdown
  bandBreakdown: BandResult[];

  // Monthly equivalents (employed mode)
  monthlyGrossIncome?: number;
  monthlyTax?: number;
  monthlyNetIncome?: number;

  // YTD figures (self-employed mode)
  ytdReliefs?: ReliefItem[];
  totalYtdReliefs?: number;
  ytdGrossIncome?: number;
  ytdIncomeByCurrency?: CurrencyTotals;
  ytdTaxableIncome?: number;
  ytdTaxOwed?: number;
  ytdNetIncome?: number;
  projectedAnnualTax?: number;
  projectedAnnualIncome?: number;
  monthsElapsed?: number;
  missingRateCount?: number;

  // Monthly breakdown (self-employed mode)
  monthlyTaxBreakdown?: MonthlyTaxRow[];

  // Effective rate
  effectiveRate: number;
}
