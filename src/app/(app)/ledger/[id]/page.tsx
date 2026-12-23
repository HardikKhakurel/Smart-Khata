import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { auditFor, getTxn } from "@/lib/ledger";
import { dateTime, methodLabel, money } from "@/lib/format";
import { Sheet, Tag, clsx, linkCls } from "@/components/ui";
import { BackLink } from "@/components/party/back-link";
import { Desk } from "@/components/shell/mobile-cover";
import { kindLabel } from "@/components/ledger/labels";
import { TxnEditor } from "@/components/ledger/txn-editor";

export const metadata = { title: "Entry" };

const FIELD_NAMES: Record<string, string> = { amount: "Amount", method: "Method", description: "Description", txn_at: "Date", status: "Status" };

export default async function TxnPage({ params }: { params: Promise<{ id: string }> }) {
  const { business } = await requireBusiness();
  const tx = await getTxn(business.id, Number((await params).id));
  if (!tx) notFound();
  const history = await auditFor("transaction", tx.id, business.id);
  const cur = business.currency;
  const isC = tx.party_type === "customer";
  const rev = tx.status === "reversed";
  const fmt = (k: string, v: unknown) => (v === null || v === undefined || v === "" ? "—" : k === "amount" ? money(Number(v), cur) : k === "method" ? methodLabel(String(v)) : k === "txn_at" ? dateTime(String(v)) : String(v));

  const row = (k: string, v: React.ReactNode) => <div className="flex flex-wrap justify-between gap-x-6 border-t border-rule px-5 py-2.5"><dt className="text-ink-600">{k}</dt><dd className="text-right font-medium">{v}</dd></div>;

  return (
    <Desk className="max-w-2xl!">
      <BackLink href={`/${tx.party_type}s/${tx.party_id}`} label={tx.party_name} />
      <Sheet className="mt-2">
        <div className="px-5 pt-5 pb-5">
          <h1 className="flex flex-wrap items-center gap-2 text-lg font-medium text-ink-700">{kindLabel(tx.kind, tx.party_type)} {rev && <Tag tone="saffron">Cancelled</Tag>}</h1>
          <p className={clsx("num text-[44px] leading-tight font-semibold", rev ? "text-ink-500 line-through" : tx.kind === "payment" ? "text-jama-600" : "text-udhar-600")}>{money(tx.amount, cur)}</p>
          <p className="text-lg">{tx.description || <span className="text-ink-600">No description</span>}</p>
        </div>
        <dl>
          {row(isC ? "Customer" : "Supplier", <Link className={linkCls} href={`/${tx.party_type}s/${tx.party_id}`}>{tx.party_name}</Link>)}
          {row("When", <span className="num">{dateTime(tx.txn_at)}</span>)}
          {tx.kind === "payment" && row("Paid by", methodLabel(tx.method))}
          {row("Reference", <span className="num">{tx.ref_no}</span>)}
          {rev && row("Why it was cancelled", tx.reversal_reason)}
          {tx.attachment && row("Bill", <a href={`/api/attachments/${tx.attachment}`} target="_blank" className={linkCls}>Open attachment</a>)}
        </dl>
        {tx.attachment && !tx.attachment.endsWith(".pdf") && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/attachments/${tx.attachment}`} alt="Bill photo" className="mx-5 mb-5 max-h-80 rounded-md border border-ink-200" />
        )}
        {!rev && <TxnEditor txn={{ id: tx.id, kind: tx.kind, amount: tx.amount, method: tx.method, description: tx.description, txn_at: tx.txn_at }} />}
      </Sheet>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">History</h2>
        <p className="text-ink-600">Every change to this entry. It can&apos;t be edited or removed.</p>
        <ol className="mt-3 space-y-4 border-l border-margin pl-5">
          {history.map((h) => {
            const before = h.before_json ? (JSON.parse(h.before_json) as Record<string, unknown>) : {};
            const after = h.after_json ? (JSON.parse(h.after_json) as Record<string, unknown>) : {};
            const changed = h.action === "edit" ? Object.keys(after).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k])) : [];
            return (
              <li key={h.id}>
                <p><b className="font-semibold">{h.action === "reverse" ? "Cancelled" : h.action === "create" ? "Written" : "Edited"}</b> <span className="text-ink-600">by {h.user_name ?? "system"}, {dateTime(h.created_at)}</span></p>
                {h.reason && <p className="text-ink-700">“{h.reason}”</p>}
                {changed.map((k) => <p key={k} className="text-ink-700">{FIELD_NAMES[k] ?? k}: <s className="text-ink-500">{fmt(k, before[k])}</s> now <b className="font-semibold text-ink-900">{fmt(k, after[k])}</b></p>)}
              </li>
            );
          })}
        </ol>
      </section>
    </Desk>
  );
}
