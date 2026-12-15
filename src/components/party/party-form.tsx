"use client";

import { useActionState, useState } from "react";
import { createPartyAction, updatePartyAction } from "@/app/actions/ledger";
import type { FormState } from "@/app/actions/auth";
import type { Party, PartyType } from "@/lib/ledger";
import { Alert, Field, Input, Textarea, clsx } from "@/components/ui";
import { SubmitButton } from "@/components/ui/client";

export function PartyForm({ type, party }: { type: PartyType; party?: Party }) {
  const bound = party ? updatePartyAction.bind(null, party.id) : createPartyAction.bind(null, type);
  const [state, action] = useActionState<FormState, FormData>(bound, undefined);
  const [side, setSide] = useState<"due" | "advance">(party && party.opening_balance < 0 ? "advance" : "due");
  const f = state?.fieldErrors ?? {};
  const isC = type === "customer";
  const opening = party ? Math.abs(party.opening_balance) / 100 : "";
  return (
    <form action={action} className="space-y-5">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="jama">{state.ok}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={f.name}><Input name="name" defaultValue={party?.name} placeholder={isC ? "Ram Bahadur Thapa" : "Shree Ganesh Traders"} required autoFocus /></Field>
        <Field label="Mobile number" error={f.phone} hint="Used for WhatsApp and SMS reminders."><Input name="phone" type="tel" defaultValue={party?.phone ?? ""} placeholder="98XXXXXXXX" /></Field>
        <Field label={<>Email <span className="font-normal text-ink-400">(optional)</span></>} error={f.email}><Input name="email" type="email" defaultValue={party?.email ?? ""} /></Field>
        <Field label={<>Address <span className="font-normal text-ink-400">(optional)</span></>} error={f.address}><Input name="address" defaultValue={party?.address ?? ""} placeholder="Tole, ward, city" /></Field>
      </div>
      <div className="rounded-2xl border border-ink-100 bg-ink-50/60 p-4">
        <p className="text-[13px] font-semibold text-ink-700">Opening balance</p>
        <p className="mb-3 text-xs text-ink-500">Carried over from your paper khata. Leave at 0 for someone new.{party && " Changing it is recorded in the audit history."}</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <Field label="Amount" error={f.opening_balance}><Input name="opening_balance" inputMode="decimal" defaultValue={opening} placeholder="0" className="num bg-white font-bold" /></Field>
          <div>
            <span className="mb-1.5 block text-[13px] font-semibold text-ink-700">Who owes?</span>
            <input type="hidden" name="opening_side" value={side} />
            <div className="inline-flex h-11 rounded-xl border border-ink-200 bg-white p-1">
              {(["due", "advance"] as const).map((s) => (
                <button key={s} type="button" onClick={() => setSide(s)} className={clsx("rounded-lg px-3 text-[13px] font-semibold transition", side === s ? (s === "due" ? "bg-udhar-600 text-white" : "bg-jama-600 text-white") : "text-ink-600")}>
                  {s === "due" ? (isC ? "They owe me" : "I owe them") : isC ? "Advance with me" : "I paid advance"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Field label={<>Notes <span className="font-normal text-ink-400">(optional)</span></>}><Textarea name="notes" defaultValue={party?.notes ?? ""} rows={3} placeholder={isC ? "e.g. Pays on the 1st of every month" : "e.g. Delivers every Sunday"} /></Field>
      <div className="flex gap-2 pt-1"><SubmitButton size="lg" pendingText="Saving…">{party ? "Save changes" : `Add ${type}`}</SubmitButton></div>
    </form>
  );
}
