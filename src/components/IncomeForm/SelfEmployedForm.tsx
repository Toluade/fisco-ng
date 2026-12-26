import { CollapsibleCard } from "@/components/ui/collapsible-card";
import type { ForeignCurrency, Month, SelfEmployedInputs } from "@/lib/tax";
import { MONTH_LABELS, MONTHS } from "@/lib/tax";
import { formatNaira } from "@/lib/utils/format";
import { CurrencyInput } from "./CurrencyInput";
import { MonthIncomeRow } from "./MonthIncomeRow";
import { PaymentLog } from "./PaymentLog";

interface SelfEmployedFormProps {
  inputs: SelfEmployedInputs;
  yearComplete: boolean; // a past year, with all 12 months open
  ytdGrossIncome: number;
  defaultCurrency: ForeignCurrency;
  onChange: (
    updates: Partial<Pick<SelfEmployedInputs, "payments" | "monthlyExpenses" | "annualRent">>
  ) => void;
  onCurrencyUsed: (currency: ForeignCurrency) => void;
}

export function SelfEmployedForm({
  inputs,
  yearComplete,
  ytdGrossIncome,
  defaultCurrency,
  onChange,
  onCurrencyUsed,
}: SelfEmployedFormProps) {
  function handleExpenseChange(month: Month, value: number) {
    onChange({
      monthlyExpenses: {
        ...inputs.monthlyExpenses,
        [month]: value,
      },
    });
  }

  // Summaries
  const period = yearComplete ? "" : " YTD";
  const incomeSummary =
    inputs.payments.length > 0 ? `${formatNaira(ytdGrossIncome)}${period}` : "None logged";

  const ytdExpenses = MONTHS.slice(0, inputs.currentMonth + 1)
    .reduce((s, m) => s + (inputs.monthlyExpenses[m] ?? 0), 0);
  const expensesSummary = ytdExpenses > 0
    ? `${formatNaira(ytdExpenses)}${period}`
    : "None";

  const deductionsSummary = inputs.annualRent > 0
    ? `Rent: ${formatNaira(inputs.annualRent)}`
    : "No reliefs entered";

  return (
    <div className="space-y-4">
      {/* Income Log */}
      <CollapsibleCard
        title={`Income Log — ${inputs.year}`}
        subtitle={
          <p className="text-xs text-muted-foreground">
            Add each payment with the CBN rate on the day you were paid. Naira payments need no rate.
          </p>
        }
        summary={incomeSummary}
        defaultOpen={true}
      >
        <PaymentLog
          year={inputs.year}
          payments={inputs.payments}
          defaultCurrency={defaultCurrency}
          onChange={(payments) => onChange({ payments })}
          onCurrencyUsed={onCurrencyUsed}
        />
      </CollapsibleCard>

      {/* Expenses Log */}
      <CollapsibleCard
        title={`Expenses Log — ${inputs.year}`}
        subtitle={
          <p className="text-xs text-muted-foreground">
            Log deductible business expenses per month (internet, electricity, home-office, etc.). NTA 2025 §20. Always in NGN.
          </p>
        }
        summary={expensesSummary}
        defaultOpen={false}
      >
        <div className="space-y-1">
          {MONTHS.slice(0, inputs.currentMonth + 1).map((month, idx) => (
            <MonthIncomeRow
              key={month}
              month={MONTH_LABELS[month].slice(0, 3)}
              monthIndex={idx}
              value={inputs.monthlyExpenses[month] ?? 0}
              onChange={(v) => handleExpenseChange(month, v)}
              isCurrent={!yearComplete && idx === inputs.currentMonth}
            />
          ))}
        </div>
      </CollapsibleCard>

      {/* Deductions */}
      <CollapsibleCard
        title="Deductions & Reliefs"
        summary={deductionsSummary}
        defaultOpen={false}
      >
        <div className="space-y-5">
          <CurrencyInput
            id="self-annual-rent"
            label="Annual Rent Paid (optional)"
            value={inputs.annualRent}
            onChange={(v) => onChange({ annualRent: v })}
            placeholder="e.g. 1,200,000"
            hint="Enter the full rent you paid for the year. Relief = 20% of rent, capped at ₦500,000/yr."
          />
        </div>
      </CollapsibleCard>
    </div>
  );
}
