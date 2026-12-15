"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Bell, Share2, Download, Pencil, Archive, ArchiveRestore, Trash2, Printer, FileText, FileSpreadsheet, Copy, Check, MessageCircle, MessageSquareText, ChevronDown } from "lucide-react";
import { TxnDialog, type TxnIntent } from "@/components/ledger/txn-dialog";
import { archivePartyAction, deletePartyAction, logReminderAction } from "@/app/actions/ledger";
import { reminderText, shareText, waNumber } from "@/lib/share";
import { hasDevanagari, statementCsv, statementPdf, type StatementInput } from "@/lib/pdf";
import { Button, Textarea, btn, clsx } from "@/components/ui";
import { Modal } from "@/components/ui/client";

type P = { id: number; name: string; type: "customer" | "supplier"; phone: string | null; balance: number; share_token: string; archived: boolean; txn_count: number };
type B = { name: string; currency: string; language: string; address: string | null; gstin: string | null };

function useCopy() {
  const [done, setDone] = useState(false);
  return { done, copy: async (s: string) => { await navigator.clipboard.writeText(s); setDone(true); setTimeout(() => setDone(false), 1500); } };
}

export function PartyActions({ party, business, ledger, range }: { party: P; business: B; ledger: Omit<StatementInput, "business" | "party" | "range">; range: { from?: string; to?: string } }) {
  const [intent, setIntent] = useState<TxnIntent | null>(null);
  const [modal, setModal] = useState<null | "remind" | "share" | "delete">(null);
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!exportOpen) return;
    const h = (e: MouseEvent) => {
      if (!exportRef.current?.contains(e.target as Node)) setExportOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [exportOpen]);

  const isC = party.type === "customer";
  const option = { id: party.id, name: party.name, type: party.type, phone: party.phone };
  // Only read inside dialogs, which render on the client.
  const link = typeof window === "undefined" ? `/l/${party.share_token}` : `${window.location.origin}/l/${party.share_token}`;
  const base = `/${party.type}s/${party.id}`;
  const qs = new URLSearchParams(Object.entries(range).filter(([, v]) => v) as [string, string][]).toString();
  const stmt: StatementInput = { business, party: { name: party.name, phone: party.phone, type: party.type }, range, ...ledger };

  function pdf() {
    setExportOpen(false);
    if (hasDevanagari(party.name, business.name, ...ledger.rows.map((r) => r.description))) {
      // jsPDF's built-in fonts can't draw Devanagari; the print view can.
      window.open(`${base}/statement?${qs}${qs ? "&" : ""}print=1`, "_blank");
      return;
    }
    statementPdf(stmt);
  }

  return (
    <>
      <div className="no-print flex flex-wrap items-center gap-2">
        <Button variant="udhar" size="lg" onClick={() => setIntent({ kind: "credit", partyType: party.type, party: option })}>
          <ArrowUpRight className="h-5 w-5" /> {isC ? "Give Udhar" : "Purchase on credit"}
        </Button>
        <Button variant="jama" size="lg" onClick={() => setIntent({ kind: "payment", partyType: party.type, party: option })}>
          <ArrowDownLeft className="h-5 w-5" /> {isC ? "Receive Payment" : "Make Payment"}
        </Button>
        <div className="mx-1 hidden h-8 w-px bg-ink-200 sm:block" />
        {isC && <Button variant="outline" onClick={() => setModal("remind")} disabled={party.balance <= 0} title={party.balance <= 0 ? "Nothing is due" : undefined}><Bell className="h-4 w-4" /> Remind</Button>}
        <Button variant="outline" onClick={() => setModal("share")}><Share2 className="h-4 w-4" /> Share ledger</Button>
        <div ref={exportRef} className="relative">
          <Button variant="outline" onClick={() => setExportOpen(!exportOpen)}><Download className="h-4 w-4" /> Statement <ChevronDown className="h-3.5 w-3.5" /></Button>
          {exportOpen && (
            <div className="absolute left-0 top-full z-30 mt-2 w-56 animate-pop rounded-2xl border border-ink-100 bg-white p-1.5 shadow-[var(--shadow-lift)]">
              <button onClick={pdf} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-ink-50"><FileText className="h-4 w-4 text-udhar-600" /> Download PDF</button>
              <button onClick={() => (setExportOpen(false), statementCsv(stmt))} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-ink-50"><FileSpreadsheet className="h-4 w-4 text-jama-600" /> Download CSV (Excel)</button>
              <a href={`${base}/statement?${qs}${qs ? "&" : ""}print=1`} target="_blank" className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-ink-50"><Printer className="h-4 w-4 text-ink-600" /> Print ledger</a>
            </div>
          )}
        </div>
        <Link href={`${base}/edit`} className={btn("ghost")}><Pencil className="h-4 w-4" /> Edit</Link>
        <form action={archivePartyAction}>
          <input type="hidden" name="id" value={party.id} />
          <input type="hidden" name="archive" value={party.archived ? "0" : "1"} />
          <button className={btn("ghost")}>{party.archived ? <><ArchiveRestore className="h-4 w-4" /> Restore</> : <><Archive className="h-4 w-4" /> Archive</>}</button>
        </form>
        {party.txn_count === 0 && <Button variant="ghost" className="text-udhar-600" onClick={() => setModal("delete")}><Trash2 className="h-4 w-4" /> Delete</Button>}
      </div>

      <TxnDialog intent={intent} parties={[option]} onClose={() => setIntent(null)} currency={business.currency} />

      <Modal open={modal === "remind"} onClose={() => setModal(null)} title={`Remind ${party.name}`} subtitle="Edit the message, then send it from your phone or WhatsApp.">
        {modal === "remind" && <RemindBody party={party} business={business} link={link} onSent={() => setModal(null)} />}
      </Modal>

      <Modal open={modal === "share"} onClose={() => setModal(null)} title="Share ledger" subtitle={`Anyone with this link can view ${party.name}'s statement. They can't change anything.`}>
        {modal === "share" && <ShareBody party={party} business={business} link={link} />}
      </Modal>

      <Modal open={modal === "delete"} onClose={() => setModal(null)} title={`Delete ${party.name}?`} subtitle="They have no entries, so nothing financial is lost. This can't be undone.">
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
      <div className="inline-flex rounded-full bg-ink-50 p-0.5 text-[13px] font-semibold">
        {[["en", "English"], ["ne", "नेपाली"]].map(([k, l]) => <button key={k} type="button" onClick={() => setLang(k)} className={clsx("rounded-full px-3 py-1", lang === k ? "bg-white shadow-sm" : "text-ink-500")}>{l}</button>)}
      </div>
      <Textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={5} />
      {!party.phone && <p className="text-xs font-medium text-udhar-600">Add a mobile number to send directly. You can still copy the message.</p>}
      <div className="grid grid-cols-3 gap-2">
        <Button variant="jama" disabled={!wa} onClick={() => send("whatsapp", `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`)}><MessageCircle className="h-4 w-4" /> WhatsApp</Button>
        <Button variant="outline" disabled={!party.phone} onClick={() => send("sms", `sms:${party.phone}?body=${encodeURIComponent(msg)}`)}><MessageSquareText className="h-4 w-4" /> SMS</Button>
        <Button variant="outline" onClick={() => send("copied")}>{done ? <Check className="h-4 w-4 text-jama-600" /> : <Copy className="h-4 w-4" />} {done ? "Copied" : "Copy"}</Button>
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
      <div className="flex items-center gap-2 rounded-xl border border-ink-200 bg-ink-50 p-1.5 pl-3">
        <span className="flex-1 truncate font-mono text-[13px] text-ink-700">{link}</span>
        <Button size="sm" variant="outline" onClick={() => copy(link)}>{done ? <Check className="h-4 w-4 text-jama-600" /> : <Copy className="h-4 w-4" />} {done ? "Copied" : "Copy"}</Button>
      </div>
      <p className="text-xs text-ink-500">The link works for people who can reach this computer (same Wi-Fi, or once you host Smart Khata online).</p>
      <div className="grid grid-cols-2 gap-2">
        <a className={btn("jama")} target="_blank" href={wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`}><MessageCircle className="h-4 w-4" /> Send on WhatsApp</a>
        <a className={btn("outline")} target="_blank" href={link}>Preview</a>
      </div>
    </div>
  );
}
