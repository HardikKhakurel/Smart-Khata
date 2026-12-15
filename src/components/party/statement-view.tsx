import { LogoMark } from "@/components/logo";
import type { Business } from "@/lib/auth";
import type { LedgerRow, PartyWithBalance } from "@/lib/ledger";
import { dateTime, methodLabel, money, nowLocal } from "@/lib/format";
import { clsx } from "@/components/ui";

export function StatementView({ business, party, ledger, range }: { business: Business; party: PartyWithBalance; ledger: { opening: number; closing: number; rows: LedgerRow[] }; range: { from?: string; to?: string } }) {
  const cur = business.currency;
  const isC = party.type === "customer";
  const active = ledger.rows.filter((r) => r.status === "active");
  const credit = active.filter((r) => r.kind === "credit").reduce((a, r) => a + r.amount, 0);
  const paid = active.filter((r) => r.kind === "payment").reduce((a, r) => a + r.amount, 0);
  const due = ledger.closing;
  return (
    <article className="print-plain mx-auto max-w-3xl overflow-hidden rounded-3xl border border-ink-100 bg-white shadow-[var(--shadow-card)]">
      <header className="flex items-start justify-between gap-6 bg-ink-900 px-8 py-7 text-white print:bg-ink-900 [print-color-adjust:exact]">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {business.logo ? <img src={business.logo} alt="" className="h-12 w-12 rounded-xl bg-white object-cover" /> : <LogoMark size={48} />}
          <div>
            <h1 className="text-xl font-extrabold">{business.name}</h1>
            <p className="text-xs text-ink-300">{[business.address, business.gstin && `Tax no: ${business.gstin}`].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold tracking-[0.18em] text-jama-400 uppercase">Account statement</p>
          <p className="mt-1 text-xs text-ink-300">Generated {dateTime(nowLocal())}</p>
        </div>
      </header>
      <section className="flex flex-wrap items-end justify-between gap-4 px-8 py-6">
        <div>
          <p className="text-xs font-semibold text-ink-500">{isC ? "Customer" : "Supplier"}</p>
          <p className="text-lg font-extrabold">{party.name}</p>
          <p className="text-xs text-ink-500">{[party.code, party.phone].filter(Boolean).join(" · ")}</p>
          <p className="mt-1 text-xs text-ink-500">Period: {range.from ?? "Beginning"} to {range.to ?? "today"}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-ink-500">{due === 0 ? "Settled" : isC ? (due > 0 ? "Balance due" : "Advance") : due > 0 ? "Amount owed" : "Advance paid"}</p>
          <p className={clsx("num text-3xl font-extrabold", due > 0 ? "text-udhar-600" : "text-jama-600")}>{money(Math.abs(due), cur)}</p>
        </div>
      </section>
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-y border-ink-100 bg-ink-50 text-left text-xs font-semibold text-ink-500 [print-color-adjust:exact]">
            <th className="py-2 pl-8">Date</th><th>Details</th><th className="text-right">{isC ? "Udhar" : "Purchase"}</th><th className="text-right">{isC ? "Jama" : "Paid"}</th><th className="pr-8 text-right">Balance</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-50">
          <tr><td className="py-2 pl-8 text-ink-500">{range.from ?? ""}</td><td className="font-semibold">{range.from ? "Brought forward" : "Opening balance"}</td><td /><td /><td className="num pr-8 text-right font-bold">{money(ledger.opening, cur)}</td></tr>
          {ledger.rows.map((r) => {
            const rev = r.status === "reversed";
            return (
              <tr key={r.id} className={clsx(rev && "text-ink-400")}>
                <td className="py-2 pl-8 whitespace-nowrap">{dateTime(r.txn_at)}</td>
                <td><span className={clsx(rev && "line-through")}>{r.description || (r.kind === "payment" ? `Payment · ${methodLabel(r.method)}` : isC ? "Udhar" : "Purchase")}</span><span className="block text-[11px] text-ink-400">{r.ref_no}{rev && " · cancelled"}</span></td>
                <td className={clsx("num text-right", !rev && "text-udhar-600", rev && "line-through")}>{r.kind === "credit" ? money(r.amount, cur) : ""}</td>
                <td className={clsx("num text-right", !rev && "text-jama-600", rev && "line-through")}>{r.kind === "payment" ? money(r.amount, cur) : ""}</td>
                <td className="num pr-8 text-right font-semibold">{money(r.running, cur)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-ink-200 font-bold"><td className="py-3 pl-8" colSpan={2}>Totals and closing balance</td><td className="num text-right text-udhar-600">{money(credit, cur)}</td><td className="num text-right text-jama-600">{money(paid, cur)}</td><td className="num pr-8 text-right">{money(ledger.closing, cur)}</td></tr>
        </tfoot>
      </table>
      <footer className="px-8 py-5 text-[11px] text-ink-400">Made with Smart Khata. Cancelled entries stay on the record and do not change the balance.</footer>
    </article>
  );
}
