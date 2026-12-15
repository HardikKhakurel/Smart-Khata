import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Paperclip, Phone, Mail, StickyNote, Bell } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { getParty, ledgerFor, remindersFor, type PartyType } from "@/lib/ledger";
import { dateTime, methodLabel, money, relativeDay, todayLocal } from "@/lib/format";
import { Avatar, Badge, BalanceText, Card, CardHeader, EmptyState, clsx } from "@/components/ui";
import { PartyActions } from "./party-actions";

export async function PartyDetailPage({ type, id, sp }: { type: PartyType; id: number; sp: { from?: string; to?: string } }) {
  const { business } = await requireBusiness();
  const party = await getParty(business.id, id);
  if (!party || party.type !== type) notFound();
  const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const range = { from: valid(sp.from), to: valid(sp.to) };
  const ledger = await ledgerFor(party, range);
  const reminders = await remindersFor(party.id);
  const cur = business.currency;
  const isC = type === "customer";
  const today = todayLocal();
  const creditCol = isC ? "Udhar (given)" : "Purchase (credit)";
  const payCol = isC ? "Jama (received)" : "Paid";

  return (
    <div className="space-y-5">
      <Link href={`/${type}s`} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> {isC ? "Customers" : "Suppliers"}</Link>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Avatar name={party.name} size={60} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-extrabold tracking-tight">{party.name}</h1>
                <Badge>{party.code}</Badge>
                {party.archived_at && <Badge tone="saffron">Archived</Badge>}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-500">
                {party.phone && <a href={`tel:${party.phone}`} className="inline-flex items-center gap-1.5 hover:text-ink-900"><Phone className="h-3.5 w-3.5" /> {party.phone}</a>}
                {party.email && <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> {party.email}</span>}
                {party.address && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {party.address}</span>}
              </div>
            </div>
          </div>
          <div className={clsx("rounded-2xl px-5 py-4 lg:min-w-64 lg:text-right", party.balance > 0 ? "bg-udhar-50" : party.balance < 0 ? "bg-jama-50" : "bg-ink-50")}>
            <p className="text-xs font-semibold text-ink-500">{party.balance === 0 ? "Balance" : isC ? (party.balance > 0 ? "You will get" : "Advance with you") : party.balance > 0 ? "You will give" : "Advance paid"}</p>
            <BalanceText paisa={party.balance} currency={cur} type={type} showLabel={false} className="text-[30px] leading-tight tracking-tight" />
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-ink-100 sm:grid-cols-4">
          {[
            ["Opening balance", money(party.opening_balance, cur)],
            [isC ? "Total udhar" : "Total purchases", money(party.total_credit, cur)],
            [isC ? "Total jama" : "Total paid", money(party.total_paid, cur)],
            ["Last transaction", relativeDay(party.last_txn_at, today)],
          ].map(([k, v], i) => (
            <div key={k} className={clsx("px-6 py-4", i % 2 && "border-l border-ink-100", i >= 2 && "border-t border-ink-100 sm:border-t-0", i === 2 && "sm:border-l")}>
              <p className="text-xs font-semibold text-ink-500">{k}</p>
              <p className="num mt-0.5 font-bold">{v}</p>
            </div>
          ))}
        </div>
      </Card>

      <PartyActions
        party={{ id: party.id, name: party.name, type, phone: party.phone, balance: party.balance, share_token: party.share_token, archived: !!party.archived_at, txn_count: party.txn_count }}
        business={{ name: business.name, currency: cur, language: business.language, address: business.address, gstin: business.gstin }}
        ledger={{ opening: ledger.opening, closing: ledger.closing, rows: ledger.rows.map((r) => ({ txn_at: r.txn_at, ref_no: r.ref_no, description: r.description, method: r.method, kind: r.kind, amount: r.amount, status: r.status, running: r.running })) }}
        range={range}
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Ledger"
            subtitle={range.from || range.to ? `${range.from ?? "start"} → ${range.to ?? "today"}` : "Every entry, oldest first, with running balance"}
            action={
              <form className="flex items-center gap-1.5 text-xs">
                <input type="date" name="from" defaultValue={range.from} className="h-8 rounded-lg border border-ink-200 px-2" aria-label="From date" />
                <input type="date" name="to" defaultValue={range.to} className="h-8 rounded-lg border border-ink-200 px-2" aria-label="To date" />
                <button className="h-8 rounded-lg bg-ink-100 px-2.5 font-semibold text-ink-700 hover:bg-ink-200">Filter</button>
                {(range.from || range.to) && <Link href={`/${type}s/${party.id}`} className="px-1.5 font-semibold text-ink-500">Clear</Link>}
              </form>
            }
          />
          {ledger.rows.length === 0 && ledger.opening === 0 ? (
            <EmptyState title="No entries yet" body={isC ? "Use “Give Udhar” when they take goods, and “Receive Payment” when they pay." : "Record stock bought on credit and payments you make."} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-y border-ink-100 bg-ink-50/50 text-left text-xs font-semibold text-ink-500">
                    <th className="py-2.5 pl-5">Date</th><th>Details</th><th className="text-right">{creditCol}</th><th className="text-right">{payCol}</th><th className="pr-5 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-50">
                  <tr className="bg-saffron-100/30">
                    <td className="py-2.5 pl-5 text-xs text-ink-500">{range.from ? range.from : "—"}</td>
                    <td className="font-semibold text-ink-700">{range.from ? "Balance brought forward" : "Opening balance"}</td>
                    <td /><td />
                    <td className="num pr-5 text-right font-bold">{money(ledger.opening, cur)}</td>
                  </tr>
                  {ledger.rows.map((r) => {
                    const rev = r.status === "reversed";
                    return (
                      <tr key={r.id} className={clsx("group relative hover:bg-ink-50/60", rev && "text-ink-400")}>
                        <td className="py-3 pl-5 align-top whitespace-nowrap">
                          <Link href={`/ledger/${r.id}`} className="after:absolute after:inset-0"><span className="block text-[13px] font-semibold text-ink-700">{dateTime(r.txn_at, false)}</span></Link>
                          <span className="text-xs text-ink-400">{dateTime(r.txn_at).split(", ").pop()}</span>
                        </td>
                        <td className="py-3 align-top">
                          <span className={clsx("font-medium", rev ? "line-through" : "text-ink-800")}>{r.description || (r.kind === "payment" ? `Payment · ${methodLabel(r.method)}` : isC ? "Udhar" : "Purchase")}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-400">
                            {r.ref_no}
                            {r.kind === "payment" && r.description && <>· {methodLabel(r.method)}</>}
                            {r.attachment && <Paperclip className="h-3 w-3" />}
                            {rev && <Badge tone="saffron">Cancelled</Badge>}
                            {r.updated_at !== r.created_at && !rev && <Badge>Edited</Badge>}
                          </span>
                        </td>
                        <td className={clsx("num py-3 text-right align-top font-bold", !rev && "text-udhar-600", rev && "line-through")}>{r.kind === "credit" ? money(r.amount, cur) : ""}</td>
                        <td className={clsx("num py-3 text-right align-top font-bold", !rev && "text-jama-600", rev && "line-through")}>{r.kind === "payment" ? money(r.amount, cur) : ""}</td>
                        <td className="num py-3 pr-5 text-right align-top font-bold text-ink-800">{money(r.running, cur)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-ink-200">
                    <td className="py-3 pl-5" colSpan={4}><span className="font-bold">Closing balance</span></td>
                    <td className="num py-3 pr-5 text-right"><BalanceText paisa={ledger.closing} currency={cur} type={type} /></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Notes" action={<Link href={`/${type}s/${party.id}/edit`} className="text-[13px] font-semibold text-ink-600 hover:text-ink-900">Edit</Link>} />
            <p className="flex gap-2 px-5 pb-5 text-sm text-ink-600"><StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" /> {party.notes || "No notes yet."}</p>
          </Card>
          <Card>
            <CardHeader title="Reminders sent" />
            {reminders.length ? (
              <ul className="space-y-3 px-5 pb-5">
                {reminders.map((r) => (
                  <li key={r.id} className="flex gap-2.5 text-sm">
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                    <span><span className="font-semibold capitalize">{r.channel}</span> <span className="text-xs text-ink-400">· {dateTime(r.created_at)}</span><span className="mt-0.5 line-clamp-2 block text-xs text-ink-500">{r.message}</span></span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 pb-5 text-sm text-ink-500">None yet. Use “Remind” to send one on WhatsApp or SMS.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
