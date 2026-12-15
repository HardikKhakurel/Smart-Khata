"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Paperclip, Search } from "lucide-react";
import { createTxnAction, type TxnState } from "@/app/actions/ledger";
import { PAYMENT_METHODS, nowLocal } from "@/lib/format";
import { Alert, Avatar, Field, Input, Textarea, clsx } from "@/components/ui";
import { Modal, SubmitButton } from "@/components/ui/client";

export type PartyOption = { id: number; name: string; type: "customer" | "supplier"; phone: string | null };

export type TxnIntent = { kind: "credit" | "payment"; partyType: "customer" | "supplier"; party?: PartyOption };

export function kindLabel(kind: "credit" | "payment", partyType: "customer" | "supplier") {
  if (partyType === "customer") return kind === "credit" ? "Udhar given" : "Jama received";
  return kind === "credit" ? "Purchase on credit" : "Payment made";
}

function PartyPicker({ parties, value, onChange, partyType }: { parties: PartyOption[]; value: PartyOption | null; onChange: (p: PartyOption | null) => void; partyType: "customer" | "supplier" }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return parties.filter((p) => p.type === partyType && (!s || p.name.toLowerCase().includes(s) || (p.phone ?? "").includes(s))).slice(0, 6);
  }, [q, parties, partyType]);
  if (value)
    return (
      <div className="flex items-center gap-3 rounded-xl border border-ink-200 bg-ink-50 px-3 py-2">
        <Avatar name={value.name} size={32} />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{value.name}</p>{value.phone && <p className="text-xs text-ink-500">{value.phone}</p>}</div>
        <button type="button" onClick={() => onChange(null)} className="text-xs font-semibold text-ink-600 hover:text-ink-900">Change</button>
      </div>
    );
  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${partyType}s by name or number`} className="pl-10" autoFocus />
      </div>
      <div className="mt-2 max-h-56 space-y-0.5 overflow-auto">
        {list.map((p) => (
          <button key={p.id} type="button" onClick={() => onChange(p)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-ink-50">
            <Avatar name={p.name} size={30} />
            <span className="flex-1 truncate text-sm font-semibold">{p.name}</span>
            <span className="text-xs text-ink-400">{p.phone}</span>
          </button>
        ))}
        {!list.length && <p className="px-2 py-3 text-sm text-ink-500">No {partyType}s found. Add one first from the {partyType}s page.</p>}
      </div>
    </div>
  );
}

export function TxnDialog({ intent, parties, onClose, currency }: { intent: TxnIntent | null; parties: PartyOption[]; onClose: () => void; currency: string }) {
  return (
    <Modal
      open={!!intent}
      onClose={onClose}
      tone={intent?.kind === "credit" ? "udhar" : "jama"}
      title={intent ? kindLabel(intent.kind, intent.partyType) : ""}
      subtitle={intent ? (intent.partyType === "customer" ? (intent.kind === "credit" ? "Customer takes goods now, pays later. Their balance goes up." : "Customer pays you. Their balance goes down.") : intent.kind === "credit" ? "You took stock on credit. What you owe goes up." : "You paid the supplier. What you owe goes down.") : undefined}
    >
      {intent && <TxnForm key={`${intent.kind}-${intent.party?.id ?? "x"}`} intent={intent} parties={parties} onDone={onClose} currency={currency} />}
    </Modal>
  );
}

function TxnForm({ intent, parties, onDone, currency }: { intent: TxnIntent; parties: PartyOption[]; onDone: () => void; currency: string }) {
  const [state, action] = useActionState<TxnState, FormData>(createTxnAction, undefined);
  const [party, setParty] = useState<PartyOption | null>(intent.party ?? null);
  const [file, setFile] = useState<string | null>(null);
  const router = useRouter();
  const f = state?.fieldErrors ?? {};
  const isPay = intent.kind === "payment";
  useEffect(() => {
    if (state?.savedRef) {
      router.refresh();
      const t = setTimeout(onDone, 900);
      return () => clearTimeout(t);
    }
  }, [state?.savedRef, onDone, router]);

  if (state?.savedRef)
    return (
      <div className="flex flex-col items-center py-8 text-center animate-pop">
        <CheckCircle2 className={clsx("h-14 w-14", isPay ? "text-jama-500" : "text-udhar-500")} />
        <p className="mt-3 text-lg font-extrabold">Saved</p>
        <p className="text-sm text-ink-500">Reference {state.savedRef}</p>
      </div>
    );

  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <input type="hidden" name="kind" value={intent.kind} />
      <input type="hidden" name="party_id" value={party?.id ?? ""} />
      <Field label={intent.partyType === "customer" ? "Customer" : "Supplier"} error={f.party_id}>
        <PartyPicker parties={parties} value={party} onChange={setParty} partyType={intent.partyType} />
      </Field>
      {party && (
        <>
          <Field label="Amount" error={f.amount}>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-lg font-bold text-ink-400">{currency === "INR" ? "₹" : "Rs."}</span>
              <Input name="amount" inputMode="decimal" placeholder="0" autoFocus required className={clsx("h-14 pl-14 text-2xl font-extrabold num", isPay ? "focus:border-jama-500" : "focus:border-udhar-500")} />
            </div>
          </Field>
          {isPay && (
            <Field label="Payment method" error={f.method}>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_METHODS.map((m, i) => (
                  <label key={m.value} className="cursor-pointer">
                    <input type="radio" name="method" value={m.value} defaultChecked={i === 0} className="peer sr-only" />
                    <span className="inline-flex h-9 items-center rounded-full border border-ink-200 px-3.5 text-[13px] font-semibold text-ink-700 transition peer-checked:border-jama-600 peer-checked:bg-jama-50 peer-checked:text-jama-700 peer-focus-visible:ring-2 peer-focus-visible:ring-jama-400">{m.label}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}
          <Field label={<>Description <span className="font-normal text-ink-400">(optional)</span></>} error={f.description}>
            <Textarea name="description" rows={2} placeholder={isPay ? "e.g. Paid via eSewa" : "e.g. 2 kg chini, 1 litre tel"} />
          </Field>
          <div className="grid grid-cols-[1fr_auto] items-end gap-3">
            <Field label="Date and time" error={f.txn_at}>
              <Input type="datetime-local" name="txn_at" defaultValue={nowLocal().replace(" ", "T")} max={nowLocal().slice(0, 10) + "T23:59"} />
            </Field>
            <label className={clsx("mb-0 inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold", file ? "border-jama-500 bg-jama-50 text-jama-700" : "border-ink-200 text-ink-700 hover:bg-ink-50")} title="Attach a bill photo or PDF">
              <Paperclip className="h-4 w-4" /> {file ? "Attached" : "Attach"}
              <input type="file" name="attachment" accept="image/*,application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)} />
            </label>
          </div>
          {f.attachment && <p className="text-xs font-medium text-udhar-600">{f.attachment}</p>}
          {file && <p className="truncate text-xs text-ink-500">📎 {file}</p>}
          <SubmitButton variant={isPay ? "jama" : "udhar"} size="lg" className="w-full" pendingText="Saving…">
            {isPay ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
            Save {kindLabel(intent.kind, intent.partyType).toLowerCase()}
          </SubmitButton>
        </>
      )}
    </form>
  );
}
