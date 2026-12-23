"use client";

import { useRef, useState, useTransition } from "react";
import { SlidersHorizontal } from "lucide-react";
import { quickEntryAction } from "@/app/actions/ledger";
import { useShop, type ShopParty } from "@/components/shell/shop";
import { btn, clsx, plain } from "@/components/ui";
import { parseEntryLine } from "@/lib/quick-entry";

/**
 * Docked under an open khata. Type "500 chini", tap Udhar or Jama, done.
 * Each button shows what the balance would become before you press it.
 */
export function KhataComposer({ party }: { party: Pick<ShopParty, "id" | "type" | "balance"> }) {
  const { currency, saved, notify, openEntry, t } = useShop();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"credit" | "payment" | null>(null);
  const [, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const p = parseEntryLine(text);
  const isC = party.type === "customer";

  function save(kind: "credit" | "payment") {
    if (busy) return;
    if (!p.amount) {
      if (text.trim()) { notify("Add an amount, like 500 chini.", "error"); input.current?.focus(); }
      else openEntry({ kind, partyType: party.type, partyId: party.id });
      return;
    }
    const amount = p.amount;
    setBusy(kind);
    start(async () => {
      const res = await quickEntryAction({ partyId: party.id, kind, amount, method: kind === "payment" ? (p.method ?? "cash") : null, description: p.note || undefined })
        .catch(() => ({ ok: undefined, error: "Not saved. Check your internet and try again." }));
      setBusy(null);
      if (!res.ok) return notify(res.error ?? "Not saved. Try again.", "error");
      setText("");
      saved({ id: res.id, partyId: party.id, partyName: res.partyName, partyType: res.partyType, kind, amount, balance: res.balance });
      input.current?.focus();
    });
  }

  const button = (kind: "credit" | "payment", label: string) => (
    <button type="button" onClick={() => save(kind)} disabled={!!busy} className={btn(kind === "credit" ? "udhar" : "jama", "lg", "min-w-24 flex-col gap-0! px-3 leading-tight")}>
      <span className={clsx("transition-transform duration-150", busy === kind && "animate-pulse")}>{label}</span>
      {p.amount ? <span className="num text-[13px] leading-tight font-normal opacity-90">to {plain(party.balance + (kind === "credit" ? p.amount : -p.amount), currency)}</span> : null}
    </button>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) save(p.kind ?? "credit"); }} className="no-print flex flex-wrap items-center gap-2 border-t border-ink-200 bg-canvas px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:flex-nowrap sm:px-5">
      <div className="relative min-w-0 grow basis-full sm:basis-0">
        <input
          ref={input} data-write value={text} onChange={(e) => setText(e.target.value)} placeholder={isC ? "500 chini, chiya patti" : "12000 weekly stock"} aria-label="Write an entry" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done"
          className="h-12 w-full rounded-lg border border-ink-300 bg-white pr-12 pl-4 text-[19px] outline-none placeholder:text-ink-400 focus:border-pen focus:ring-3 focus:ring-pen/15"
        />
        <button type="button" onClick={() => openEntry({ kind: p.kind ?? "credit", partyType: party.type, partyId: party.id })} aria-label="More options: date, bill photo, payment method" title="Date, bill photo, payment method" className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink-500 hover:text-ink-900"><SlidersHorizontal className="h-[18px] w-[18px]" /></button>
      </div>
      <div className="grid grow grid-cols-2 gap-2 sm:grow-0">
        {button("credit", isC ? t("Udhar") : "Bought")}
        {button("payment", isC ? t("Jama") : "Paid")}
      </div>
    </form>
  );
}
