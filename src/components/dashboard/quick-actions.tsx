"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, FileText, PackagePlus, Receipt, Truck, UserPlus } from "lucide-react";
import { TxnDialog, type PartyOption, type TxnIntent } from "@/components/ledger/txn-dialog";
import { ExpenseDialog } from "@/components/ledger/expense-dialog";
import { clsx } from "@/components/ui";

export function QuickActions({ parties, currency, labels }: { parties: PartyOption[]; currency: string; labels: Record<string, string> }) {
  const [intent, setIntent] = useState<TxnIntent | null>(null);
  const [expense, setExpense] = useState(false);
  const L = (k: string) => labels[k] ?? k;
  const tile = "group flex flex-col items-start gap-3 rounded-2xl border border-ink-100 bg-white p-4 text-left shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]";
  const icon = "flex h-10 w-10 items-center justify-center rounded-xl transition group-hover:scale-105";
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        <button onClick={() => setIntent({ kind: "credit", partyType: "customer" })} className={tile}>
          <span className={clsx(icon, "bg-udhar-100 text-udhar-600")}><ArrowUpRight className="h-5 w-5" /></span>
          <span className="text-sm font-bold">{L("Give Udhar")}</span>
        </button>
        <button onClick={() => setIntent({ kind: "payment", partyType: "customer" })} className={tile}>
          <span className={clsx(icon, "bg-jama-100 text-jama-600")}><ArrowDownLeft className="h-5 w-5" /></span>
          <span className="text-sm font-bold">{L("Receive Payment")}</span>
        </button>
        <Link href="/customers/new" className={tile}>
          <span className={clsx(icon, "bg-ink-100 text-ink-700")}><UserPlus className="h-5 w-5" /></span>
          <span className="text-sm font-bold">{L("Add Customer")}</span>
        </Link>
        <Link href="/suppliers/new" className={tile}>
          <span className={clsx(icon, "bg-ink-100 text-ink-700")}><Truck className="h-5 w-5" /></span>
          <span className="text-sm font-bold">{L("Add Supplier")}</span>
        </Link>
        <button onClick={() => setExpense(true)} className={tile}>
          <span className={clsx(icon, "bg-saffron-100 text-[#a86a12]")}><Receipt className="h-5 w-5" /></span>
          <span className="text-sm font-bold">{L("Add Expense")}</span>
        </button>
        <div className={clsx(tile, "cursor-default opacity-60 hover:translate-y-0 hover:shadow-[var(--shadow-card)]")} title="Billing arrives with the next part of the spec">
          <span className={clsx(icon, "bg-ink-50 text-ink-500")}><FileText className="h-5 w-5" /></span>
          <span className="text-sm font-bold">{L("Create Bill")} <span className="block text-[11px] font-semibold text-ink-400">Coming next</span></span>
        </div>
        <div className={clsx(tile, "cursor-default opacity-60 hover:translate-y-0 hover:shadow-[var(--shadow-card)]")} title="Inventory arrives with the next part of the spec">
          <span className={clsx(icon, "bg-ink-50 text-ink-500")}><PackagePlus className="h-5 w-5" /></span>
          <span className="text-sm font-bold">{L("Add Product")} <span className="block text-[11px] font-semibold text-ink-400">Coming next</span></span>
        </div>
      </div>
      <TxnDialog intent={intent} parties={parties} onClose={() => setIntent(null)} currency={currency} />
      <ExpenseDialog open={expense} onClose={() => setExpense(false)} />
    </>
  );
}
