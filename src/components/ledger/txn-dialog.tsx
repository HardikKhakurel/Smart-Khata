"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Paperclip, Search } from "lucide-react";
import { createTxnAction, type TxnState } from "@/app/actions/ledger";
import { useShop, type ShopParty } from "@/components/shell/shop";
import { CURRENCIES, PAYMENT_METHODS, money, nowLocal, toPaisa } from "@/lib/format";
import { Alert, Field, Input, Optional, balanceTone, balanceWord, clsx, linkCls } from "@/components/ui";
import { Modal, SubmitButton } from "@/components/ui/client";
import { KindSwitch } from "./quick-entry";
import { NoteTapper, hasKeyboard } from "./notes";

export type TxnIntent = { kind: "credit" | "payment"; partyType: "customer" | "supplier"; partyId?: number };

function PartyPicker({ onPick, partyType }: { onPick: (p: ShopParty) => void; partyType: "customer" | "supplier" }) {
  const { parties, currency } = useShop();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return parties.filter((p) => !p.archived && p.type === partyType && (!s || p.name.toLowerCase().includes(s) || (p.phone ?? "").includes(s)))
      .sort((a, b) => (b.last_txn_at ?? "").localeCompare(a.last_txn_at ?? "")).slice(0, 50);
  }, [q, parties, partyType]);
  const box = useRef<HTMLDivElement>(null);
  const move = (by: number) => {
    const next = Math.max(0, Math.min(list.length - 1, at + by));
    setAt(next);
    box.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };
  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-ink-500" />
        <Input
          value={q} autoFocus placeholder="Name or mobile number" aria-label={`Find a ${partyType}`} className="pl-10"
          onChange={(e) => { setQ(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
            if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
            if (e.key === "Enter") { e.preventDefault(); if (list[at]) onPick(list[at]); }
          }}
        />
      </div>
      <div ref={box} className="mt-2 h-72 overflow-y-auto overscroll-contain">
        {list.map((p, i) => (
          <button key={p.id} type="button" onClick={() => onPick(p)} onMouseMove={() => at !== i && setAt(i)} className={clsx("flex w-full items-baseline justify-between gap-3 rounded-md px-3 py-2 text-left", i === at && "bg-ink-50")}>
            <span className="truncate text-[17px] font-medium">{p.name}</span>
            <span className={clsx("num shrink-0 text-[15px]", balanceTone(p.balance))}>{p.balance ? money(Math.abs(p.balance), currency) : "settled"}</span>
          </button>
        ))}
        {!list.length && <p className="px-3 py-3 text-ink-600">No {partyType} by that name. <Link href={`/${partyType}s/new`} className={linkCls}>Add a new {partyType}</Link></p>}
      </div>
    </div>
  );
}

export function TxnDialog({ intent, onClose }: { intent: TxnIntent | null; onClose: () => void }) {
  return (
    <Modal open={!!intent} onClose={onClose} title={intent ? (intent.partyType === "customer" ? "New entry" : "Supplier entry") : ""}>
      {intent && <TxnForm key={`${intent.kind}-${intent.partyId ?? "x"}`} intent={intent} onDone={onClose} />}
    </Modal>
  );
}

