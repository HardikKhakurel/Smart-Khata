"use client";

import Link from "next/link";
import { ReceiptText, Truck, UserPlus } from "lucide-react";
import { useShop } from "@/components/shell/shop";
import { btn } from "@/components/ui";

/** The two entries a shop makes all day, then the occasional ones. */
export function WriteButtons() {
  const { t, openEntry, openExpense } = useShop();
  const minor = btn("ghost", "md", "px-3");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button onClick={() => openEntry({ kind: "credit", partyType: "customer" })} className={btn("udhar", "md", "flex-1 sm:flex-none")}>{t("Give Udhar")}</button>
      <button onClick={() => openEntry({ kind: "payment", partyType: "customer" })} className={btn("jama", "md", "flex-1 sm:flex-none")}>{t("Receive Payment")}</button>
      <span className="flex flex-wrap sm:ml-auto">
        <button onClick={openExpense} className={minor}><ReceiptText className="h-4 w-4" /> {t("Expense")}</button>
        <Link href="/customers/new" className={minor}><UserPlus className="h-4 w-4" /> {t("Customer")}</Link>
        <Link href="/suppliers/new" className={minor}><Truck className="h-4 w-4" /> {t("Supplier")}</Link>
      </span>
    </div>
  );
}
