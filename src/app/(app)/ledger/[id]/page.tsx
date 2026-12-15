import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History, Paperclip } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { auditFor, getTxn } from "@/lib/ledger";
import { dateTime, methodLabel, money } from "@/lib/format";
import { Badge, Card, CardHeader, clsx } from "@/components/ui";
import { kindLabelServer } from "@/components/ledger/labels";
import { TxnEditor } from "@/components/ledger/txn-editor";

export const metadata = { title: "Entry" };

const FIELD_NAMES: Record<string, string> = { amount: "Amount", method: "Method", description: "Description", txn_at: "Date", status: "Status" };

export default async function TxnPage({ params }: { params: Promise<{ id: string }> }) {
  const { business } = await requireBusiness();
  const tx = await getTxn(business.id, Number((await params).id));
  if (!tx) notFound();
  const history = await auditFor("transaction", tx.id, business.id);
  const cur = business.currency;
  const rev = tx.status === "reversed";
  const fmt = (k: string, v: unknown) => (v === null || v === undefined || v === "" ? "—" : k === "amount" ? money(Number(v), cur) : k === "method" ? methodLabel(String(v)) : k === "txn_at" ? dateTime(String(v)) : String(v));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={`/${tx.party_type}s/${tx.party_id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> {tx.party_name}</Link>
      <Card className="overflow-hidden">
        <div className={clsx("p-6", rev ? "bg-ink-50" : tx.kind === "payment" ? "bg-jama-50" : "bg-udhar-50")}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={tx.kind === "payment" ? "jama" : "udhar"}>{kindLabelServer(tx.kind, tx.party_type)}</Badge>
            <span className="font-mono text-xs text-ink-500">{tx.ref_no}</span>
            {rev && <Badge tone="saffron">Cancelled</Badge>}
          </div>
          <p className={clsx("num mt-3 text-[40px] leading-none font-extrabold tracking-tight", rev ? "text-ink-400 line-through" : tx.kind === "payment" ? "text-jama-700" : "text-udhar-700")}>{money(tx.amount, cur)}</p>
          <p className="mt-2 text-sm text-ink-600">{tx.party_type === "customer" ? (tx.kind === "payment" ? "from" : "to") : tx.kind === "payment" ? "to" : "from"} <Link className="font-bold hover:underline" href={`/${tx.party_type}s/${tx.party_id}`}>{tx.party_name}</Link></p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 p-6 text-sm sm:grid-cols-3">
          <div><dt className="text-xs font-semibold text-ink-500">Date and time</dt><dd className="font-semibold">{dateTime(tx.txn_at)}</dd></div>
          {tx.kind === "payment" && <div><dt className="text-xs font-semibold text-ink-500">Payment method</dt><dd className="font-semibold">{methodLabel(tx.method)}</dd></div>}
          <div><dt className="text-xs font-semibold text-ink-500">Recorded</dt><dd className="font-semibold">{dateTime(tx.created_at)}</dd></div>
          <div className="col-span-2 sm:col-span-3"><dt className="text-xs font-semibold text-ink-500">Description</dt><dd>{tx.description || "—"}</dd></div>
          {tx.attachment && (
            <div className="col-span-2 sm:col-span-3">
              <dt className="mb-1 text-xs font-semibold text-ink-500">Attachment</dt>
              <dd>
                <a href={`/api/attachments/${tx.attachment}`} target="_blank" className="inline-flex items-center gap-1.5 font-semibold text-ink-700 hover:underline"><Paperclip className="h-4 w-4" /> Open attachment</a>
                {!tx.attachment.endsWith(".pdf") && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/attachments/${tx.attachment}`} alt="Attachment" className="mt-2 max-h-64 rounded-xl border border-ink-100" />
                )}
              </dd>
            </div>
          )}
          {rev && <div className="col-span-2 sm:col-span-3"><dt className="text-xs font-semibold text-ink-500">Cancellation reason</dt><dd>{tx.reversal_reason}</dd></div>}
        </dl>
        {!rev && <TxnEditor txn={{ id: tx.id, kind: tx.kind, amount: tx.amount, method: tx.method, description: tx.description, txn_at: tx.txn_at }} />}
      </Card>

      <Card>
        <CardHeader title={<span className="inline-flex items-center gap-2"><History className="h-4 w-4" /> Audit history</span>} subtitle="Every change to this entry, in order. This log cannot be edited." />
        <ol className="relative mx-5 mb-5 border-l-2 border-ink-100">
          {history.map((h) => {
            const before = h.before_json ? (JSON.parse(h.before_json) as Record<string, unknown>) : {};
            const after = h.after_json ? (JSON.parse(h.after_json) as Record<string, unknown>) : {};
            const changed = h.action === "edit" ? Object.keys(after).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k])) : [];
            return (
              <li key={h.id} className="ml-5 pb-5 last:pb-0">
                <span className={clsx("absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full ring-4 ring-white", h.action === "create" ? "bg-jama-500" : h.action === "reverse" ? "bg-udhar-500" : "bg-saffron-500")} />
                <p className="text-sm font-bold capitalize">{h.action === "reverse" ? "Cancelled" : h.action === "create" ? "Created" : "Edited"} <span className="font-normal text-ink-500">by {h.user_name ?? "system"} · {dateTime(h.created_at)}</span></p>
                {h.reason && <p className="mt-0.5 text-sm text-ink-600">“{h.reason}”</p>}
                {changed.length > 0 && (
                  <ul className="mt-1.5 space-y-0.5 text-xs">
                    {changed.map((k) => <li key={k}><span className="font-semibold">{FIELD_NAMES[k] ?? k}:</span> <span className="text-ink-400 line-through">{fmt(k, before[k])}</span> → <span className="font-semibold text-ink-800">{fmt(k, after[k])}</span></li>)}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}
