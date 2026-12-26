import { useCallback, useEffect, useMemo, useState } from "react";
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

  // Read on every render, so a tab left open past midnight on the last day of a
  // month still counts payments dated in the new one
  const today = new Date();
  const currentMonthIndex = today.getMonth(); // 0-based
  const currentYear = Math.max(FIRST_TAX_YEAR, today.getFullYear());

  useEffect(() => {
    saveRecords(records);
  }, [records]);

  const selfEmployedInputs = useMemo<SelfEmployedInputs>(
    () => ({
      employmentType: "self-employed",
      year: currentYear,
      currentMonth: currentMonthIndex,
      ...(records.years[currentYear] ?? emptyYearRecord()),
    }),
    [records.years, currentYear, currentMonthIndex]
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
          [currentYear]: { ...(prev.years[currentYear] ?? emptyYearRecord()), ...updates },
        },
      }));
    },
    [currentYear]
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
          <SelfEmployedForm
            inputs={selfEmployedInputs}
            ytdGrossIncome={selfEmployedResult.ytdGrossIncome ?? 0}
            defaultCurrency={records.lastCurrency}
            onChange={handleSelfEmployedChange}
            onCurrencyUsed={(lastCurrency) => setRecords((prev) => ({ ...prev, lastCurrency }))}
          />
          <SelfEmployedSummary result={selfEmployedResult} />
          <TaxBreakdown result={selfEmployedResult} mode="self-employed" />
        </TabsContent>
      </Tabs>
    </main>
  );
}
