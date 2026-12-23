"use client";

import { useRef, useState } from "react";
import { CornerDownLeft } from "lucide-react";
import { btn, clsx, plain } from "@/components/ui";
import { Amount } from "@/components/ui/client";
import { parseQuickEntry, type QuickParty } from "@/lib/quick-entry";

type Row = { id: number; name: string; what: string; kind: "credit" | "payment"; amount: number };
const PEOPLE: QuickParty[] = ["Ram Thapa", "Sita Sharma", "Hari Adhikari"].map((name, i) => ({ id: i + 1, name, type: "customer", phone: null }));
const START: Row[] = [
  { id: 1, name: "Ram Thapa", what: "Chamal 5 kg, tel", kind: "credit", amount: 145000 },
  { id: 2, name: "Sita Sharma", what: "Paid on eSewa", kind: "payment", amount: 100000 },
  { id: 3, name: "Hari Adhikari", what: "Chini, chiya patti", kind: "credit", amount: 85000 },
];
const LINES = ["ram lai 500 udharo", "sita le 1200 tiryo", "हरि लाई ३०० उधारो"];
const OWED = 1840000;

/** A real page of the khata on the front door. It uses the app's own reader, and saves nothing. */
export function TryKhata() {
  const [rows, setRows] = useState(START);
  const [text, setText] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [line, setLine] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const owed = OWED + rows.slice(START.length).reduce((a, r) => a + (r.kind === "credit" ? r.amount : -r.amount), 0);

  function write(s: string) {
    const p = parseQuickEntry(s, PEOPLE);
    if (!p.amount) return setHint("Add an amount, like 500.");
    if (!p.matches.length && !p.nameGuess) return setHint("Add a name, like ram.");
    const kind = p.kind ?? "credit";
    const name = p.matches[0]?.name ?? p.nameGuess[0].toUpperCase() + p.nameGuess.slice(1);
    setRows((r) => [...r, { id: r[r.length - 1].id + 1, name, what: p.note || (kind === "credit" ? "Udhar" : "Paid"), kind, amount: p.amount! }]);
    setText("");
    setHint(null);
    setLine((l) => (l + 1) % LINES.length);
  }

  return (
    <div className="sheet overflow-hidden text-ink-900 shadow-[var(--shadow-float)]">
      <div className="flex items-end justify-between px-5 pt-4 pb-3">
        <p className="text-lg font-semibold">Today&apos;s page</p>
        <p className="text-right"><Amount value={owed} className="block text-[26px] leading-tight font-semibold text-udhar-600" /><span className="text-[15px] text-ink-600">to receive</span></p>
      </div>
      <div className="flex h-[17.5rem] flex-col justify-end overflow-hidden border-t border-rule">
        <table className="ledger">
          <thead className="sr-only"><tr><th>Who</th><th>Udhar</th><th>Jama</th></tr></thead>
          <tbody aria-live="polite">
            {rows.slice(-5).map((r) => (
              <tr key={r.id} className={clsx("row", r.id > START.length && "just-written")}>
                <td className="w-full max-w-0"><span className="block truncate text-[17px] leading-snug font-medium">{r.name}</span><span className="block truncate text-[15px] text-ink-600">{r.what}</span></td>
                <td className="num edge r w-20 text-[17px] font-semibold text-udhar-600"><span>{r.kind === "credit" && plain(r.amount)}</span></td>
                <td className="num r w-20 text-[17px] font-semibold text-jama-600"><span>{r.kind === "payment" && plain(r.amount)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); write(text || LINES[line]); }} className="border-t border-ink-200 bg-canvas p-3">
        <div className="flex gap-2">
          <input ref={input} value={text} onChange={(e) => { setText(e.target.value); setHint(null); }} placeholder={LINES[line]} aria-label="Try writing an entry" autoComplete="off" autoCapitalize="none" spellCheck={false} className="h-12 min-w-0 flex-1 rounded-lg border border-ink-300 bg-white px-4 text-[19px] outline-none placeholder:text-ink-500 focus:border-pen focus:ring-3 focus:ring-pen/15" />
          <button className={btn("primary", "lg")}><CornerDownLeft className="h-4 w-4" /> Write</button>
        </div>
        <p className="mt-2 px-1 text-[15px] text-ink-600">{hint ?? "Go on, try it. Nothing here is saved."}</p>
      </form>
    </div>
  );
}
