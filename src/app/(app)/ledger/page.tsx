import Link from "next/link";
import { BookOpenText, Paperclip } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { listTxns, type TxnFilter } from "@/lib/ledger";
import { dateTime, methodLabel, money } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Avatar, Badge, Card, EmptyState, PageHeader, Select, clsx, inputCls } from "@/components/ui";
import { kindLabelServer } from "@/components/ledger/labels";
import { LedgerCsvButton } from "@/components/ledger/ledger-csv";

export const metadata = { title: "Ledger" };

type SP = { q?: string; from?: string; to?: string; type?: string; kind?: string; status?: string };

export default async function LedgerPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { business } = await requireBusiness();
  const d = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const f: TxnFilter = {
    q: sp.q,
    from: d(sp.from),
    to: d(sp.to),
    type: (["customer", "supplier"].includes(sp.type ?? "") ? sp.type : "all") as TxnFilter["type"],
    kind: (["credit", "payment"].includes(sp.kind ?? "") ? sp.kind : "all") as TxnFilter["kind"],
    status: (["active", "reversed"].includes(sp.status ?? "") ? sp.status : "all") as TxnFilter["status"],
    limit: 1000,
  };
  const rows = await listTxns(business.id, f);
  const cur = business.currency;
  const act = rows.filter((r) => r.status === "active");
  const sum = (k: "credit" | "payment") => act.filter((r) => r.kind === k).reduce((a, r) => a + r.amount, 0);

  return (
    <>
      <PageHeader
        title={t(business.language, "Ledger")}
        subtitle="Every entry across customers and suppliers. Nothing is ever deleted: cancelled entries stay visible."
        actions={<LedgerCsvButton rows={rows.map((r) => ({ txn_at: r.txn_at, ref_no: r.ref_no, party: r.party_name, party_type: r.party_type, kind: r.kind, amount: r.amount, method: r.method, description: r.description, status: r.status }))} />}
      />
      <Card className="mb-4 p-3">
        <form className="grid gap-2 md:grid-cols-[1.5fr_repeat(3,1fr)_auto_auto_auto]">
          <input name="q" defaultValue={sp.q} placeholder="Search name, ref or description" className={inputCls} />
          <Select name="type" defaultValue={f.type}><option value="all">Customers &amp; suppliers</option><option value="customer">Customers</option><option value="supplier">Suppliers</option></Select>
          <Select name="kind" defaultValue={f.kind}><option value="all">All entry types</option><option value="credit">Udhar / purchases</option><option value="payment">Payments</option></Select>
          <Select name="status" defaultValue={f.status}><option value="all">Any status</option><option value="active">Active</option><option value="reversed">Cancelled</option></Select>
          <input type="date" name="from" defaultValue={f.from} className={inputCls} aria-label="From" />
          <input type="date" name="to" defaultValue={f.to} className={inputCls} aria-label="To" />
          <button className="h-11 rounded-xl bg-ink-900 px-4 text-sm font-semibold text-white">Apply</button>
        </form>
      </Card>
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Card className="p-4"><p className="text-xs font-semibold text-ink-500">Entries</p><p className="num text-xl font-extrabold">{rows.length}</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold text-ink-500">Udhar &amp; purchases</p><p className="num text-xl font-extrabold text-udhar-600">{money(sum("credit"), cur)}</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold text-ink-500">Payments</p><p className="num text-xl font-extrabold text-jama-600">{money(sum("payment"), cur)}</p></Card>
      </div>
      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<BookOpenText className="h-6 w-6" />} title="No entries match" body="Try a wider date range or clear the filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead><tr className="border-b border-ink-100 text-left text-xs font-semibold text-ink-500"><th className="py-3 pl-5">Date</th><th>Ref</th><th>Party</th><th>Type</th><th>Details</th><th className="pr-5 text-right">Amount</th></tr></thead>
              <tbody className="divide-y divide-ink-50">
                {rows.map((r) => {
                  const rev = r.status === "reversed";
                  return (
                    <tr key={r.id} className={clsx("group relative hover:bg-ink-50/60", rev && "text-ink-400")}>
                      <td className="py-3 pl-5 whitespace-nowrap"><Link href={`/ledger/${r.id}`} className="after:absolute after:inset-0">{dateTime(r.txn_at)}</Link></td>
                      <td className="font-mono text-xs">{r.ref_no}</td>
                      <td><span className="flex items-center gap-2"><Avatar name={r.party_name} size={26} /><span className="font-semibold">{r.party_name}</span></span></td>
                      <td>{kindLabelServer(r.kind, r.party_type)} {rev && <Badge tone="saffron">Cancelled</Badge>}</td>
                      <td className="max-w-56 truncate text-ink-500">{r.kind === "payment" ? methodLabel(r.method) + (r.description ? ` · ${r.description}` : "") : r.description}{r.attachment && <Paperclip className="ml-1 inline h-3 w-3" />}</td>
                      <td className={clsx("num pr-5 text-right font-bold", rev ? "line-through" : r.kind === "payment" ? "text-jama-600" : "text-udhar-600")}>{money(r.amount, cur)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
