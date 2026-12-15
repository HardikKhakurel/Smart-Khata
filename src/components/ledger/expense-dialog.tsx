"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { createExpenseAction, type TxnState } from "@/app/actions/ledger";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, todayLocal } from "@/lib/format";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { Modal, SubmitButton } from "@/components/ui/client";

export function ExpenseDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Add expense" subtitle="Shop running costs like rent, salary or transport.">
      {open && <ExpenseForm onDone={onClose} />}
    </Modal>
  );
}

function ExpenseForm({ onDone }: { onDone: () => void }) {
  const [state, action] = useActionState<TxnState, FormData>(createExpenseAction, undefined);
  const router = useRouter();
  const f = state?.fieldErrors ?? {};
  useEffect(() => {
    if (state?.savedId) {
      router.refresh();
      const t = setTimeout(onDone, 800);
      return () => clearTimeout(t);
    }
  }, [state?.savedId, onDone, router]);
  if (state?.savedId)
    return <div className="flex flex-col items-center py-8 animate-pop"><CheckCircle2 className="h-14 w-14 text-ink-700" /><p className="mt-3 text-lg font-extrabold">Expense saved</p></div>;
  return (
    <form action={action} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Category" error={f.category}><Select name="category">{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Amount" error={f.amount}><Input name="amount" inputMode="decimal" placeholder="0" required autoFocus className="num font-bold" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Paid by" error={f.method}><Select name="method">{PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</Select></Field>
        <Field label="Date" error={f.spent_at}><Input type="date" name="spent_at" defaultValue={todayLocal()} max={todayLocal()} /></Field>
      </div>
      <Field label={<>Note <span className="font-normal text-ink-400">(optional)</span></>}><Textarea name="description" rows={2} placeholder="e.g. December shop rent" /></Field>
      <SubmitButton size="lg" className="w-full" pendingText="Saving…">Save expense</SubmitButton>
    </form>
  );
}
