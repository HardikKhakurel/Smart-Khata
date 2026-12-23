"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { money, moneyShort, shortDate } from "@/lib/format";
import { Sheet, clsx, linkCls } from "@/components/ui";
import { Segmented } from "@/components/ui/client";

// Green (in) and ballpoint blue (out) stay apart for colour-blind readers. Red and green are never charted as a pair.
const IN = "#14935a";
const OUT = "#4a62cf";
const INK = "#535972";
const GRID = "#dbe4f0";
const AXIS = { fontSize: 14, fill: "#646a82" };

type Row = Record<string, string | number>;
type View = "collected" | "inout" | "entries";

function Tip({ active, payload, label, currency, labelFmt, count }: Partial<TooltipContentProps<number, string>> & { currency: string; labelFmt?: (l: string) => string; count?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-ink-200 bg-white px-3 py-2 shadow-[var(--shadow-float)]">
      <p className="mb-1 text-sm text-ink-600">{labelFmt ? labelFmt(String(label)) : String(label)}</p>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 text-base">
          <span className="h-0.5 w-3 rounded" style={{ background: p.color }} />
          <b className="num font-semibold">{count ? p.value : money(Number(p.value), currency)}</b>
          <span className="text-sm text-ink-600">{p.name}</span>
        </div>
      ))}
    </div>
  );
}

const monthLabel = (m: string) => new Date(m + "-01T00:00:00").toLocaleString("en", { month: "short" });

const VIEWS: Record<View, { title: string; x: string; label: (s: string) => string; bars: { key: string; name: string; color: string }[] }> = {
  collected: { title: "Collected from customers each day", x: "day", label: shortDate, bars: [{ key: "collected", name: "collected", color: IN }] },
  inout: { title: "Money in and money out, last 6 months", x: "month", label: monthLabel, bars: [{ key: "moneyIn", name: "in, from customers", color: IN }, { key: "moneyOut", name: "out, to suppliers and expenses", color: OUT }] },
  entries: { title: "Entries written each day", x: "day", label: shortDate, bars: [{ key: "count", name: "entries", color: INK }] },
};

/** One chart that changes its question, instead of a wall of small ones. */
export function BusinessCharts({ daily, monthly, currency }: { daily: Row[]; monthly: Row[]; currency: string }) {
  const [view, setView] = useState<View>("collected");
  const [table, setTable] = useState(false);
  const v = VIEWS[view];
  const data = view === "inout" ? monthly : daily;
  const count = view === "entries";
  const show = (n: number) => (count ? String(n) : money(n, currency));
  return (
    <Sheet className="px-5 pt-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{v.title}</h2>
        <Segmented<View> label="Chart" className="w-full sm:w-80" value={view} onChange={setView} options={[{ value: "collected", label: "Collected" }, { value: "inout", label: "In and out" }, { value: "entries", label: "Entries" }]} />
      </div>
      <div className="mt-2 flex min-h-6 flex-wrap items-center gap-x-5 text-[15px] text-ink-600">
        {v.bars.length > 1 && v.bars.map((b) => <span key={b.key} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: b.color }} /> Money {b.name}</span>)}
        <button onClick={() => setTable(!table)} className={clsx(linkCls, "ml-auto")}>{table ? "Show chart" : "Show numbers"}</button>
      </div>
      <div className="mt-2 h-60">
        {table ? (
          <div className="h-full overflow-auto">
            <table className="ledger"><tbody>
              {data.map((r) => <tr key={String(r[v.x])}><td className="num edge">{v.label(String(r[v.x]))}</td>{v.bars.map((b) => <td key={b.key} className="num r">{show(Number(r[b.key]))}</td>)}</tr>)}
            </tbody></table>
          </div>
        ) : (
          <ResponsiveContainer>
            <BarChart key={view} data={data} margin={{ left: 0, right: 4, top: 4 }} barGap={2} barCategoryGap="22%">
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey={v.x} tickFormatter={v.label} tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
              <YAxis allowDecimals={false} domain={[0, (max: number) => Math.max(max, count ? 4 : 100000)]} tickFormatter={(n) => (count ? String(n) : moneyShort(n, currency))} tick={AXIS} axisLine={false} tickLine={false} width={count ? 28 : 64} />
              <Tooltip cursor={{ fill: "#f4f5f8" }} content={<Tip currency={currency} labelFmt={v.label} count={count} />} />
              {v.bars.map((b) => <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} radius={[2, 2, 0, 0]} maxBarSize={36} animationDuration={350} />)}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Sheet>
  );
}
