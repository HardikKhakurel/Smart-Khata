"use client";

import { useActionState, useState } from "react";
import { Pencil, Undo2 } from "lucide-react";
import { editTxnAction, reverseTxnAction } from "@/app/actions/ledger";
import type { FormState } from "@/app/actions/auth";
import { PAYMENT_METHODS, nowLocal } from "@/lib/format";
import { Alert, Button, Field, Input, Select, Textarea } from "@/components/ui";
import { Modal, SubmitButton } from "@/components/ui/client";

type T = { id: number; kind: "credit" | "payment"; amount: number; method: string | null; description: string | null; txn_at: string };

export function TxnEditor({ txn }: { txn: T }) {
  const [mode, setMode] = useState<null | "edit" | "reverse">(null);
  return (
    <div className="flex flex-wrap gap-2 border-t border-ink-100 px-6 py-4">
      <Button variant="outline" onClick={() => setMode("edit")}><Pencil className="h-4 w-4" /> Edit entry</Button>
      <Button variant="danger" onClick={() => setMode("reverse")}><Undo2 className="h-4 w-4" /> Cancel entry</Button>
      <Modal open={mode === "edit"} onClose={() => setMode(null)} title="Edit entry" subtitle="The original values are kept in the audit history.">
        {mode === "edit" && <EditForm txn={txn} onDone={() => setMode(null)} />}
      </Modal>
      <Modal open={mode === "reverse"} onClose={() => setMode(null)} title="Cancel this entry?" subtitle="It stays in the ledger, struck through, and stops counting toward the balance.">
        {mode === "reverse" && <ReverseForm id={txn.id} />}
      </Modal>
    </div>
  );
}

function EditForm({ txn, onDone }: { txn: T; onDone: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(editTxnAction.bind(null, txn.id), undefined);
  const f = state?.fieldErrors ?? {};
  if (state?.ok) return <div className="space-y-4"><Alert tone="jama">{state.ok}</Alert><Button className="w-full" onClick={onDone}>Done</Button></div>;
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount" error={f.amount}><Input name="amount" defaultValue={(txn.amount / 100).toString()} inputMode="decimal" className="num font-bold" /></Field>
        {txn.kind === "payment" ? (
          <Field label="Method"><Select name="method" defaultValue={txn.method ?? "cash"}>{PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</Select></Field>
        ) : <input type="hidden" name="method" value="" />}
      </div>
      <Field label="Date and time" error={f.txn_at}><Input type="datetime-local" name="txn_at" defaultValue={txn.txn_at.replace(" ", "T")} max={nowLocal().slice(0, 10) + "T23:59"} /></Field>
      <Field label="Description"><Textarea name="description" defaultValue={txn.description ?? ""} rows={2} /></Field>
      <Field label="Reason for the change" error={f.reason}><Input name="reason" placeholder="e.g. Typed 500 instead of 50" required /></Field>
      <SubmitButton className="w-full" pendingText="Saving…">Save changes</SubmitButton>
    </form>
  );
}

function ReverseForm({ id }: { id: number }) {
  const [state, action] = useActionState<FormState, FormData>(reverseTxnAction.bind(null, id), undefined);
  if (state?.ok) return <Alert tone="jama">{state.ok}</Alert>;
  return (
    <form action={action} className="space-y-4">
      <Field label="Reason" error={state?.fieldErrors?.reason}><Input name="reason" placeholder="e.g. Entered twice by mistake" required autoFocus /></Field>
      <SubmitButton variant="udhar" className="w-full" pendingText="Cancelling…">Cancel entry</SubmitButton>
    </form>
  );
}
