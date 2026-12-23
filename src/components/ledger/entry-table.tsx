import Link from "next/link";
import { Paperclip } from "lucide-react";
import { EntryRow } from "@/components/shell/shop";
import { Tag, clsx, plain } from "@/components/ui";
import { dateTime, methodLabel, shortDate } from "@/lib/format";
import type { TxnWithParty } from "@/lib/ledger";
import { entryTitle, kindLabel } from "./labels";

/** Entries for many people at once: when, who and what for, and how much. */
export function EntryTable({ rows, currency, when, byDay }: { rows: TxnWithParty[]; currency: string; when: "time" | "date"; byDay?: boolean }) {
  return (
    <table className="ledger">
      <thead className="sr-only"><tr><th>When</th><th>Who</th><th>Amount</th></tr></thead>
      <tbody>
        {rows.map((r, i) => {
          const rev = r.status === "reversed";
          const day = r.txn_at.slice(0, 10);
          const newDay = byDay && (i === 0 || rows[i - 1].txn_at.slice(0, 10) !== day);
          return [
            newDay && <tr key={day}><th colSpan={3} scope="rowgroup" className="sticky top-0 z-1 border-t border-ink-200 bg-ink-50! text-[15px]! font-semibold! text-ink-800!">{dateTime(day, false)}</th></tr>,
            <EntryRow key={r.id} id={r.id} className={clsx(rev && "text-ink-500")}>
              <td className="edge w-24 whitespace-nowrap">
                <Link href={`/ledger/${r.id}`} title={r.ref_no} className="num text-[15px] text-ink-600 after:absolute after:inset-0">{when === "time" ? dateTime(r.txn_at).split(", ")[1] : shortDate(r.txn_at)}</Link>
              </td>
              <td className="w-full max-w-0">
                <span className="block truncate text-[17px] leading-snug font-medium">{r.party_name}</span>
                <span className="flex items-center gap-1.5 text-[15px] text-ink-600">
                  <span className={clsx("truncate", rev && "line-through")}>{entryTitle(r, r.party_type, methodLabel)}</span>
                  {r.attachment && <Paperclip className="h-3.5 w-3.5 shrink-0" aria-label="Has a bill photo" />}
                  {rev && <Tag tone="saffron">Cancelled</Tag>}
                </span>
              </td>
              <td className="r whitespace-nowrap">
                <span className={clsx("num block text-[17px] leading-snug font-semibold", rev ? "line-through" : r.party_type === "supplier" ? "text-ink-900" : r.kind === "payment" ? "text-jama-600" : "text-udhar-600")}>{plain(r.amount, currency)}</span>
                <span className="block text-[15px] text-ink-600">{kindLabel(r.kind, r.party_type)}</span>
              </td>
            </EntryRow>,
          ];
        })}
      </tbody>
    </table>
  );
}
