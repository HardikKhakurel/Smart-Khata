import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Paperclip, Phone } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { getParty, ledgerFor, remindersFor, type PartyType } from "@/lib/ledger";
import { dateTime, methodLabel, money, relativeDay, shortDate, todayLocal } from "@/lib/format";
import { Tag, balanceTone, clsx, inputCls, linkCls, plain } from "@/components/ui";
import { Amount } from "@/components/ui/client";
import { EntryRow } from "@/components/shell/shop";
import { entryTitle } from "@/components/ledger/labels";
import { PartyActions } from "./party-actions";
import { KhataComposer } from "./khata-composer";
import { DetailsDrawer, KhataScroll } from "./khata-body";

export async function PartyDetailPage({ type, id, sp }: { type: PartyType; id: number; sp: { from?: string; to?: string } }) {
  const { business } = await requireBusiness();
  const party = await getParty(business.id, id);
  if (!party || party.type !== type) notFound();
  const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const range = { from: valid(sp.from), to: valid(sp.to) };
  const [ledger, reminders] = await Promise.all([ledgerFor(party, range), remindersFor(party.id)]);
  const cur = business.currency;
  const isC = type === "customer";
  const today = todayLocal();
  const filtered = !!(range.from || range.to);
  const word = party.balance === 0 ? "All settled" : isC ? (party.balance > 0 ? "You will get" : "Advance with you") : party.balance > 0 ? "You will give" : "Advance paid";
  const year = today.slice(0, 4);
  const day = (s: string) => (s.startsWith(year) ? shortDate(s) : dateTime(s, false));

  const details = (
    <div className="space-y-6">
      <dl className="space-y-1.5">
        {[
          ["Opening balance", plain(party.opening_balance, cur), ""],
          [isC ? "Total udhar" : "Total bought", plain(party.total_credit, cur), "text-udhar-600"],
          [isC ? "Total jama" : "Total paid", plain(party.total_paid, cur), "text-jama-600"],
          ["Last entry", relativeDay(party.last_txn_at, today), ""],
          ["ID", party.code, ""],
          ...(party.address ? [["Address", party.address, ""]] : []),
          ...(party.email ? [["Email", party.email, ""]] : []),
        ].map(([k, v, tone]) => (
          <div key={k} className="flex items-baseline justify-between gap-4"><dt className="shrink-0 text-[15px] text-ink-600">{k}</dt><dd className={clsx("num text-right font-medium break-words", tone)}>{v}</dd></div>
        ))}
      </dl>
      <div>
        <h2 className="flex items-baseline justify-between font-semibold">Notes <Link href={`/${type}s/${party.id}/edit`} className={clsx(linkCls, "text-[15px]")}>Edit</Link></h2>
        <p className="mt-0.5 text-ink-700">{party.notes || "Nothing noted."}</p>
      </div>
      <form>
        <h2 className="font-semibold">Show only some dates</h2>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <input type="date" name="from" defaultValue={range.from} className={clsx(inputCls, "h-10! px-2! text-[15px]!")} aria-label="From date" />
          <input type="date" name="to" defaultValue={range.to} className={clsx(inputCls, "h-10! px-2! text-[15px]!")} aria-label="To date" />
        </div>
        <div className="mt-2 flex gap-4"><button className={linkCls}>Show these dates</button>{filtered && <Link href={`/${type}s/${party.id}`} className={linkCls}>Show all</Link>}</div>
      </form>
      {isC && (
        <div>
          <h2 className="font-semibold">Reminders sent</h2>
          {reminders.length ? (
            <ul className="mt-1 space-y-2">
              {reminders.map((r) => <li key={r.id}><span className="capitalize">{r.channel === "sms" ? "SMS" : r.channel}</span> <span className="text-[15px] text-ink-500">{dateTime(r.created_at)}</span></li>)}
            </ul>
          ) : <p className="mt-0.5 text-ink-700">None yet.</p>}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-dvh bg-white">
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-ink-200">
          <div className="flex items-start gap-1 px-2 pt-3 sm:px-5 lg:pt-5">
            <Link href={`/${type}s`} transitionTypes={["go-back"]} aria-label={`Back to ${type}s`} className="-mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-ink-700 lg:hidden"><ChevronLeft className="h-6 w-6" /></Link>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[24px] leading-tight font-semibold sm:text-[28px]">{party.name}</h1>
              <p className="flex flex-wrap items-center gap-x-2 text-[15px] text-ink-600">
                {party.phone ? <a href={`tel:${party.phone}`} className="num inline-flex items-center gap-1.5 hover:text-ink-900"><Phone className="h-3.5 w-3.5" />{party.phone}</a> : <Link href={`/${type}s/${party.id}/edit`} className={linkCls}>Add a mobile number</Link>}
                {party.archived_at && <Tag tone="saffron">Archived</Tag>}
              </p>
            </div>
            <div className="shrink-0 pr-2 text-right sm:pr-0">
              <Amount value={Math.abs(party.balance)} currency={cur} className={clsx("block text-[24px] leading-tight font-semibold sm:text-[30px]", balanceTone(party.balance))} />
              <p className="text-[15px] text-ink-600">{word}</p>
            </div>
          </div>
          <PartyActions
            party={{ id: party.id, name: party.name, type, phone: party.phone, balance: party.balance, share_token: party.share_token, archived: !!party.archived_at, txn_count: party.txn_count }}
            business={{ name: business.name, currency: cur, language: business.language, address: business.address, gstin: business.gstin }}
            ledger={{ opening: ledger.opening, closing: ledger.closing, rows: ledger.rows.map((r) => ({ txn_at: r.txn_at, ref_no: r.ref_no, description: r.description, method: r.method, kind: r.kind, amount: r.amount, status: r.status, running: r.running })) }}
            range={range}
          />
          <DetailsDrawer>{details}</DetailsDrawer>
        </header>

        <KhataScroll count={ledger.rows.length}>
          <table className="ledger">
            <thead className="sticky top-0 z-10">
              <tr><th className="edge w-20 sm:w-28">Date</th><th>{isC ? "What for" : "Details"}</th><th className="r">{isC ? "Udhar" : "Bought"}</th><th className="r">{isC ? "Jama" : "Paid"}</th><th className="r hidden sm:table-cell">Balance</th></tr>
            </thead>
            <tbody>
              <tr>
                <td className="edge num text-[15px] text-ink-500">{range.from ? day(range.from) : ""}</td>
                <td className="text-ink-600">{range.from ? "Brought forward" : "Opening balance"}<span className="num block text-sm text-ink-500 sm:hidden">Balance {plain(ledger.opening, cur)}</span></td>
                <td /><td /><td className="num r hidden sm:table-cell">{plain(ledger.opening, cur)}</td>
              </tr>
              {ledger.rows.map((r) => {
                const rev = r.status === "reversed";
                return (
                  <EntryRow key={r.id} id={r.id} className={clsx(rev && "text-ink-500")}>
                    <td className="edge whitespace-nowrap">
                      <Link href={`/ledger/${r.id}`} className="num block text-[15px] text-ink-600 after:absolute after:inset-0" title={`${r.ref_no}, ${dateTime(r.txn_at)}`}>{day(r.txn_at)}</Link>
                    </td>
                    <td className="max-w-0 w-full">
                      <span className={clsx("block truncate text-[17px]", rev && "line-through")}>{entryTitle(r, type, methodLabel)}</span>
                      {(rev || r.updated_at !== r.created_at || r.attachment || (r.kind === "payment" && r.description)) && (
                        <span className="flex flex-wrap items-center gap-1.5 text-sm text-ink-500">
                          {r.kind === "payment" && r.description && <span>{methodLabel(r.method)}</span>}
                          {r.attachment && <Paperclip className="h-3.5 w-3.5" aria-label="Has a bill photo" />}
                          {rev ? <Tag tone="saffron">Cancelled</Tag> : r.updated_at !== r.created_at && <Tag>Edited</Tag>}
                        </span>
                      )}
                      <span className="num block text-sm text-ink-500 sm:hidden">Balance {plain(r.running, cur)}</span>
                    </td>
                    <td className={clsx("num r text-[17px] font-semibold", rev ? "line-through" : "text-udhar-600")}><span>{r.kind === "credit" ? plain(r.amount, cur) : ""}</span></td>
                    <td className={clsx("num r text-[17px] font-semibold", rev ? "line-through" : "text-jama-600")}><span>{r.kind === "payment" ? plain(r.amount, cur) : ""}</span></td>
                    <td className="num r hidden text-[17px] sm:table-cell"><span>{plain(r.running, cur)}</span></td>
                  </EntryRow>
                );
              })}
            </tbody>
          </table>
          {!ledger.rows.length && <p className="border-t border-rule px-5 py-6 text-ink-600">{filtered ? "No entries in these dates." : isC ? "A clean page. Write the first entry below, like “500 chini”." : "A clean page. Write what you bought or paid below."}</p>}
          {filtered && <p className="border-t border-rule px-5 py-3 text-ink-600">Closing balance for these dates: <b className="num font-semibold text-ink-900">{money(ledger.closing, cur)}</b></p>}
        </KhataScroll>
        <KhataComposer key={party.id} party={{ id: party.id, type, balance: party.balance }} />
      </div>
      <aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-ink-200 bg-canvas px-5 py-6 xl:block">{details}</aside>
    </div>
  );
}
