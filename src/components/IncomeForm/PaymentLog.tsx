import { Button } from "@/components/ui/button";
import type { ForeignCurrency, Payment } from "@/lib/tax";
import { MONTH_LABELS, MONTHS, totalPayments } from "@/lib/tax";
import { formatNaira } from "@/lib/utils/format";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PaymentForm } from "./PaymentForm";
import { PaymentRow } from "./PaymentRow";

interface PaymentLogProps {
  year: number;
  payments: Payment[];
  defaultCurrency: ForeignCurrency;
  onChange: (payments: Payment[]) => void;
  onCurrencyUsed: (currency: ForeignCurrency) => void;
}

export function PaymentLog({
  year,
  payments,
  defaultCurrency,
  onChange,
  onCurrencyUsed,
}: PaymentLogProps) {
  // "new" while adding, a payment id while editing, null when closed
  const [openForm, setOpenForm] = useState<string | null>(null);

  const container = useRef<HTMLDivElement>(null);

  function focusButton(opens: string) {
    container.current
      ?.querySelector<HTMLButtonElement>(`[data-opens-form="${opens}"]`)
      ?.focus();
  }

  // Hands focus back to the button that opened the form, once it is on the page again
  function closeForm() {
    flushSync(() => setOpenForm(null));
    if (openForm) focusButton(openForm);
  }

  function handleDelete(id: string) {
    flushSync(() => onChange(payments.filter((p) => p.id !== id)));
    focusButton("new");
  }

  function handleSave(saved: Payment) {
    const exists = payments.some((p) => p.id === saved.id);
    onChange(
      exists ? payments.map((p) => (p.id === saved.id ? saved : p)) : [...payments, saved]
    );
    onCurrencyUsed(saved.currency);
    closeForm();
  }

  const formProps = {
    year,
    defaultCurrency,
    onSave: handleSave,
    onCancel: closeForm,
  };

  const months = MONTHS.map((month) => ({
    month,
    payments: payments
      .filter((p) => p.month === month)
      .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "")),
  })).filter((group) => group.payments.length > 0);

  return (
    <div ref={container} className="space-y-4">
      {openForm === "new" ? (
        <PaymentForm {...formProps} />
      ) : (
        <Button variant="outline" size="sm" data-opens-form="new" onClick={() => setOpenForm("new")}>
          <Plus /> Add payment
        </Button>
      )}

      {months.length === 0 && openForm === null && (
        <p className="text-sm text-muted-foreground">No payments logged for {year} yet.</p>
      )}

      {months.map(({ month, payments: monthPayments }) => (
        <section key={month} aria-label={MONTH_LABELS[month]}>
          <div className="flex items-baseline justify-between gap-3 border-b border-border px-3 pb-1">
            <h3 className="text-sm font-medium">{MONTH_LABELS[month]}</h3>
            <span className="text-sm tabular-nums text-muted-foreground">
              {formatNaira(totalPayments(monthPayments).ngn)}
            </span>
          </div>
          <ul className="divide-y divide-border/50">
            {monthPayments.map((payment) =>
              openForm === payment.id ? (
                <li key={payment.id} className="py-2">
                  <PaymentForm {...formProps} payment={payment} />
                </li>
              ) : (
                <PaymentRow
                  key={payment.id}
                  payment={payment}
                  canEdit={openForm === null}
                  onEdit={() => setOpenForm(payment.id)}
                  onDelete={() => handleDelete(payment.id)}
                />
              )
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}
