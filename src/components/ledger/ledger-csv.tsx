"use client";

import { FileSpreadsheet } from "lucide-react";
import { methodLabel } from "@/lib/format";
import { btn } from "@/components/ui";

type Row = { txn_at: string; ref_no: string; party: string; party_type: string; kind: string; amount: number; method: string | null; description: string | null; status: string };

export function LedgerCsvButton({ rows }: { rows: Row[] }) {
  const download = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      ["Date", "Reference", "Party", "Party type", "Entry", "Amount", "Method", "Description", "Status"].map(esc).join(","),
      ...rows.map((r) => [r.txn_at, r.ref_no, r.party, r.party_type, r.kind === "credit" ? "udhar/purchase" : "payment", (r.amount / 100).toFixed(2), r.kind === "payment" ? methodLabel(r.method) : "", r.description ?? "", r.status].map(esc).join(",")),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    a.download = `smart-khata-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  return <button onClick={download} disabled={!rows.length} className={btn("outline")}><FileSpreadsheet className="h-4 w-4" /> Excel (CSV)</button>;
}
