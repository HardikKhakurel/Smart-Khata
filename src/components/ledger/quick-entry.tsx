"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowUp, Sparkles, UserPlus, Loader2 } from "lucide-react";
import { quickEntryAction } from "@/app/actions/ledger";
import { parseQuickEntry, type QuickParse, type QuickParty } from "@/lib/quick-entry";
import { money, methodLabel } from "@/lib/format";
import { Avatar, clsx } from "@/components/ui";

type Msg =
  | { role: "user"; text: string }
  | { role: "bot"; text: string; tone?: "jama" | "udhar" | "ink"; link?: string }
  | { role: "confirm"; parse: QuickParse; text: string };

const EXAMPLES = ["ram lai 500 udharo", "sita le 1200 tiryo esewa", "राम लाई ३०० उधारो", "hari 2k jama"];

export function QuickEntry({ parties, currency, title = "Quick entry" }: { parties: QuickParty[]; currency: string; title?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (e.key === "/" && !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { scroller.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [msgs]);

  function submit(raw: string) {
    const s = raw.trim();
    if (!s) return;
    setText("");
    const parse = parseQuickEntry(s, parties);
    const next: Msg[] = [...msgs.filter((m) => m.role !== "confirm"), { role: "user", text: s }];
    if (!parse.amount) {
      setMsgs([...next, { role: "bot", text: "I couldn't find an amount. Try “ram lai 500 udharo”.", tone: "ink" }]);
      return;
    }
    if (!parse.nameGuess && !parse.matches.length) {
      setMsgs([...next, { role: "bot", text: "Who is this for? Add a name, like “sita le 300 jama”.", tone: "ink" }]);
      return;
    }
    setMsgs([...next, { role: "confirm", parse: { ...parse, kind: parse.kind }, text: s }]);
  }

  function save(parse: QuickParse, kind: "credit" | "payment", party: QuickParty | null, newType?: "customer" | "supplier") {
    start(async () => {
      const res = await quickEntryAction({
        partyId: party?.id,
        newPartyName: party ? undefined : parse.nameGuess,
        newPartyType: newType,
        kind,
        amount: parse.amount!,
        method: kind === "payment" ? parse.method ?? "cash" : null,
        description: parse.note || undefined,
      });
      if ("error" in res) {
        setMsgs((m) => [...m.filter((x) => x.role !== "confirm"), { role: "bot", text: res.error!, tone: "udhar" }]);
        return;
      }
      const isCust = res.partyType === "customer";
      const bal = res.balance;
      const balText = bal === 0 ? "All settled." : isCust ? (bal > 0 ? `${res.partyName} now owes ${money(bal, currency)}.` : `${res.partyName} has ${money(-bal, currency)} advance.`) : bal > 0 ? `You now owe ${res.partyName} ${money(bal, currency)}.` : `You have paid ${money(-bal, currency)} in advance.`;
      setMsgs((m) => [
        ...m.filter((x) => x.role !== "confirm"),
        { role: "bot", tone: kind === "payment" ? "jama" : "udhar", text: `Saved ${res.ref}. ${balText}`, link: `/${res.partyType}s/${res.partyId}` },
      ]);
      router.refresh();
      input.current?.focus();
    });
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-5 pt-5 pb-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink-900 text-jama-400"><Sparkles className="h-4 w-4" /></span>
        <div className="flex-1">
          <h3 className="text-[15px] font-bold">{title}</h3>
          <p className="text-xs text-ink-500">Type it like you&apos;d say it. English, नेपाली or Romanized.</p>
        </div>
        <kbd className="hidden rounded-md border border-ink-200 bg-ink-50 px-1.5 py-0.5 font-mono text-[11px] text-ink-500 sm:block">/</kbd>
      </div>
      <div ref={scroller} className="flex-1 space-y-2.5 overflow-y-auto px-5 py-2" style={{ maxHeight: 280, minHeight: 120 }}>
        {!msgs.length && (
          <div className="flex flex-wrap gap-2 pt-1">
            {EXAMPLES.map((e) => (
              <button key={e} type="button" onClick={() => { setText(e); input.current?.focus(); }} className="rounded-full border border-dashed border-ink-300 px-3 py-1.5 text-[13px] text-ink-600 transition hover:border-ink-500 hover:bg-ink-50">
                {e}
              </button>
            ))}
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex justify-end animate-rise"><span className="max-w-[85%] rounded-2xl rounded-br-md bg-ink-900 px-3.5 py-2 text-sm text-white">{m.text}</span></div>
          ) : m.role === "bot" ? (
            <div key={i} className="flex animate-rise">
              <span className={clsx("max-w-[90%] rounded-2xl rounded-bl-md px-3.5 py-2 text-sm", m.tone === "jama" ? "bg-jama-50 text-jama-700" : m.tone === "udhar" ? "bg-udhar-50 text-udhar-700" : "bg-ink-50 text-ink-700")}>
                {m.text} {m.link && <Link href={m.link} className="font-bold underline underline-offset-2">Open ledger</Link>}
              </span>
            </div>
          ) : (
            <Confirm key={i} parse={m.parse} currency={currency} pending={pending} onSave={save} />
          ),
        )}
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); submit(text); }}
        className="m-3 mt-2 flex items-center gap-2 rounded-2xl border border-ink-200 bg-white p-1.5 pl-4 transition focus-within:border-ink-700 focus-within:ring-4 focus-within:ring-ink-100"
      >
        <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="ram lai 500 udharo…" className="h-9 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-400" aria-label="Quick ledger entry" />
        <button disabled={!text.trim() || pending} className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink-900 text-white transition hover:bg-ink-800 disabled:opacity-30" aria-label="Send">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
}

