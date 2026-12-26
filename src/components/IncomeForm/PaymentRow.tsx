import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Payment } from "@/lib/tax";
import { paymentToNgn } from "@/lib/tax";
import { formatInputValue, formatMoney, formatNaira, formatShortDate } from "@/lib/utils/format";
import { Pencil, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

interface PaymentRowProps {
  payment: Payment;
  canEdit: boolean; // false while another payment's form is open
  onEdit: () => void;
  onDelete: () => void;
}

export function PaymentRow({ payment, canEdit, onEdit, onDelete }: PaymentRowProps) {
  const [confirming, setConfirming] = useState(false);

  const deleteButton = useRef<HTMLButtonElement>(null);

  function handleKeep() {
    flushSync(() => setConfirming(false));
    deleteButton.current?.focus();
  }

  const amount = formatMoney(payment.amount, payment.currency);
  const ngn = paymentToNgn(payment);
  const name = `${amount}${payment.date ? ` on ${formatShortDate(payment.date)}` : ""}`;

  if (confirming) {
    return (
      <li className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
        <span>Delete {name}?</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" autoFocus onClick={handleKeep}>
            Keep
          </Button>
          <Button variant="destructive" size="sm" onClick={onDelete}>
            Delete
          </Button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 px-3 py-2 text-sm">
      <span className="w-14 shrink-0 text-xs text-muted-foreground">
        {payment.date ? formatShortDate(payment.date) : "No date"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="break-words font-medium tabular-nums">{amount}</p>
        {payment.currency !== "NGN" && ngn !== null && (
          <p className="break-words text-xs tabular-nums text-muted-foreground">
            at ₦{formatInputValue(payment.rateToNgn ?? 0)} = {formatNaira(ngn)}
          </p>
        )}
        {ngn === null && (
          <Badge
            variant="outline"
            className="mt-1 border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300"
          >
            Rate needed
          </Badge>
        )}
      </div>
      <div className="flex shrink-0">
        <Button
          variant="ghost"
          size="icon-sm"
          data-opens-form={payment.id}
          disabled={!canEdit}
          onClick={onEdit}
          aria-label={`Edit ${name}`}
        >
          <Pencil />
        </Button>
        <Button
          ref={deleteButton}
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirming(true)}
          aria-label={`Delete ${name}`}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}
