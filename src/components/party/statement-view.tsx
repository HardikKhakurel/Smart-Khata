import type { Business } from "@/lib/auth";
import type { LedgerRow, PartyWithBalance } from "@/lib/ledger";
import { dateTime, methodLabel, money, nowLocal } from "@/lib/format";
import { balanceTone, clsx, plain } from "@/components/ui";
import { entryTitle } from "@/components/ledger/labels";

export function StatementView({ business, party, ledger, range }: { business: Business; party: PartyWithBalance; ledger: { opening: number; closing: number; rows: LedgerRow[] }; range: { from?: string; to?: string } }) {
  const cur = business.currency;
  const isC = party.type === "customer";
  const active = ledger.rows.filter((r) => r.status === "active");
  const credit = active.filter((r) => r.kind === "credit").reduce((a, r) => a + r.amount, 0);
  const paid = active.filter((r) => r.kind === "payment").reduce((a, r) => a + r.amount, 0);
  const due = ledger.closing;
  return (
    <article className="print-plain sheet mx-auto max-w-3xl overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-cloth px-5 py-5 text-white [print-color-adjust:exact] sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {business.logo && <img src={business.logo} alt="" className="h-12 w-12 rounded-md bg-white object-cover" />}
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight font-semibold">{business.name}</h1>
            {(business.address || business.gstin) && <p className="text-[15px] text-white/85">{[business.address, business.gstin && `Tax no. ${business.gstin}`].filter(Boolean).join(", ")}</p>}
          </div>
        </div>
        <p className="text-[15px] text-white/85">Statement, {dateTime(nowLocal(), false)}</p>
      </header>
      <section className="flex flex-wrap items-end justify-between gap-4 px-5 py-5 sm:px-8">
        <div>
          <p className="text-xl font-semibold">{party.name}</p>
          <p className="num text-[15px] text-ink-600">{[party.phone, party.code].filter(Boolean).join(", ")}</p>
          {(range.from || range.to) && <p className="text-[15px] text-ink-600">From {range.from ? dateTime(range.from, false) : "the beginning"} to {range.to ? dateTime(range.to, false) : "today"}</p>}
        </div>
        <div className="sm:text-right">
          <p className={clsx("num text-[32px] leading-tight font-semibold", balanceTone(due))}>{money(Math.abs(due), cur)}</p>
          <p className="text-[15px] text-ink-600">{due === 0 ? "All settled" : isC ? (due > 0 ? "Balance due" : "Advance") : due > 0 ? "Amount owed" : "Advance paid"}</p>
        </div>
      </section>
      <table className="ledger">
        <thead><tr><th className="edge">Date</th><th>Details</th><th className="r">{isC ? "Udhar" : "Bought"}</th><th className="r">{isC ? "Jama" : "Paid"}</th><th className="r hidden sm:table-cell print:table-cell">Balance</th></tr></thead>
        <tbody>
          <tr><td className="edge num text-[15px]">{range.from ? dateTime(range.from, false) : ""}</td><td className="text-ink-600">{range.from ? "Brought forward" : "Opening balance"}</td><td /><td /><td className="num r hidden sm:table-cell print:table-cell">{plain(ledger.opening, cur)}</td></tr>
          {ledger.rows.map((r) => {
            const rev = r.status === "reversed";
            return (
              <tr key={r.id} className={clsx("break-inside-avoid", rev && "text-ink-500")}>
                <td className="edge num text-[15px] whitespace-nowrap">{dateTime(r.txn_at, false)}</td>
                <td><span className={clsx(rev && "line-through")}>{entryTitle(r, party.type, methodLabel)}</span><span className="num block text-sm text-ink-500">{r.ref_no}{rev && ", cancelled"}</span></td>
                <td className={clsx("num r font-semibold", rev ? "line-through" : "text-udhar-600")}>{r.kind === "credit" ? plain(r.amount, cur) : ""}</td>
                <td className={clsx("num r font-semibold", rev ? "line-through" : "text-jama-600")}>{r.kind === "payment" ? plain(r.amount, cur) : ""}</td>
                <td className="num r hidden sm:table-cell print:table-cell">{plain(r.running, cur)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot><tr className="font-semibold"><td className="edge border-t-2! border-t-ink-900!" /><td className="border-t-2! border-t-ink-900!">Total</td><td className="num r border-t-2! border-t-ink-900! text-udhar-600">{plain(credit, cur)}</td><td className="num r border-t-2! border-t-ink-900! text-jama-600">{plain(paid, cur)}</td><td className="num r hidden border-t-2! border-t-ink-900! sm:table-cell print:table-cell">{plain(ledger.closing, cur)}</td></tr></tfoot>
      </table>
      <footer className="border-t border-rule px-5 py-4 text-sm text-ink-500 sm:px-8">Made with Smart Khata. Cancelled entries stay on the page and don&apos;t change the balance.</footer>
    </article>
  );
}
