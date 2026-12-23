"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Search } from "lucide-react";
import { Select, clsx, inputCls, linkCls } from "@/components/ui";
import { Segmented } from "@/components/ui/client";

/** Filters apply as you touch them. The page underneath dims while new entries arrive. */
export function LedgerFilters({ children }: { children: ReactNode }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [f, setF] = useState(() => Object.fromEntries(sp.entries()) as Record<string, string>);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const set = (k: string, v: string, wait = 0) => {
    const next = { ...f, [k]: v };
    setF(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const q = new URLSearchParams(Object.entries(next).filter(([, x]) => x && x !== "all"));
      start(() => router.replace(`/ledger${q.size ? `?${q}` : ""}`, { scroll: false }));
    }, wait);
  };
  const on = Object.values(f).some((v) => v && v !== "all");
  const small = "h-10! px-2.5! text-base!";
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-[minmax(0,1fr)_17rem_11rem_9rem]">
        <div className="relative col-span-2 sm:col-span-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[18px] w-[18px] -translate-y-1/2 text-ink-500" />
          <input value={f.q ?? ""} onChange={(e) => set("q", e.target.value, 220)} placeholder="Name, item or reference" aria-label="Search entries" className={clsx(inputCls, small, "pl-10!")} />
        </div>
        <Segmented className="col-span-2 sm:col-span-1" label="Kind of entry" value={f.kind ?? "all"} onChange={(v) => set("kind", v)} options={[{ value: "all", label: "All" }, { value: "credit", label: "Udhar" }, { value: "payment", label: "Payments" }]} />
        <Select value={f.type ?? "all"} onChange={(e) => set("type", e.target.value)} aria-label="Customers or suppliers" className={clsx(small, "pr-8!")}><option value="all">Everyone</option><option value="customer">Customers</option><option value="supplier">Suppliers</option></Select>
        <Select value={f.status ?? "all"} onChange={(e) => set("status", e.target.value)} aria-label="Status" className={clsx(small, "pr-8!")}><option value="all">Any status</option><option value="active">Active</option><option value="reversed">Cancelled</option></Select>
        <div className="flex items-center gap-2 text-ink-600 col-span-2 lg:col-span-4">
          <span className="hidden sm:inline">Dates</span>
          <input type="date" value={f.from ?? ""} onChange={(e) => set("from", e.target.value)} aria-label="From" className={clsx(inputCls, small, "min-w-0 sm:w-40!")} /> to
          <input type="date" value={f.to ?? ""} onChange={(e) => set("to", e.target.value)} aria-label="To" className={clsx(inputCls, small, "min-w-0 sm:w-40!")} />
          {on && <button onClick={() => { clearTimeout(timer.current); setF({}); start(() => router.replace("/ledger", { scroll: false })); }} className={clsx(linkCls, "ml-1 shrink-0")}>Clear</button>}
        </div>
      </div>
      <div className={clsx("transition-opacity duration-150", pending && "opacity-50")} aria-busy={pending}>{children}</div>
    </>
  );
}