function Confirm({ parse, currency, pending, onSave }: { parse: QuickParse; currency: string; pending: boolean; onSave: (p: QuickParse, k: "credit" | "payment", party: QuickParty | null, newType?: "customer" | "supplier") => void }) {
  const [kind, setKind] = useState<"credit" | "payment">(parse.kind ?? "credit");
  const [party, setParty] = useState<QuickParty | null>(parse.matches.length === 1 ? parse.matches[0] : null);
  const type = party?.type ?? "customer";
  const label = (k: "credit" | "payment") => (type === "customer" ? (k === "credit" ? "Udhar" : "Jama") : k === "credit" ? "Purchase" : "Paid");
  return (
    <div className="animate-pop rounded-2xl border border-ink-100 bg-white p-3.5 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-ink-50 p-0.5 text-[13px] font-semibold">
          {(["credit", "payment"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setKind(k)} className={clsx("rounded-full px-3 py-1 transition", kind === k ? (k === "credit" ? "bg-udhar-600 text-white" : "bg-jama-600 text-white") : "text-ink-500")}>
              {label(k)}
            </button>
          ))}
        </div>
        <span className={clsx("num text-xl font-extrabold", kind === "credit" ? "text-udhar-600" : "text-jama-600")}>{money(parse.amount!, currency)}</span>
      </div>
      {party ? (
        <div className="mt-3 flex items-center gap-2.5">
          <Avatar name={party.name} size={30} />
          <span className="flex-1 text-sm font-bold">{party.name} <span className="font-normal text-ink-400 capitalize">· {party.type}</span></span>
          {parse.matches.length > 1 && <button type="button" onClick={() => setParty(null)} className="text-xs font-semibold text-ink-500">Change</button>}
        </div>
      ) : parse.matches.length > 1 ? (
        <div className="mt-3">
          <p className="mb-1.5 text-xs font-semibold text-ink-500">Which {parse.nameGuess}?</p>
          <div className="flex flex-wrap gap-1.5">{parse.matches.map((p) => <button key={p.id} type="button" onClick={() => setParty(p)} className="rounded-full border border-ink-200 px-3 py-1 text-[13px] font-semibold hover:bg-ink-50">{p.name}</button>)}</div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink-600">No one called <b>“{parse.nameGuess}”</b> yet.</p>
      )}
      {(parse.note || (kind === "payment" && parse.method)) && (
        <p className="mt-2 text-xs text-ink-500">{[kind === "payment" && parse.method ? methodLabel(parse.method) : null, parse.note].filter(Boolean).join(" · ")}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {party ? (
          <button disabled={pending} onClick={() => onSave(parse, kind, party)} className={clsx("inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-[13px] font-bold text-white", kind === "credit" ? "bg-udhar-600 hover:bg-udhar-700" : "bg-jama-600 hover:bg-jama-700")}>
            {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save entry
          </button>
        ) : !parse.matches.length ? (
          <>
            <button disabled={pending} onClick={() => onSave(parse, kind, null, "customer")} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 text-[13px] font-bold text-white hover:bg-ink-800"><UserPlus className="h-3.5 w-3.5" /> New customer &amp; save</button>
            <button disabled={pending} onClick={() => onSave(parse, kind, null, "supplier")} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-ink-200 px-3.5 text-[13px] font-bold text-ink-700 hover:bg-ink-50">New supplier</button>
          </>
        ) : null}
      </div>
    </div>
  );
}
