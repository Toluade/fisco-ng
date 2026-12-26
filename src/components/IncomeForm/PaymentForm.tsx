import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { ForeignCurrency, Payment } from "@/lib/tax";
import { CURRENCY_SYMBOLS, monthOfDate, newPaymentId, paymentToNgn, toIsoDate } from "@/lib/tax";
import { formatInputValue, formatNaira, isNumericInput, parseNairaInput } from "@/lib/utils/format";
import { useId, useState } from "react";

const CURRENCIES = Object.keys(CURRENCY_SYMBOLS) as ForeignCurrency[];
const CBN_RATES_URL = "https://www.cbn.gov.ng/rates/ExchRateByCurrency.html";

interface PaymentFormProps {
  year: number;
  payment?: Payment; // omitted when adding
  defaultCurrency: ForeignCurrency;
  onSave: (payment: Payment) => void;
  onCancel: () => void;
}

export function PaymentForm({ year, payment, defaultCurrency, onSave, onCancel }: PaymentFormProps) {
  const id = useId();
  const [date, setDate] = useState(payment?.date ?? "");
  const [amountRaw, setAmountRaw] = useState(formatInputValue(payment?.amount ?? 0));
  const [currency, setCurrency] = useState(payment?.currency ?? defaultCurrency);
  const [rateRaw, setRateRaw] = useState(formatInputValue(payment?.rateToNgn ?? 0));
  const [submitted, setSubmitted] = useState(false);

  const today = toIsoDate(new Date());
  const minDate = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  const maxDate = today < yearEnd ? today : yearEnd;

  const amount = parseNairaInput(amountRaw);
  const isForeign = currency !== "NGN";
  const rateToNgn = isForeign ? parseNairaInput(rateRaw) || null : null;
  const ngn = paymentToNgn({ amount, currency, rateToNgn });

  const dateError =
    date === ""
      ? "Enter the date you were paid."
      : date < minDate || date > maxDate
        ? `Enter a date in ${year} that isn't in the future.`
        : null;
  const amountError = amount > 0 ? null : "Enter the amount you were paid.";

  function handleCurrencyChange(next: ForeignCurrency) {
    setCurrency(next);
    setRateRaw(""); // the old rate belongs to the old currency
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (dateError || amountError) {
      document.getElementById(dateError ? `${id}-date` : `${id}-amount`)?.focus();
      return;
    }
    onSave({
      id: payment?.id ?? newPaymentId(),
      month: monthOfDate(date),
      date,
      amount,
      currency,
      rateToNgn,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label={payment ? "Edit payment" : "Add payment"}
      className="space-y-4 rounded-md border border-border bg-accent/30 p-3"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${id}-date`} label="Date paid" error={submitted ? dateError : null}>
          <Input
            id={`${id}-date`}
            type="date"
            autoFocus
            min={minDate}
            max={maxDate}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={submitted && !!dateError}
            aria-describedby={`${id}-date-note`}
          />
        </Field>

        <Field id={`${id}-amount`} label="Amount" error={submitted ? amountError : null}>
          <div className="flex gap-2">
            <Select
              aria-label="Currency"
              className="w-24 shrink-0"
              value={currency}
              onChange={(e) => handleCurrencyChange(e.target.value as ForeignCurrency)}
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </Select>
            <NumberInput
              id={`${id}-amount`}
              symbol={CURRENCY_SYMBOLS[currency]}
              value={amountRaw}
              onChange={setAmountRaw}
              invalid={submitted && !!amountError}
            />
          </div>
        </Field>

        {isForeign && (
          <Field
            id={`${id}-rate`}
            label={`CBN rate on that date (1 ${currency})`}
            hint={
              <>
                Find it on{" "}
                <a
                  href={CBN_RATES_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  CBN's exchange rates page
                </a>
                . You can add it later, but the payment isn't counted until you do.
              </>
            }
          >
            <NumberInput
              id={`${id}-rate`}
              symbol="₦"
              value={rateRaw}
              onChange={setRateRaw}
            />
          </Field>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {isForeign && ngn !== null && amount > 0 && (
            <>
              Naira value:{" "}
              <span className="font-medium tabular-nums text-foreground">{formatNaira(ngn)}</span>
            </>
          )}
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" size="sm">
            {payment ? "Save changes" : "Add payment"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      <div id={`${id}-note`} className="space-y-1 text-xs">
        {hint && <p className="text-muted-foreground">{hint}</p>}
        {error && <p className="text-destructive">{error}</p>}
      </div>
    </div>
  );
}

function NumberInput({
  id,
  symbol,
  value,
  onChange,
  invalid = false,
}: {
  id: string;
  symbol: string;
  value: string;
  onChange: (raw: string) => void;
  invalid?: boolean;
}) {
  return (
    <div className="relative min-w-0 flex-1">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        {symbol}
      </span>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        className="pl-7"
        value={value}
        onChange={(e) => {
          if (isNumericInput(e.target.value)) onChange(e.target.value);
        }}
        aria-invalid={invalid}
        aria-describedby={`${id}-note`}
      />
    </div>
  );
}
