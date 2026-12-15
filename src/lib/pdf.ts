// Client-side PDF statements with jsPDF. Built-in PDF fonts cannot draw Devanagari,
// so callers check hasDevanagari() and fall back to the browser's "Save as PDF".
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { dateTime, methodLabel } from "./format";

export const hasDevanagari = (...s: (string | null | undefined)[]) => s.some((x) => x && /[ऀ-ॿ]/.test(x));

const amt = (paisa: number) => {
  const v = Math.abs(paisa) / 100;
  const s = v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (paisa < 0 ? "-" : "") + s;
};

export type StatementInput = {
  business: { name: string; address?: string | null; gstin?: string | null; currency: string };
  party: { name: string; code?: string; phone?: string | null; type: "customer" | "supplier" };
  range: { from?: string; to?: string };
  opening: number;
  closing: number;
  rows: { txn_at: string; ref_no: string; description: string | null; method: string | null; kind: "credit" | "payment"; amount: number; status: string; running: number }[];
};

export function statementPdf(s: StatementInput) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const ink: [number, number, number] = [11, 27, 51];
  const cur = s.business.currency === "INR" ? "Rs" : s.business.currency === "NPR" ? "Rs." : s.business.currency;
  const isC = s.party.type === "customer";

  doc.setFillColor(...ink);
  doc.rect(0, 0, W, 86, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold").setFontSize(18).text(s.business.name, 40, 40);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(180, 192, 208);
  doc.text([s.business.address, s.business.gstin ? `Tax no: ${s.business.gstin}` : null].filter(Boolean).join("  ·  ") || "Smart Khata", 40, 58);
  doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(49, 196, 141).text("ACCOUNT STATEMENT", W - 40, 40, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(180, 192, 208);
  doc.text(`Generated ${dateTime(new Date().toISOString().slice(0, 16))}`, W - 40, 58, { align: "right" });

  doc.setTextColor(...ink);
  doc.setFont("helvetica", "bold").setFontSize(14).text(s.party.name, 40, 120);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(90, 114, 148);
  doc.text([s.party.code, s.party.phone, isC ? "Customer" : "Supplier"].filter(Boolean).join("  ·  "), 40, 136);
  doc.text(`Period: ${s.range.from ?? "Beginning"} to ${s.range.to ?? "Today"}`, 40, 150);

  const due = s.closing;
  const label = due === 0 ? "Settled" : isC ? (due > 0 ? "Balance due" : "Advance") : due > 0 ? "You owe" : "Advance paid";
  doc.setFont("helvetica", "normal").setFontSize(9).text(label, W - 40, 120, { align: "right" });
  doc.setFont("helvetica", "bold").setFontSize(18);
  if (due > 0) doc.setTextColor(204, 62, 72);
  else doc.setTextColor(5, 122, 85);
  doc.text(`${cur} ${amt(Math.abs(due))}`, W - 40, 142, { align: "right" });

  const credit = s.rows.filter((r) => r.status === "active" && r.kind === "credit").reduce((a, r) => a + r.amount, 0);
  const paid = s.rows.filter((r) => r.status === "active" && r.kind === "payment").reduce((a, r) => a + r.amount, 0);

  autoTable(doc, {
    startY: 172,
    head: [["Date", "Ref", "Details", isC ? "Udhar" : "Purchase", isC ? "Jama" : "Paid", "Balance"]],
    body: [
      [{ content: s.range.from ? "Balance brought forward" : "Opening balance", colSpan: 5, styles: { fontStyle: "bold" } }, amt(s.opening)],
      ...s.rows.map((r) => [
        dateTime(r.txn_at),
        r.ref_no,
        (r.description || (r.kind === "payment" ? `Payment (${methodLabel(r.method)})` : isC ? "Udhar" : "Purchase")) + (r.status === "reversed" ? "  [CANCELLED]" : ""),
        r.kind === "credit" ? amt(r.amount) : "",
        r.kind === "payment" ? amt(r.amount) : "",
        amt(r.running),
      ]),
    ],
    foot: [["", "", "Totals / closing", amt(credit), amt(paid), amt(s.closing)]],
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 6, textColor: [19, 40, 69], lineColor: [233, 237, 243], lineWidth: 0.5 },
    headStyles: { fillColor: [244, 246, 249], textColor: [90, 114, 148], fontStyle: "bold" },
    footStyles: { fillColor: [244, 246, 249], textColor: [11, 27, 51], fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 92 }, 1: { cellWidth: 62 }, 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right", fontStyle: "bold" } },
    didParseCell: (d) => {
      if (d.section !== "body") return;
      const raw = d.row.raw as unknown[];
      if (Array.isArray(raw) && String(raw[2] ?? "").includes("[CANCELLED]")) d.cell.styles.textColor = [160, 170, 185];
      else if (d.column.index === 3) d.cell.styles.textColor = [204, 62, 72];
      else if (d.column.index === 4) d.cell.styles.textColor = [5, 122, 85];
    },
    margin: { left: 40, right: 40 },
  });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8).setTextColor(134, 151, 176).setFont("helvetica", "normal");
    doc.text("Made with Smart Khata. Cancelled entries are shown for the record and do not change the balance.", 40, doc.internal.pageSize.getHeight() - 24);
    doc.text(`${i} / ${pages}`, W - 40, doc.internal.pageSize.getHeight() - 24, { align: "right" });
  }
  const safe = s.party.name.replace(/[^\w-]+/g, "_");
  doc.save(`statement_${safe}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function statementCsv(s: StatementInput) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    ["Date", "Reference", "Type", "Description", "Method", "Debit (udhar/purchase)", "Credit (jama/paid)", "Balance", "Status"].map(esc).join(","),
    [esc(s.range.from ?? ""), "", esc("Opening"), "", "", "", "", (s.opening / 100).toFixed(2), ""].join(","),
    ...s.rows.map((r) =>
      [r.txn_at, r.ref_no, r.kind, r.description ?? "", r.kind === "payment" ? methodLabel(r.method) : "", r.kind === "credit" ? (r.amount / 100).toFixed(2) : "", r.kind === "payment" ? (r.amount / 100).toFixed(2) : "", (r.running / 100).toFixed(2), r.status].map(esc).join(","),
    ),
  ];
  const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `ledger_${s.party.name.replace(/[^\w-]+/g, "_")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
