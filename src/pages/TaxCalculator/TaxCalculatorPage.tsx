import { useCallback, useEffect, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmployedForm } from "@/components/IncomeForm/EmployedForm";
import { SelfEmployedForm } from "@/components/IncomeForm/SelfEmployedForm";
import { EmployedSummary, SelfEmployedSummary } from "@/components/TaxSummary/TaxSummary";
import { TaxBreakdown } from "@/components/TaxBreakdown/TaxBreakdown";
import { calculateTax } from "@/lib/tax/calculator";
import type { EmployedInputs, SelfEmployedInputs } from "@/lib/tax";
import { FIRST_TAX_YEAR } from "@/lib/tax";
import type { YearRecord } from "@/lib/utils/storage";
import { emptyYearRecord, loadRecords, saveRecords } from "@/lib/utils/storage";

// ─── Defaults ────────────────────────────────────────────────────────────────

function buildEmployedInputs(overrides?: Partial<EmployedInputs>): EmployedInputs {
  return {
    employmentType: "employed",
    monthlyGrossIncome: 0,
    annualRent: 0,
    includePension: true,
    includeNhf: true,
    includeNhis: true,
    ...overrides,
  };
}

// ─── Page Component ───────────────────────────────────────────────────────────

type TabValue = "employed" | "self-employed";

export function TaxCalculatorPage() {
  const [tab, setTab] = useState<TabValue>("employed");

  const [employedInputs, setEmployedInputs] = useState<EmployedInputs>(
    buildEmployedInputs
  );
  const [records, setRecords] = useState(loadRecords);
  const [pickedYear, setPickedYear] = useState<number | null>(null); // null follows the calendar

  // Read on every render, so a tab left open past midnight on the last day of a
  // month still counts payments dated in the new one
  const today = new Date();
  const currentYear = Math.max(FIRST_TAX_YEAR, today.getFullYear());
  const year = pickedYear ?? currentYear;
  const yearComplete = year < currentYear;
  const lastMonthIndex = yearComplete ? 11 : today.getMonth(); // 0-based
  const taxYears = Array.from(
    { length: currentYear - FIRST_TAX_YEAR + 1 },
    (_, i) => currentYear - i
  );

  useEffect(() => {
    saveRecords(records);
  }, [records]);

  const selfEmployedInputs = useMemo<SelfEmployedInputs>(
    () => ({
      employmentType: "self-employed",
      year,
      currentMonth: lastMonthIndex,
      ...(records.years[year] ?? emptyYearRecord()),
    }),
    [records.years, year, lastMonthIndex]
  );

  const handleEmployedChange = useCallback((updates: Partial<EmployedInputs>) => {
    setEmployedInputs((prev) => ({ ...prev, ...updates }));
  }, []);

  const handleSelfEmployedChange = useCallback(
    (updates: Partial<YearRecord>) => {
      setRecords((prev) => ({
        ...prev,
        years: {
          ...prev.years,
          [year]: { ...(prev.years[year] ?? emptyYearRecord()), ...updates },
        },
      }));
    },
    [year]
  );

  // Derived results — synchronous, no useEffect
  const employedResult = useMemo(
    () => calculateTax(employedInputs),
    [employedInputs]
  );

  const selfEmployedResult = useMemo(
    () => calculateTax(selfEmployedInputs),
    [selfEmployedInputs]
  );

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <Tabs value={tab} onValueChange={(v) => setTab(v as TabValue)}>
        <TabsList className="mb-6 w-full sm:w-auto">
          <TabsTrigger value="employed" className="flex-1 sm:flex-none">
            Employed
          </TabsTrigger>
          <TabsTrigger value="self-employed" className="flex-1 sm:flex-none">
            Self-Employed / Freelancer
          </TabsTrigger>
        </TabsList>

        {/* ── Employed Tab ── */}
        <TabsContent value="employed" className="space-y-6">
          <EmployedForm inputs={employedInputs} onChange={handleEmployedChange} />
          <EmployedSummary result={employedResult} />
          <TaxBreakdown result={employedResult} mode="employed" />
        </TabsContent>

        {/* ── Self-Employed Tab ── */}
        <TabsContent value="self-employed" className="space-y-6">
          {taxYears.length > 1 && (
            <div className="flex items-center gap-3">
              <Label htmlFor="tax-year">Tax year</Label>
              <Select
                id="tax-year"
                className="w-28"
                value={year}
                onChange={(e) => setPickedYear(Number(e.target.value))}
              >
                {taxYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <SelfEmployedForm
            key={year} // drops a half-filled form when the year changes
            yearComplete={yearComplete}
            inputs={selfEmployedInputs}
            ytdGrossIncome={selfEmployedResult.ytdGrossIncome ?? 0}
            defaultCurrency={records.lastCurrency}
            onChange={handleSelfEmployedChange}
            onCurrencyUsed={(lastCurrency) => setRecords((prev) => ({ ...prev, lastCurrency }))}
          />
          <SelfEmployedSummary result={selfEmployedResult} yearComplete={yearComplete} />
          <TaxBreakdown
            result={selfEmployedResult}
            mode="self-employed"
            yearComplete={yearComplete}
          />
        </TabsContent>
      </Tabs>
    </main>
  );
}
