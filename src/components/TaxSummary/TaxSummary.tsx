import type { TaxCalculationResult } from "@/lib/tax";
import { cn } from "@/lib/utils";
import { formatNaira, formatPercent } from "@/lib/utils/format";
import { SummaryCard } from "./SummaryCard";

// ─── Employed Summary ─────────────────────────────────────────────────────────

interface EmployedSummaryProps {
  result: TaxCalculationResult;
}

export function EmployedSummary({ result }: EmployedSummaryProps) {
  const {
    monthlyTax = 0,
    monthlyNetIncome = 0,
    annualTax,
    effectiveRate,
    monthlyGrossIncome = 0,
  } = result;

  if (monthlyGrossIncome === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <SummaryCard
        label="Monthly Tax (PAYE)"
        value={formatNaira(monthlyTax)}
        highlight
      />
      <SummaryCard
        label="Effective Rate"
        value={formatPercent(effectiveRate)}
        subValue="on gross income"
      />
      <SummaryCard
        label="Annual Tax"
        value={formatNaira(annualTax)}
        subValue="per year"
      />
      <SummaryCard
        label="Monthly Net"
        value={formatNaira(monthlyNetIncome)}
        subValue="take-home pay"
      />
    </div>
  );
}

// ─── Self-Employed Summary ────────────────────────────────────────────────────

interface SelfEmployedSummaryProps {
  result: TaxCalculationResult;
  yearComplete: boolean; // a past year: nothing left to project
}

export function SelfEmployedSummary({ result, yearComplete }: SelfEmployedSummaryProps) {
  const {
    ytdTaxOwed = 0,
    projectedAnnualTax = 0,
    effectiveRate,
    ytdNetIncome = 0,
    ytdGrossIncome = 0,
    monthsElapsed = 0,
    missingRateCount = 0,
  } = result;

  const warning = missingRateCount > 0 && <MissingRateWarning count={missingRateCount} />;

  if (ytdGrossIncome === 0) return warning || null;

  const period = yearComplete ? "" : "YTD ";
  const remainingMonths = 12 - monthsElapsed;

  return (
    <div className="space-y-3">
      {warning}
      <div
        className={cn(
          "grid grid-cols-2 gap-3",
          yearComplete ? "sm:grid-cols-3" : "sm:grid-cols-4"
        )}
      >
        <SummaryCard
          className={cn(yearComplete && "col-span-2 sm:col-span-1")}
          label={`${period}Tax Owed`}
          value={formatNaira(ytdTaxOwed)}
          subValue={`${monthsElapsed} month${monthsElapsed !== 1 ? "s" : ""}`}
          highlight
        />
        {!yearComplete && (
          <SummaryCard
            label="Projected Annual Tax"
            value={formatNaira(projectedAnnualTax)}
            subValue="based on YTD average"
          />
        )}
        <SummaryCard
          label="Effective Rate"
          value={formatPercent(effectiveRate)}
          subValue={yearComplete ? "on gross income" : "on YTD gross"}
        />
        <SummaryCard
          label={`${period}Net Income`}
          value={formatNaira(ytdNetIncome)}
          subValue={
            remainingMonths > 0
              ? `${remainingMonths} month${remainingMonths !== 1 ? "s" : ""} remaining`
              : "Year complete"
          }
        />
      </div>
    </div>
  );
}

function MissingRateWarning({ count }: { count: number }) {
  return (
    <p
      role="status"
      className="rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-300"
    >
      {count === 1
        ? "1 payment needs a CBN rate. It isn't counted yet, so your tax is incomplete."
        : `${count} payments need a CBN rate. They aren't counted yet, so your tax is incomplete.`}
    </p>
  );
}
