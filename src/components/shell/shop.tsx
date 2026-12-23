"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { undoEntryAction } from "@/app/actions/ledger";
import { Modal } from "@/components/ui/client";
import { clsx } from "@/components/ui";
import { money } from "@/lib/format";
import { t as translate } from "@/lib/i18n";
import { TxnDialog, type TxnIntent } from "@/components/ledger/txn-dialog";
import { ExpenseDialog } from "@/components/ledger/expense-dialog";
import { QuickEntry } from "@/components/ledger/quick-entry";
import { WriteButtons } from "@/components/ledger/write-buttons";

export type ShopParty = { id: number; name: string; type: "customer" | "supplier"; phone: string | null; code: string; balance: number; last_txn_at: string | null; created_at: string; archived: boolean };
export type SavedEntry = { id: number; partyId: number; partyName: string; partyType: "customer" | "supplier"; kind: "credit" | "payment"; amount: number; balance: number };
type Toast = { id: number; text: ReactNode; tone: "ink" | "error"; undo?: () => void };

type Shop = {
  parties: ShopParty[];
  currency: string;
  t: (key: string) => string;
  today: string;
  lastSaved: number | null;
  openEntry: (i: TxnIntent) => void;
  openExpense: () => void;
  openQuick: () => void;
  saved: (e: SavedEntry) => void;
  notify: (text: ReactNode, tone?: Toast["tone"], undo?: () => void) => void;
};

const Ctx = createContext<Shop | null>(null);
export function useShop() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useShop needs ShopProvider");
  return s;
}

/** "Ram now owes Rs. 2,350", said the way a shopkeeper would. */
export function balanceSentence(name: string, type: "customer" | "supplier", bal: number, currency: string) {
  const amt = money(Math.abs(bal), currency);
  if (bal === 0) return `${name} is all settled`;
  if (type === "customer") return bal > 0 ? `${name} now owes ${amt}` : `${name} has ${amt} in advance`;
  return bal > 0 ? `You now owe ${name} ${amt}` : `${name} holds ${amt} of yours in advance`;
}

/** Everything the signed-in screens share: the people in the khata, the entry forms, and the Saved / Undo message. */
export function ShopProvider({ parties, currency, lang, today, children }: { parties: ShopParty[]; currency: string; lang: string; today: string; children: ReactNode }) {
  const router = useRouter();
  const inKhata = /^\/(customers|suppliers)\/\d+$/.test(usePathname());
  const [intent, setIntent] = useState<TxnIntent | null>(null);
  const [expense, setExpense] = useState(false);
  const [quick, setQuick] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [lastSaved, setLastSaved] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = useCallback<Shop["notify"]>((text, tone = "ink", undo) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), text, tone, undo });
    timer.current = setTimeout(() => setToast(null), undo ? 7000 : 4000);
  }, []);

  const saved = useCallback<Shop["saved"]>((e) => {
    setLastSaved(e.id);
    navigator.vibrate?.(12);
    router.refresh();
    notify(<><b className="font-semibold">Saved.</b> {balanceSentence(e.partyName, e.partyType, e.balance, currency)}</>, "ink", async () => {
      setToast(null);
      const r = await undoEntryAction(e.id).catch(() => ({ error: "Couldn't undo. Open the entry to cancel it." }));
      router.refresh();
      if ("error" in r) notify(r.error, "error");
      else notify("Undone. The entry stays in the khata, struck through.");
    });
  }, [router, notify, currency]);

  // "/" starts writing from anywhere: the box on this page if there is one, otherwise the pop-up.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      const box = [...document.querySelectorAll<HTMLInputElement>("[data-write]")].find((n) => n.offsetParent !== null);
      if (box) box.focus();
      else setQuick(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const shop = useMemo<Shop>(() => ({
    parties, currency, today, lastSaved, saved, notify,
    t: (k) => translate(lang, k),
    openEntry: (i) => { setQuick(false); setIntent(i); },
    openExpense: () => { setQuick(false); setExpense(true); },
    openQuick: () => setQuick(true),
  }), [parties, currency, lang, today, lastSaved, saved, notify]);

  return (
    <Ctx value={shop}>
      {children}
      <Modal open={quick} onClose={() => setQuick(false)} title="Write in the khata">
        {quick && <div className="space-y-4"><QuickEntry autoFocus onSaved={() => setQuick(false)} /><WriteButtons /></div>}
      </Modal>
      <TxnDialog intent={intent} onClose={() => setIntent(null)} />
      <ExpenseDialog open={expense} onClose={() => setExpense(false)} />
      <div aria-live="polite" className={clsx("no-print pointer-events-none fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex justify-center lg:bottom-24 lg:left-24", inKhata && "bottom-[calc(8.5rem+env(safe-area-inset-bottom))]! sm:bottom-24!")}>
        {toast && (
          <div key={toast.id} className={clsx("toast pointer-events-auto flex max-w-lg items-center gap-4 rounded-lg py-3 pr-4 pl-4 text-white shadow-[var(--shadow-float)]", toast.tone === "error" ? "bg-udhar-700" : "bg-ink-900")}>
            <span>{toast.text}</span>
            {toast.undo && <button onClick={toast.undo} className="-my-1 rounded-md px-2.5 py-1 font-semibold text-[#b9c6ff] hover:bg-white/10">Undo</button>}
          </div>
        )}
      </div>
    </Ctx>
  );
}

/** A ledger row that writes itself onto the page when it is the entry you just saved. */
export function EntryRow({ id, className, children }: { id: number; className?: string; children: ReactNode }) {
  const { lastSaved } = useShop();
  return <tr className={clsx("row", className, lastSaved === id && "just-written")}>{children}</tr>;
}
