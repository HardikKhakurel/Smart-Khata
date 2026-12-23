"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Archive, ArchiveRestore, Bell, Check, Copy, Download, FileSpreadsheet, FileText, MessageCircle, MessageSquareText, MoreHorizontal, Pencil, Printer, Share2, Trash2 } from "lucide-react";
import { archivePartyAction, deletePartyAction, logReminderAction } from "@/app/actions/ledger";
import { reminderText, shareText, waNumber } from "@/lib/share";
import { hasDevanagari, statementCsv, statementPdf, type StatementInput } from "@/lib/pdf";
import { Button, Textarea, btn, clsx } from "@/components/ui";
import { Modal, Segmented, menuCls, menuItem, useDismiss } from "@/components/ui/client";

type P = { id: number; name: string; type: "customer" | "supplier"; phone: string | null; balance: number; share_token: string; archived: boolean; txn_count: number };
type B = { name: string; currency: string; language: string; address: string | null; gstin: string | null };

function useCopy() {
  const [done, setDone] = useState(false);
  return { done, copy: async (s: string) => { await navigator.clipboard.writeText(s); setDone(true); setTimeout(() => setDone(false), 1500); } };
}

export function PartyActions({ party, business, ledger, range }: { party: P; business: B; ledger: Omit<StatementInput, "business" | "party" | "range">; range: { from?: string; to?: string } }) {
  const [modal, setModal] = useState<null | "remind" | "share" | "delete">(null);
  const [menu, setMenu] = useState<null | "export" | "more">(null);
  const close = useCallback(() => setMenu(null), []);
  const ref = useDismiss(menu !== null, close);

  const isC = party.type === "customer";
  // Only read inside dialogs, which render on the client.
  const link = typeof window === "undefined" ? `/l/${party.share_token}` : `${window.location.origin}/l/${party.share_token}`;
  const base = `/${party.type}s/${party.id}`;
  const qs = new URLSearchParams(Object.entries(range).filter(([, v]) => v) as [string, string][]).toString();
  const stmt: StatementInput = { business, party: { name: party.name, phone: party.phone, type: party.type }, range, ...ledger };

  function pdf() {
    close();
    if (hasDevanagari(party.name, business.name, ...ledger.rows.map((r) => r.description))) {
      // jsPDF's built-in fonts can't draw Devanagari; the print view can.
      window.open(`${base}/statement?${qs}${qs ? "&" : ""}print=1`, "_blank");
      return;
    }
    statementPdf(stmt);
  }

  const act = "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[15px] font-medium text-ink-700 transition-colors hover:bg-ink-50 hover:text-ink-900 disabled:opacity-40 disabled:pointer-events-none";
  return (
    <>
      <div className="no-print flex items-center px-2 py-1.5 sm:px-3">
        {isC && <button className={act} onClick={() => setModal("remind")} disabled={party.balance <= 0}><Bell className="h-4 w-4" /> Remind</button>}
        <button className={act} onClick={() => setModal("share")}><Share2 className="h-4 w-4" /> Share</button>
        <div ref={ref} className="contents">
          <div className="relative">
            <button className={act} aria-expanded={menu === "export"} onClick={() => setMenu(menu === "export" ? null : "export")}><Download className="h-4 w-4" /> Statement</button>
            {menu === "export" && (
              <div className={clsx(menuCls, "top-full left-0 mt-1")} style={{ "--origin": "top left" } as React.CSSProperties}>
                <button onClick={pdf} className={menuItem}><FileText /> Download PDF</button>
                <button onClick={() => (close(), statementCsv(stmt))} className={menuItem}><FileSpreadsheet /> Download for Excel</button>
                <a href={`${base}/statement?${qs}${qs ? "&" : ""}print=1`} target="_blank" onClick={close} className={menuItem}><Printer /> Print</a>
              </div>
            )}
          </div>
          <div className="relative ml-auto">
            <button className={act} aria-expanded={menu === "more"} aria-label="More" onClick={() => setMenu(menu === "more" ? null : "more")}><MoreHorizontal className="h-5 w-5" /></button>
            {menu === "more" && (
              <div className={clsx(menuCls, "top-full right-0 mt-1")}>
                <Link href={`${base}/edit`} className={menuItem}><Pencil /> Edit details</Link>
                <form action={archivePartyAction} onSubmit={close}>
                  <input type="hidden" name="id" value={party.id} />
                  <input type="hidden" name="archive" value={party.archived ? "0" : "1"} />
                  <button className={menuItem}>{party.archived ? <><ArchiveRestore /> Bring back from archive</> : <><Archive /> Archive</>}</button>
                </form>
                {party.txn_count === 0 && <button className={menuItem} onClick={() => (close(), setModal("delete"))}><Trash2 /> Delete</button>}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal open={modal === "remind"} onClose={() => setModal(null)} title={`Remind ${party.name}`} note="Edit the message, then send it from your phone or WhatsApp.">
        {modal === "remind" && <RemindBody party={party} business={business} link={link} onSent={() => setModal(null)} />}
      </Modal>

      <Modal open={modal === "share"} onClose={() => setModal(null)} title="Share ledger" note={`Anyone with this link can view ${party.name}'s statement. They can't change anything.`}>
        {modal === "share" && <ShareBody party={party} business={business} link={link} />}
      </Modal>

      <Modal open={modal === "delete"} onClose={() => setModal(null)} title={`Delete ${party.name}?`} note="They have no entries, so nothing financial is lost. This can't be undone.">
        <form action={deletePartyAction} className="flex justify-end gap-2">
          <input type="hidden" name="id" value={party.id} />
          <Button type="button" variant="ghost" onClick={() => setModal(null)}>Keep</Button>
          <Button variant="udhar">Delete permanently</Button>
        </form>
      </Modal>
    </>
  );
}

function RemindBody({ party, business, link, onSent }: { party: P; business: B; link: string; onSent: () => void }) {
  const make = (l: string) => reminderText({ name: party.name, balance: party.balance, currency: business.currency, business: business.name, link, lang: l });
  const [lang, setLangState] = useState(business.language === "ne" ? "ne" : "en");
  const [msg, setMsg] = useState(() => make(lang));
  const setLang = (l: string) => (setLangState(l), setMsg(make(l)));
  const wa = waNumber(party.phone, business.currency);
  const { done, copy } = useCopy();
  const send = async (channel: string, url?: string) => {
    if (url) window.open(url, "_blank");
    else await copy(msg);
    await logReminderAction(party.id, channel, msg);
    if (url) onSent();
  };
  return (
    <div className="space-y-4">
      <Segmented label="Language" value={lang} onChange={setLang} options={[{ value: "en", label: "English" }, { value: "ne", label: "नेपाली" }]} />
      <Textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={5} />
      {!party.phone && <p className="text-[15px] text-ink-600">Add a mobile number to send directly. You can still copy the message.</p>}
      <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
        <Button variant="jama" disabled={!wa} onClick={() => send("whatsapp", `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`)}><MessageCircle className="h-4 w-4" /> WhatsApp</Button>
        <Button variant="outline" disabled={!party.phone} onClick={() => send("sms", `sms:${party.phone}?body=${encodeURIComponent(msg)}`)}><MessageSquareText className="h-4 w-4" /> SMS</Button>
        <Button variant="outline" onClick={() => send("copied")}>{done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {done ? "Copied" : "Copy"}</Button>
      </div>
    </div>
  );
}

function ShareBody({ party, business, link }: { party: P; business: B; link: string }) {
  const { done, copy } = useCopy();
  const text = shareText({ name: party.name, balance: party.balance, currency: business.currency, business: business.name, type: party.type, link });
  const wa = waNumber(party.phone, business.currency);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-ink-300 bg-ink-50 p-1.5 pl-3">
        <span className="flex-1 truncate text-[15px] text-ink-700">{link}</span>
        <Button size="sm" variant="outline" onClick={() => copy(link)}>{done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {done ? "Copied" : "Copy"}</Button>
      </div>
            <div className="grid grid-cols-[1fr_auto] gap-2">
        <a className={btn("jama")} target="_blank" href={wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`}><MessageCircle className="h-4 w-4" /> Send on WhatsApp</a>
        <a className={btn("outline")} target="_blank" href={link}>Preview</a>
      </div>
    </div>
  );
}
