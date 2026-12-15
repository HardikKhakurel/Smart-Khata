import Link from "next/link";
import { Plus, Search, Users, Truck, ChevronRight, Archive } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { listParties, type PartyFilter, type PartyType } from "@/lib/ledger";
import { money, relativeDay, todayLocal } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Avatar, BalanceText, Card, EmptyState, LinkButton, PageHeader, clsx, inputCls } from "@/components/ui";
import { AutoSubmitSelect } from "./auto-submit";

type SP = { q?: string; filter?: string; sort?: string };

export async function PartyListPage({ type, sp }: { type: PartyType; sp: SP }) {
  const { business } = await requireBusiness();
  const filter = (["all", "due", "settled", "advance", "archived"].includes(sp.filter ?? "") ? sp.filter : "all") as PartyFilter["filter"];
  const sort = (["balance", "recent", "name", "oldest"].includes(sp.sort ?? "") ? sp.sort : "balance") as PartyFilter["sort"];
  const rows = await listParties(business.id, { type, q: sp.q, filter, sort });
  const everyone = filter === "all" && !sp.q ? rows : await listParties(business.id, { type, filter: "all" });
  const totalDue = everyone.reduce((a, r) => a + Math.max(0, r.balance), 0);
  const dueCount = everyone.filter((r) => r.balance > 0).length;
  const cur = business.currency;
  const isC = type === "customer";
  const plural = isC ? "Customers" : "Suppliers";
  const Icon = isC ? Users : Truck;
  const today = todayLocal();
  const qs = (o: Partial<SP>) => {
    const p = new URLSearchParams();
    const m: Record<string, string | undefined> = { q: sp.q, filter, sort, ...o };
    Object.entries(m).forEach(([k, v]) => v && !(k === "filter" && v === "all") && !(k === "sort" && v === "balance") && p.set(k, v));
    const s = p.toString();
    return s ? `?${s}` : "";
  };
  const chips: [string, string][] = [["all", "All"], ["due", isC ? "Owes you" : "You owe"], ["settled", "Settled"], ["advance", "Advance"], ["archived", "Archived"]];

  return (
    <>
      <PageHeader
        title={t(business.language, plural)}
        subtitle={<>{everyone.length} active · <span className="font-semibold text-udhar-600">{money(totalDue, cur)}</span> {isC ? "to receive" : "to pay"} from {dueCount}</>}
        actions={<LinkButton href={`/${type}s/new`}><Plus className="h-4 w-4" /> Add {type}</LinkButton>}
      />
      <Card className="mb-4 p-3">
        <form className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input name="q" defaultValue={sp.q} placeholder="Search by name, mobile number or ID" className={clsx(inputCls, "pl-10")} />
            {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          </div>
          <AutoSubmitSelect name="sort" defaultValue={sort ?? "balance"} options={[["balance", "Highest balance"], ["recent", "Recent activity"], ["oldest", "Longest since activity"], ["name", "Name A–Z"]]} />
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {chips.map(([k, label]) => (
            <Link key={k} href={`/${type}s${qs({ filter: k })}`} className={clsx("inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold transition", filter === k ? "bg-ink-900 text-white" : "bg-ink-50 text-ink-600 hover:bg-ink-100")}>
              {k === "archived" && <Archive className="h-3.5 w-3.5" />} {label}
            </Link>
          ))}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={<Icon className="h-6 w-6" />}
            title={sp.q ? `No ${type}s match “${sp.q}”` : filter !== "all" ? `No ${type}s here` : `No ${type}s yet`}
            body={!sp.q && filter === "all" ? (isC ? "Add the people who buy on udhar. Their balance and history live here." : "Add the wholesalers and distributors you buy stock from.") : undefined}
            action={!sp.q && filter === "all" ? <LinkButton href={`/${type}s/new`}><Plus className="h-4 w-4" /> Add your first {type}</LinkButton> : undefined}
          />
        ) : (
          <>
            <table className="hidden w-full md:table">
              <thead>
                <tr className="border-b border-ink-100 text-left text-xs font-semibold text-ink-500">
                  <th className="py-3 pl-5">Name</th><th>Mobile</th><th className="text-right">{isC ? "Udhar given" : "Purchases"}</th><th className="text-right">{isC ? "Received" : "Paid"}</th><th className="text-right">Balance</th><th className="pr-5 text-right">Last activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-50">
                {rows.map((r) => (
                  <tr key={r.id} className="group relative transition hover:bg-ink-50/60">
                    <td className="py-3 pl-5">
                      <Link href={`/${type}s/${r.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                        <Avatar name={r.name} size={36} />
                        <span><span className="block text-sm font-bold group-hover:underline">{r.name}</span><span className="text-xs text-ink-400">{r.code}{r.archived_at && " · archived"}</span></span>
                      </Link>
                    </td>
                    <td className="text-sm text-ink-600">{r.phone ?? "—"}</td>
                    <td className="num text-right text-sm text-ink-600">{money(r.total_credit, cur)}</td>
                    <td className="num text-right text-sm text-ink-600">{money(r.total_paid, cur)}</td>
                    <td className="text-right text-sm"><BalanceText paisa={r.balance} currency={cur} type={type} /></td>
                    <td className="pr-5 text-right text-xs text-ink-500">{relativeDay(r.last_txn_at, today)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-ink-50 md:hidden">
              {rows.map((r) => (
                <li key={r.id}>
                  <Link href={`/${type}s/${r.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-ink-50">
                    <Avatar name={r.name} size={42} />
                    <div className="min-w-0 flex-1"><p className="truncate font-bold">{r.name}</p><p className="text-xs text-ink-500">{relativeDay(r.last_txn_at, today)}</p></div>
                    <div className="text-right text-sm"><BalanceText paisa={r.balance} currency={cur} type={type} showLabel={false} /><p className="text-[11px] text-ink-400">{r.balance > 0 ? (isC ? "will get" : "will give") : r.balance < 0 ? "advance" : "settled"}</p></div>
                    <ChevronRight className="h-4 w-4 text-ink-300" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}
