import { Undo2 } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { listExpenses } from "@/lib/dashboard";
import { parseRange } from "@/lib/range";
import { dateTime, methodLabel, money, shortDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { EmptyState, PageHeader, Sheet, Tag, clsx, plain } from "@/components/ui";
import { Desk } from "@/components/shell/mobile-cover";
import { DateFilter } from "@/components/dashboard/date-filter";
import { AddExpenseButton } from "@/components/ledger/add-expense-button";
import { reverseExpenseAction } from "@/app/actions/ledger";

export const metadata = { title: "Expenses" };

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const { business } = await requireBusiness();
  const range = parseRange(await searchParams, "month");
  const rows = await listExpenses(business.id, range.from, range.to);
  const active = rows.filter((r) => r.status === "active");
  const total = active.reduce((a, r) => a + r.amount, 0);
  const byCat = Object.entries(active.reduce<Record<string, number>>((a, r) => ((a[r.category] = (a[r.category] ?? 0) + r.amount), a), {})).sort((a, b) => b[1] - a[1]);
  const cur = business.currency;
  const oneDay = range.from === range.to;
  return (
    <Desk>
      <PageHeader title={t(business.language, "Expenses")} note={<><b className="num font-semibold text-ink-900">{money(total, cur)}</b> {range.label.toLowerCase()}, {active.length} expense{active.length === 1 ? "" : "s"}</>} actions={<AddExpenseButton />} />
      <div className="mb-5"><DateFilter current={range.key} from={range.from} to={range.to} /></div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(17rem,1fr)]">
        <Sheet>
          {rows.length === 0 ? (
            <EmptyState title="No expenses in this period" body="Rent, salaries, transport and other shop costs go here, so you know what really left the drawer." />
          ) : (
            <table className="ledger">
              <thead className="sr-only"><tr><th>When</th><th>What</th><th>Amount</th><th>Cancel</th></tr></thead>
              <tbody>
                {rows.map((r, i) => {
                  const rev = r.status === "reversed";
                  return (
                    <tr key={r.id} className={clsx("row", rev && "text-ink-500")}>
                      <td className={clsx("edge num w-24 text-[15px] whitespace-nowrap text-ink-600", i === 0 && "border-t-0!")}>{oneDay ? dateTime(r.spent_at).split(", ")[1] : shortDate(r.spent_at)}</td>
                      <td className={clsx("w-full max-w-0", i === 0 && "border-t-0!")}>
                        <span className={clsx("block text-[17px] leading-snug font-medium", rev && "line-through")}>{r.category}</span>
                        <span className="block truncate text-[15px] text-ink-600">{rev && <Tag tone="saffron">Cancelled</Tag>} {[r.description, methodLabel(r.method)].filter(Boolean).join(", ")}</span>
                      </td>
                      <td className={clsx("num r text-[17px] font-semibold", rev && "line-through", i === 0 && "border-t-0!")}>{plain(r.amount, cur)}</td>
                      <td className={clsx("r pl-0!", i === 0 && "border-t-0!")}>
                        {!rev && <form action={reverseExpenseAction}><input type="hidden" name="id" value={r.id} /><button className="-my-1 rounded-md p-2 text-ink-500 hover:bg-udhar-50 hover:text-udhar-600" title="Cancel this expense" aria-label={`Cancel ${r.category} expense`}><Undo2 className="h-4 w-4" /></button></form>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Sheet>
        {byCat.length > 0 && (
          <section className="px-1">
            <h2 className="text-lg font-semibold">Where it went</h2>
            <ul className="mt-2 space-y-3">
              {byCat.map(([c, v]) => (
                <li key={c}>
                  <div className="flex justify-between gap-3"><span>{c}</span><span className="num font-semibold">{plain(v, cur)}</span></div>
                  <div className="mt-1 h-[3px] rounded-full bg-ink-200"><div className="h-full rounded-full bg-ink-700" style={{ width: `${(v / total) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Desk>
  );
}
