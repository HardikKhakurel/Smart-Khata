import { Receipt, Undo2 } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { listExpenses } from "@/lib/dashboard";
import { parseRange } from "@/lib/range";
import { dateTime, methodLabel, money } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Badge, Card, EmptyState, PageHeader, clsx } from "@/components/ui";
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
  return (
    <>
      <PageHeader title={t(business.language, "Expenses")} subtitle={`${range.label}: ${money(total, cur)} across ${active.length} expense${active.length === 1 ? "" : "s"}`} actions={<AddExpenseButton />} />
      <div className="mb-4"><DateFilter current={range.key} from={range.from} to={range.to} labels={{}} /></div>
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card className="overflow-hidden">
          {rows.length === 0 ? (
            <EmptyState icon={<Receipt className="h-6 w-6" />} title="No expenses in this period" body="Rent, salaries, transport and other shop costs go here, so the dashboard shows what really left the drawer." />
          ) : (
            <ul className="divide-y divide-ink-50">
              {rows.map((r) => {
                const rev = r.status === "reversed";
                return (
                  <li key={r.id} className={clsx("flex items-center gap-4 px-5 py-3.5", rev && "text-ink-400")}>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-saffron-100 text-[#a86a12]"><Receipt className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className={clsx("font-bold", rev && "line-through")}>{r.category} {rev && <Badge tone="saffron">Cancelled</Badge>}</p>
                      <p className="truncate text-xs text-ink-500">{dateTime(r.spent_at)} · {methodLabel(r.method)}{r.description ? ` · ${r.description}` : ""}</p>
                    </div>
                    <span className={clsx("num font-extrabold", rev && "line-through")}>{money(r.amount, cur)}</span>
                    {!rev && (
                      <form action={reverseExpenseAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <button className="rounded-lg p-2 text-ink-400 hover:bg-udhar-50 hover:text-udhar-600" title="Cancel this expense" aria-label="Cancel this expense"><Undo2 className="h-4 w-4" /></button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card className="h-fit p-5">
          <h3 className="mb-3 text-[15px] font-bold">By category</h3>
          {byCat.length ? (
            <ul className="space-y-3">
              {byCat.map(([c, v]) => (
                <li key={c}>
                  <div className="flex justify-between text-sm"><span className="font-semibold">{c}</span><span className="num">{money(v, cur)}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-ink-50"><div className="h-full rounded-full bg-ink-700" style={{ width: `${(v / total) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink-500">Nothing yet.</p>}
        </Card>
      </div>
    </>
  );
}
