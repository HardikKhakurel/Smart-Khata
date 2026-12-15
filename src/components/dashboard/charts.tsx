"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { Table2, BarChart3 } from "lucide-react";
import { money, moneyShort, shortDate } from "@/lib/format";
import { clsx } from "@/components/ui";

// Validated with the dataviz palette checker: green (in) and blue (out) pass CVD separation.
// Red/green as a pair does not, so dues (red) are only ever charted as a single series.
const IN = "#0e9f6e";
const OUT = "#4a6fd8";
const DUE = "#e0565f";
const INK = "#1e3a5f";
const GRID = "#e9edf3";
const AXIS = { fontSize: 11, fill: "#5a7294" };

type Row = Record<string, string | number>;

function ChartCard({ title, subtitle, legend, table, children }: { title: string; subtitle?: string; legend?: { label: string; color: string; line?: boolean }[]; table: { cols: string[]; rows: (string | number)[][] }; children: React.ReactNode }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  return (
    <div className="rounded-[var(--radius-card)] border border-ink-100 bg-white shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h3 className="text-[15px] font-bold">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-ink-500">{subtitle}</p>}
        </div>
        <button type="button" onClick={() => setView(view === "chart" ? "table" : "chart")} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label={view === "chart" ? "Show as table" : "Show as chart"} title={view === "chart" ? "Show as table" : "Show as chart"}>
          {view === "chart" ? <Table2 className="h-4 w-4" /> : <BarChart3 className="h-4 w-4" />}
        </button>
      </div>
      {legend && legend.length > 1 && (
        <div className="flex gap-4 px-5 pt-3 text-xs font-medium text-ink-600">
          {legend.map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1.5">
              <span className={l.line ? "h-0.5 w-3 rounded" : "h-2.5 w-2.5 rounded-[3px]"} style={{ background: l.color }} /> {l.label}
            </span>
          ))}
        </div>
      )}
      <div className="px-2 pt-3 pb-3">
        {view === "chart" ? (
          <div className="h-60">{children}</div>
        ) : (
          <div className="h-60 overflow-auto px-3">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white"><tr>{table.cols.map((c, i) => <th key={c} className={clsx("py-1.5 text-xs font-semibold text-ink-500", i ? "text-right" : "text-left")}>{c}</th>)}</tr></thead>
              <tbody>{table.rows.map((r, i) => <tr key={i} className="border-t border-ink-50">{r.map((v, j) => <td key={j} className={clsx("num py-1.5", j ? "text-right" : "text-ink-600")}>{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Tip({ active, payload, label, currency, labelFmt, count }: Partial<TooltipContentProps<number, string>> & { currency: string; labelFmt?: (l: string) => string; count?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-ink-100 bg-white px-3 py-2 shadow-[var(--shadow-lift)]">
      <p className="mb-1 text-[11px] font-semibold text-ink-500">{labelFmt ? labelFmt(String(label)) : String(label)}</p>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 text-sm">
          <span className="h-0.5 w-3 rounded" style={{ background: p.color }} />
          <b className="num">{count ? p.value : money(Number(p.value), currency)}</b>
          <span className="text-xs text-ink-500">{p.name}</span>
        </div>
      ))}
    </div>
  );
}

const monthLabel = (m: string) => new Date(m + "-01T00:00:00").toLocaleString("en", { month: "short" });

export function DailyCollections({ data, currency }: { data: Row[]; currency: string }) {
  return (
    <ChartCard title="Daily collections" subtitle="Jama received from customers" table={{ cols: ["Day", "Collected"], rows: data.map((d) => [shortDate(String(d.day)), money(Number(d.collected), currency)]) }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: 0, right: 8, top: 4 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="day" tickFormatter={shortDate} tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis domain={[0, (max: number) => Math.max(max, 100000)]} tickFormatter={(v) => moneyShort(v, currency)} tick={AXIS} axisLine={false} tickLine={false} width={56} />
          <Tooltip cursor={{ fill: "#f4f6f9" }} content={<Tip currency={currency} labelFmt={shortDate} />} />
          <Bar dataKey="collected" name="Collected" fill={IN} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function MonthlyInOut({ data, currency }: { data: Row[]; currency: string }) {
  return (
    <ChartCard
      title="Money in vs money out"
      subtitle="Last 6 months · in = customer payments, out = supplier payments + expenses"
      legend={[{ label: "Money in", color: IN }, { label: "Money out", color: OUT }]}
      table={{ cols: ["Month", "In", "Out"], rows: data.map((d) => [monthLabel(String(d.month)), money(Number(d.moneyIn), currency), money(Number(d.moneyOut), currency)]) }}
    >
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: 0, right: 8, top: 4 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="month" tickFormatter={monthLabel} tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis domain={[0, (max: number) => Math.max(max, 100000)]} tickFormatter={(v) => moneyShort(v, currency)} tick={AXIS} axisLine={false} tickLine={false} width={56} />
          <Tooltip cursor={{ fill: "#f4f6f9" }} content={<Tip currency={currency} labelFmt={monthLabel} />} />
          <Bar dataKey="moneyIn" name="Money in" fill={IN} radius={[4, 4, 0, 0]} maxBarSize={22} />
          <Bar dataKey="moneyOut" name="Money out" fill={OUT} radius={[4, 4, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function TopDues({ data, currency }: { data: { name: string; balance: number }[]; currency: string }) {
  return (
    <ChartCard title="Who owes the most" subtitle="Customer outstanding balance" table={{ cols: ["Customer", "Owes"], rows: data.map((d) => [d.name, money(d.balance, currency)]) }}>
      {data.length ? (
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 4 }} barCategoryGap="24%">
            <CartesianGrid horizontal={false} stroke={GRID} />
            <XAxis type="number" tickFormatter={(v) => moneyShort(v, currency)} tick={AXIS} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" tick={{ ...AXIS, fill: "#132845" }} axisLine={false} tickLine={false} width={96} tickFormatter={(s: string) => (s.length > 13 ? s.slice(0, 12) + "…" : s)} />
            <Tooltip cursor={{ fill: "#f4f6f9" }} content={<Tip currency={currency} />} />
            <Bar dataKey="balance" name="Outstanding" fill={DUE} radius={[0, 4, 4, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex h-full items-center justify-center text-sm text-ink-500">No customer owes anything. Shabash!</div>
      )}
    </ChartCard>
  );
}

export function TxnHistory({ data }: { data: Row[] }) {
  return (
    <ChartCard title="Transaction history" subtitle="Entries recorded per day" table={{ cols: ["Day", "Entries"], rows: data.map((d) => [shortDate(String(d.day)), Number(d.count)]) }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ left: 0, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="day" tickFormatter={shortDate} tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis allowDecimals={false} domain={[0, (max: number) => Math.max(max, 4)]} tick={AXIS} axisLine={false} tickLine={false} width={32} />
          <Tooltip cursor={{ stroke: "#b4c0d0", strokeDasharray: "3 3" }} content={<Tip currency="NPR" labelFmt={shortDate} count />} />
          <Line type="linear" dataKey="count" name="entries" stroke={INK} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
