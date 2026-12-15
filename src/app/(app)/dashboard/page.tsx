import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, TrendingDown, TrendingUp, Users } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { dashboardData, recentActivity } from "@/lib/dashboard";
import { listTxns, searchPartiesByName } from "@/lib/ledger";
import { parseRange } from "@/lib/range";
import { dateTime, money, relativeDay, todayLocal } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Alert, Avatar, Card, CardHeader, EmptyState, clsx } from "@/components/ui";
import { DateFilter } from "@/components/dashboard/date-filter";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { QuickEntry } from "@/components/ledger/quick-entry";
import { DailyCollections, MonthlyInOut, TopDues, TxnHistory } from "@/components/dashboard/charts";
import { kindLabelServer } from "@/components/ledger/labels";

export const metadata = { title: "Dashboard" };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Delta({ now, prev }: { now: number; prev: number }) {
  if (!prev && !now) return null;
  if (!prev) return <span className="text-[11px] font-semibold text-ink-400">new</span>;
  const pct = Math.round(((now - prev) / prev) * 100);
  const up = pct >= 0;
  return (
    <span className={clsx("inline-flex items-center gap-0.5 text-[11px] font-semibold", up ? "text-jama-600" : "text-ink-500")}>
      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />} {up ? "+" : ""}{pct}% vs previous
    </span>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string; welcome?: string }> }) {
  const sp = await searchParams;
  const { user, business } = await requireBusiness();
  const range = parseRange(sp);
  const d = await dashboardData(business.id, range);
  const cur = business.currency;
  const lang = business.language;
  const parties = await searchPartiesByName(business.id);
  const inRange = await listTxns(business.id, { from: range.from, to: range.to, status: "active", limit: 8 });
  const recentPay = await listTxns(business.id, { type: "customer", kind: "payment", status: "active", limit: 5 });
  const recentUdhar = await listTxns(business.id, { type: "customer", kind: "credit", status: "active", limit: 5 });
  const activity = await recentActivity(business.id);
  const today = todayLocal();
  const L = (k: string) => t(lang, k);
  const labels = Object.fromEntries(["Give Udhar", "Receive Payment", "Add Customer", "Add Supplier", "Add Expense", "Create Bill", "Add Product", "Today", "Yesterday", "This week", "This month", "Custom"].map((k) => [k, L(k)]));
  const rangeWord = range.key === "today" ? "today" : range.key === "yesterday" ? "yesterday" : range.label.toLowerCase();

  return (
    <div className="space-y-6">
      {sp.welcome && <Alert tone="jama">Your khata is ready. Add your first customer, or type an entry like “ram lai 500 udharo” below.</Alert>}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink-500">{greeting()}, {user.name.split(" ")[0]}</p>
          <h1 className="text-[28px] font-extrabold tracking-tight">{L("Dashboard")}</h1>
        </div>
        <DateFilter current={range.key} from={range.from} to={range.to} labels={labels} />
      </div>

      {/* Headline positions */}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-ink-900 p-6 text-white shadow-[var(--shadow-lift)]">
          <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-jama-500/20 blur-3xl" />
          <div className="relative grid gap-6 sm:grid-cols-2">
            <div>
              <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-300"><ArrowDownLeft className="h-4 w-4 text-jama-400" /> {L("To receive")}</p>
              <p className="num mt-2 text-[34px] leading-none font-extrabold tracking-tight">{money(d.receivable, cur)}</p>
              <p className="mt-2 text-xs text-ink-400">from {d.dueCustomers} customer{d.dueCustomers === 1 ? "" : "s"}{d.customerAdvance ? ` · ${money(d.customerAdvance, cur)} advance held` : ""}</p>
            </div>
            <div className="sm:border-l sm:border-white/10 sm:pl-6">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-300"><ArrowUpRight className="h-4 w-4 text-udhar-500" /> {L("To pay")}</p>
              <p className="num mt-2 text-[34px] leading-none font-extrabold tracking-tight">{money(d.payable, cur)}</p>
              <p className="mt-2 text-xs text-ink-400">to {d.dueSuppliers} supplier{d.dueSuppliers === 1 ? "" : "s"}</p>
            </div>
          </div>
          <div className="relative mt-6 flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
            <span className="text-[13px] text-ink-300">Net position</span>
            <span className={clsx("num text-lg font-extrabold", d.receivable - d.payable >= 0 ? "text-jama-400" : "text-udhar-500")}>{money(d.receivable - d.payable, cur, { sign: true })}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 stagger">
          {[
            { label: `${L("Collections")}`, sub: rangeWord, v: d.collections.s, n: d.collections.n, tone: "text-jama-600", delta: <Delta now={d.collections.s} prev={d.prevCollections} /> },
            { label: L("Udhar given"), sub: rangeWord, v: d.udharGiven.s, n: d.udharGiven.n, tone: "text-udhar-600", delta: <Delta now={d.udharGiven.s} prev={d.prevUdhar} /> },
            { label: L("Expenses"), sub: rangeWord, v: d.expenses.s, n: d.expenses.n, tone: "text-ink-900" },
            { label: "Paid to suppliers", sub: rangeWord, v: d.supplierPaid.s, n: d.supplierPaid.n, tone: "text-ink-900" },
          ].map((s) => (
            <Card key={s.label} className="p-4">
              <p className="text-[12.5px] font-semibold text-ink-500">{s.label} <span className="font-normal text-ink-400">· {s.sub}</span></p>
              <p className={clsx("num mt-1.5 text-[22px] font-extrabold tracking-tight", s.tone)}>{money(s.v, cur)}</p>
              <div className="mt-1 flex items-center justify-between gap-2"><span className="text-[11px] text-ink-400">{s.n} entr{s.n === 1 ? "y" : "ies"}</span>{s.delta}</div>
            </Card>
          ))}
        </div>
      </div>

      <QuickActions parties={parties} currency={cur} labels={labels} />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.25fr]">
        <Card className="overflow-hidden"><QuickEntry parties={parties} currency={cur} title={L("Quick entry")} /></Card>
        <Card>
          <CardHeader title={range.key === "today" ? "Today's transactions" : `Transactions · ${range.label}`} subtitle={`${inRange.length ? "Latest entries" : "Nothing recorded"} in this period`} action={<Link href={`/ledger?from=${range.from}&to=${range.to}`} className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-ink-600 hover:text-ink-900">View all <ChevronRight className="h-4 w-4" /></Link>} />
          {inRange.length ? (
            <ul className="divide-y divide-ink-50 px-2 pb-2">
              {inRange.map((tx) => (
                <li key={tx.id}>
                  <Link href={`/${tx.party_type}s/${tx.party_id}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-ink-50">
                    <Avatar name={tx.party_name} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{tx.party_name}</p>
                      <p className="truncate text-xs text-ink-500">{kindLabelServer(tx.kind, tx.party_type)} · {dateTime(tx.txn_at)}{tx.description ? ` · ${tx.description}` : ""}</p>
                    </div>
                    <span className={clsx("num text-sm font-extrabold", tx.kind === "payment" ? "text-jama-600" : "text-udhar-600")}>{tx.kind === "payment" ? "+" : "−"}{money(tx.amount, cur)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="A quiet day so far" body="Entries you add show up here straight away." />
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DailyCollections data={d.dailySeries} currency={cur} />
        <MonthlyInOut data={d.monthlySeries} currency={cur} />
        <TopDues data={d.topDues} currency={cur} />
        <TxnHistory data={d.dailySeries} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <MiniList title="Recent payments" empty="No payments yet" rows={recentPay.map((r) => ({ id: r.id, href: `/customers/${r.party_id}`, name: r.party_name, sub: relativeDay(r.txn_at, today), amount: r.amount, tone: "jama" as const }))} cur={cur} />
        <MiniList title="Recent udhar" empty="No udhar given yet" rows={recentUdhar.map((r) => ({ id: r.id, href: `/customers/${r.party_id}`, name: r.party_name, sub: relativeDay(r.txn_at, today), amount: r.amount, tone: "udhar" as const }))} cur={cur} />
        <Card>
          <CardHeader title="Recent customer activity" action={<Link href="/customers?sort=recent" className="text-[13px] font-semibold text-ink-600 hover:text-ink-900">All</Link>} />
          {activity.length ? (
            <ul className="px-2 pb-3">
              {activity.map((a) => (
                <li key={a.id}>
                  <Link href={`/customers/${a.id}`} className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-ink-50">
                    <Avatar name={a.name} size={32} />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{a.name}</p><p className="text-xs text-ink-500">{a.last_kind === "payment" ? "Paid" : "Took udhar"} {money(a.last_amount, cur)}</p></div>
                    <span className="text-xs text-ink-400">{relativeDay(a.last_txn_at, today)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<Users className="h-6 w-6" />} title="No activity yet" />
          )}
        </Card>
      </div>
    </div>
  );
}

function MiniList({ title, rows, cur, empty }: { title: string; empty: string; cur: string; rows: { id: number; href: string; name: string; sub: string; amount: number; tone: "jama" | "udhar" }[] }) {
  return (
    <Card>
      <CardHeader title={title} />
      {rows.length ? (
        <ul className="px-2 pb-3">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={r.href} className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-ink-50">
                <Avatar name={r.name} size={32} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{r.name}</p><p className="text-xs text-ink-500">{r.sub}</p></div>
                <span className={clsx("num text-sm font-bold", r.tone === "jama" ? "text-jama-600" : "text-udhar-600")}>{money(r.amount, cur)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 pb-6 text-sm text-ink-500">{empty}</p>
      )}
    </Card>
  );
}
