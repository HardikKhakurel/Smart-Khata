"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { CornerDownLeft, Loader2 } from "lucide-react";
import { quickEntryAction } from "@/app/actions/ledger";
import { useShop, type ShopParty } from "@/components/shell/shop";
import { parseQuickEntry } from "@/lib/quick-entry";
import { methodLabel, money } from "@/lib/format";
import { btn, clsx } from "@/components/ui";
import { Segmented } from "@/components/ui/client";

type Kind = "credit" | "payment";

/**
 * Write an entry the way you'd say it. The line underneath reads it back as you type:
 * who, udhar or jama, how much, and what their balance becomes. Enter saves.
 */
export function QuickEntry({ autoFocus, onSaved }: { autoFocus?: boolean; onSaved?: () => void }) {
  const { parties, currency, saved, notify } = useShop();
  const [text, setText] = useState("");
  const [kindPick, setKindPick] = useState<Kind | null>(null);
  const [partyPick, setPartyPick] = useState<number | null>(null);
  const [newType, setNewType] = useState<"customer" | "supplier">("customer");
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const active = useMemo(() => parties.filter((p) => !p.archived), [parties]);
  const parse = useMemo(() => (text.trim() ? parseQuickEntry(text, active) : null), [text, active]);
  const matches = (parse?.matches ?? []) as ShopParty[];
  const party = matches.find((m) => m.id === partyPick) ?? (matches.length === 1 ? matches[0] : null);
  const kind: Kind = kindPick ?? parse?.kind ?? "credit";
  const type = party?.type ?? newType;
  const isNew = !!parse?.nameGuess && !matches.length;
  const ready = !!parse?.amount && (!!party || isNew);
  const after = party && parse?.amount ? party.balance + (kind === "credit" ? parse.amount : -parse.amount) : null;

  const first = (type: string, n: number) => active.filter((p) => p.type === type)[n]?.name.split(" ")[0].toLowerCase();
  const examples = [`${first("customer", 0) ?? "ram"} lai 500 udharo`, `${first("customer", 1) ?? "sita"} le 1200 tiryo esewa`, "राम लाई ३०० उधारो"];

  function edit(s: string) {
    setText(s);
    setKindPick(null);
    setPartyPick(null);
  }

  function save() {
    if (!parse?.amount || !ready || pending) return;
    start(async () => {
      const res = await quickEntryAction({
        partyId: party?.id, newPartyName: party ? undefined : parse.nameGuess, newPartyType: newType, kind,
        amount: parse.amount!, method: kind === "payment" ? (parse.method ?? "cash") : null, description: parse.note || undefined,
      }).catch(() => ({ ok: undefined, error: "Not saved. Check your internet and try again." }));
      if (!res.ok) return notify(res.error ?? "Not saved. Try again.", "error");
      edit("");
      saved({ id: res.id, partyId: res.partyId, partyName: res.partyName, partyType: res.partyType, kind, amount: parse.amount!, balance: res.balance });
      onSaved?.();
      input.current?.focus();
    });
  }

  return (
    <div>
      <form
        onSubmit={(e) => { e.preventDefault(); save(); }}
        className="flex items-center rounded-lg border border-ink-300 bg-white transition-[border-color,box-shadow] duration-100 focus-within:border-pen focus-within:ring-3 focus-within:ring-pen/15"
      >
        <input
          ref={input} data-write autoFocus={autoFocus} value={text} onChange={(e) => edit(e.target.value)} placeholder={examples[0]} aria-label="Write an entry" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done"
          className="h-14 min-w-0 flex-1 bg-transparent px-4 text-[21px] text-ink-900 outline-none placeholder:text-ink-400"
        />
        <button disabled={!ready || pending} className={btn(kind === "credit" ? "udhar" : "jama", "md", "mr-2 disabled:bg-ink-100 disabled:text-ink-500 disabled:opacity-100")}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CornerDownLeft className="h-4 w-4" />} Save
        </button>
      </form>

      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 pt-2.5 text-base text-ink-600">
        {!parse ? (
          <>
            <span className="text-[15px]">Try</span>
            {examples.map((e) => (
              <button key={e} type="button" onClick={() => { edit(e); input.current?.focus(); }} className="text-[15px] text-pen underline decoration-pen/30 underline-offset-4 hover:decoration-pen">{e}</button>
            ))}
          </>
        ) : !parse.nameGuess && !matches.length ? (
          <span>Who is it for? Add a name.</span>
        ) : (
          <>
            {party ? (
              <span className="font-semibold text-ink-900">{party.name}{matches.length > 1 && <button type="button" onClick={() => setPartyPick(null)} className="ml-2 text-[15px] font-medium text-pen">change</button>}</span>
            ) : isNew ? (
              <span className="flex flex-wrap items-center gap-2">New
                <Segmented label="Customer or supplier" className="h-9! w-48" value={newType} onChange={setNewType} options={[{ value: "customer", label: "customer" }, { value: "supplier", label: "supplier" }]} />
                <b className="font-semibold text-ink-900">{parse.nameGuess}</b>
              </span>
            ) : (
              <span className="flex flex-wrap items-center gap-1.5">Which one?
                {matches.map((m) => <button key={m.id} type="button" onClick={() => setPartyPick(m.id)} className="rounded-md border border-ink-300 bg-white px-2.5 py-1 font-medium text-ink-900 hover:border-ink-400">{m.name}</button>)}
              </span>
            )}
            <KindSwitch kind={kind} type={type} onChange={setKindPick} />
            {parse.amount ? (
              <span className={clsx("num text-xl font-semibold", kind === "credit" ? "text-udhar-600" : "text-jama-600")}>{money(parse.amount, currency)}</span>
            ) : <span>How much?</span>}
            {(kind === "payment" && parse.method) || parse.note ? <span className="text-[15px]">{[kind === "payment" && parse.method && methodLabel(parse.method), parse.note].filter(Boolean).join(", ")}</span> : null}
            {after !== null && <span className="text-[15px]">balance {money(party!.balance, currency)} becomes <b className="num font-semibold text-ink-900">{money(after, currency)}</b></span>}
          </>
        )}
      </div>
    </div>
  );
}

export function KindSwitch({ kind, type, onChange, className }: { kind: Kind; type: "customer" | "supplier"; onChange: (k: Kind) => void; className?: string }) {
  const { t } = useShop();
  return (
    <Segmented
      label="Kind of entry" className={clsx("h-9! w-40", className)} value={kind} onChange={onChange}
      tone={(k) => (k === "credit" ? "bg-udhar-600" : "bg-jama-600")}
      options={type === "customer" ? [{ value: "credit", label: t("Udhar") }, { value: "payment", label: t("Jama") }] : [{ value: "credit", label: "Bought" }, { value: "payment", label: "Paid" }]}
    />
  );
}