function TxnForm({ intent, onDone }: { intent: TxnIntent; onDone: () => void }) {
  const { parties, currency, saved } = useShop();
  const [state, action] = useActionState<TxnState, FormData>(createTxnAction, undefined);
  const [partyId, setPartyId] = useState<number | null>(intent.partyId ?? null);
  const [kind, setKind] = useState(intent.kind);
  const [amount, setAmount] = useState("");
  const [file, setFile] = useState<string | null>(null);
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [when, setWhen] = useState(() => nowLocal().replace(" ", "T"));
  const done = useRef(false);
  const party = parties.find((p) => p.id === partyId) ?? null;
  const f = state?.fieldErrors ?? {};
  const isPay = kind === "payment";
  const paisa = toPaisa(amount) ?? 0;
  const after = party ? party.balance + (isPay ? -paisa : paisa) : 0;

  useEffect(() => {
    if (!state?.savedId || done.current || !party) return;
    done.current = true;
    saved({ id: state.savedId, partyId: party.id, partyName: party.name, partyType: party.type, kind, amount: paisa, balance: state.balance ?? 0 });
    onDone();
  }, [state, party, kind, paisa, saved, onDone]);

  if (!party) return <PartyPicker onPick={(p) => setPartyId(p.id)} partyType={intent.partyType} />;

  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="party_id" value={party.id} />
      <input type="hidden" name="method" value={isPay ? method : ""} />
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[19px] leading-snug font-semibold">{party.name}</p>
          <p className="text-[15px] text-ink-600"><span className={clsx("num", balanceTone(party.balance))}>{money(Math.abs(party.balance), currency)}</span> {balanceWord(party.balance, party.type)}</p>
        </div>
        {!intent.partyId && <button type="button" onClick={() => setPartyId(null)} className={linkCls}>Change</button>}
      </div>

      <KindSwitch kind={kind} type={party.type} onChange={setKind} className="h-11! w-full!" />

      <div>
        <div className={clsx("flex items-baseline gap-2 border-b-2 pb-1 transition-colors", f.amount ? "border-udhar-600" : isPay ? "border-jama-600" : "border-udhar-600")}>
          <span className="text-2xl text-ink-500">{(CURRENCIES[currency] ?? CURRENCIES.NPR).symbol}</span>
          <input name="amount" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0" aria-label="Amount" autoFocus={hasKeyboard()} required autoComplete="off" className="num h-14 w-full min-w-0 bg-transparent text-[44px] leading-none font-semibold outline-none placeholder:text-ink-300" />
          {amount && <button type="button" onClick={() => setAmount("")} className="self-center text-[15px] font-medium text-ink-600 hover:text-ink-900">Clear</button>}
        </div>
        {f.amount && <p className="mt-1 text-sm font-medium text-udhar-600">{f.amount}</p>}
        <div className="mt-3"><NoteTapper currency={currency} onAdd={(v) => setAmount(String((paisa + v * 100) / 100))} /></div>
      </div>

      {isPay && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="How they paid">
          {PAYMENT_METHODS.map((m) => (
            <button key={m.value} type="button" aria-pressed={method === m.value} onClick={() => setMethod(m.value)} className={clsx("h-9 rounded-md border px-3 text-[15px] font-medium transition-colors", method === m.value ? "border-jama-600 bg-jama-50 text-jama-700" : "border-ink-200 text-ink-700 hover:border-ink-400")}>{m.label}</button>
          ))}
        </div>
      )}

      <Field label={<>What for? <Optional /></>} error={f.description}>
        <Input name="description" value={note} onChange={(e) => setNote(e.target.value)} placeholder={isPay ? "Half payment" : "2 kg chini, 1 litre tel"} autoComplete="off" />
      </Field>
      <div className="flex items-end gap-2">
        <Field label="When" error={f.txn_at} className="min-w-0 flex-1">
          <Input type="datetime-local" name="txn_at" value={when} onChange={(e) => setWhen(e.target.value)} max={nowLocal().slice(0, 10) + "T23:59"} />
        </Field>
        <label className={clsx("inline-flex h-11 max-w-36 cursor-pointer items-center gap-2 rounded-lg border px-3 text-[15px] font-medium focus-within:ring-3 focus-within:ring-pen/15", file ? "border-jama-600 text-jama-700" : "border-ink-300 text-ink-700 hover:border-ink-400")}>
          <Paperclip className="h-4 w-4 shrink-0" /> <span className="truncate">{file ?? "Bill photo"}</span>
          <input type="file" name="attachment" accept="image/*,application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)} />
        </label>
      </div>
      {f.attachment && <p className="text-sm font-medium text-udhar-600">{f.attachment}</p>}

      <SubmitButton variant={isPay ? "jama" : "udhar"} size="lg" className="w-full" pendingText="Saving…">
        {paisa ? `Save, balance becomes ${money(after, currency)}` : "Save"}
      </SubmitButton>
    </form>
  );
}
