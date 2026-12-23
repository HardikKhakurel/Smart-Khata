"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createExpenseAction, type TxnState } from "@/app/actions/ledger";
import { useShop } from "@/components/shell/shop";
import { CURRENCIES, EXPENSE_CATEGORIES, PAYMENT_METHODS, money, toPaisa, todayLocal } from "@/lib/format";
import { Alert, Field, Input, Optional, Select, clsx } from "@/components/ui";
import { Modal, SubmitButton } from "@/components/ui/client";
import { NoteTapper, hasKeyboard } from "./notes";

export function ExpenseDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title="Add expense">{open && <ExpenseForm onDone={onClose} />}</Modal>;
}

function ExpenseForm({ onDone }: { onDone: () => void }) {
  const { currency, notify } = useShop();
  const router = useRouter();
  const [state, action] = useActionState<TxnState, FormData>(createExpenseAction, undefined);
  const [amount, setAmount] = useState("");
  const [cat, setCat] = useState(EXPENSE_CATEGORIES[0]);
  const [method, setMethod] = useState("cash");
  const [date, setDate] = useState(todayLocal());
  const [note, setNote] = useState("");
  const done = useRef(false);
  const f = state?.fieldErrors ?? {};
  const paisa = toPaisa(amount) ?? 0;
  useEffect(() => {
    if (!state?.savedId || done.current) return;
    done.current = true;
    router.refresh();
    notify(`Saved. ${money(paisa, currency)} for ${cat.toLowerCase()}.`);
    onDone();
  }, [state, router, notify, onDone, paisa, currency, cat]);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <div>
        <div className="flex items-baseline gap-2 border-b-2 border-ink-900 pb-1">
          <span className="text-2xl text-ink-500">{(CURRENCIES[currency] ?? CURRENCIES.NPR).symbol}</span>
          <input name="amount" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0" aria-label="Amount" autoFocus={hasKeyboard()} required autoComplete="off" className="num h-14 w-full min-w-0 bg-transparent text-[44px] leading-none font-semibold outline-none placeholder:text-ink-300" />
          {amount && <button type="button" onClick={() => setAmount("")} className="self-center text-[15px] font-medium text-ink-600 hover:text-ink-900">Clear</button>}
        </div>
        {f.amount && <p className="mt-1 text-sm font-medium text-udhar-600">{f.amount}</p>}
        <div className="mt-3"><NoteTapper currency={currency} onAdd={(v) => setAmount(String((paisa + v * 100) / 100))} /></div>
      </div>
      <input type="hidden" name="category" value={cat} />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category">
        {EXPENSE_CATEGORIES.map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={clsx("h-9 rounded-md border px-3 text-[15px] font-medium transition-colors", cat === c ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 text-ink-700 hover:border-ink-400")}>{c}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Paid by" error={f.method}><Select name="method" value={method} onChange={(e) => setMethod(e.target.value)}>{PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</Select></Field>
        <Field label="Date" error={f.spent_at}><Input type="date" name="spent_at" value={date} onChange={(e) => setDate(e.target.value)} max={todayLocal()} /></Field>
      </div>
      <Field label={<>Note <Optional /></>}><Input name="description" value={note} onChange={(e) => setNote(e.target.value)} placeholder="December shop rent" autoComplete="off" /></Field>
      <SubmitButton size="lg" className="w-full" pendingText="Saving…">Save expense</SubmitButton>
    </form>
  );
}
