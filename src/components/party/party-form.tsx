"use client";

import { useActionState, useState } from "react";
import { createPartyAction, updatePartyAction } from "@/app/actions/ledger";
import type { FormState } from "@/app/actions/auth";
import type { Party, PartyType } from "@/lib/ledger";
import { Alert, Field, Input, Optional, Textarea } from "@/components/ui";
import { Segmented, SubmitButton } from "@/components/ui/client";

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
        <Field label={<>Email <Optional /></>} error={f.email}><Input name="email" type="email" defaultValue={party?.email ?? ""} /></Field>
        <Field label={<>Address <Optional /></>} error={f.address}><Input name="address" defaultValue={party?.address ?? ""} placeholder="Tole, ward, city" /></Field>
      </div>
      <fieldset className="border-y border-ink-200 py-5">
        <legend className="sr-only">Opening balance</legend>
        <p className="font-medium text-ink-900">Opening balance</p>
        <p className="mb-3 text-[15px] text-ink-600">Carried over from your paper khata. Leave empty for someone new.{party && " Changes are kept in the history."}</p>
        <div className="grid items-start gap-3 sm:grid-cols-[1fr_18rem]">
          <Field label={<span className="sr-only">Amount</span>} error={f.opening_balance}><Input name="opening_balance" inputMode="decimal" defaultValue={opening} placeholder="0" className="num font-semibold" /></Field>
          <div className="sm:pt-1">
            <input type="hidden" name="opening_side" value={side} />
            <Segmented label="Who owes" className="h-11!" value={side} onChange={setSide} tone={(s) => (s === "due" ? "bg-udhar-600" : "bg-jama-600")} options={[{ value: "due", label: isC ? "They owe me" : "I owe them" }, { value: "advance", label: isC ? "Advance with me" : "I paid advance" }]} />
          </div>
        </div>
      </fieldset>
      <Field label={<>Notes <Optional /></>}><Textarea name="notes" defaultValue={party?.notes ?? ""} rows={3} placeholder={isC ? "Pays on the 1st of every month" : "Delivers every Sunday"} /></Field>
      <div className="flex gap-2 pt-1"><SubmitButton size="lg" pendingText="Saving…">{party ? "Save changes" : `Add ${type}`}</SubmitButton></div>
    </form>
  );
}
