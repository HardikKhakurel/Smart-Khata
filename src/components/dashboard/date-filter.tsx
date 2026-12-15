"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CalendarRange } from "lucide-react";
import { clsx } from "@/components/ui";

export function DateFilter({ current, from, to, labels }: { current: string; from: string; to: string; labels: Record<string, string> }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [custom, setCustom] = useState(current === "custom");
  const go = (params: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    ["range", "from", "to"].forEach((k) => next.delete(k));
    Object.entries(params).forEach(([k, v]) => next.set(k, v));
    router.push(`${path}?${next.toString()}`, { scroll: false });
  };
  const opts = ["today", "yesterday", "week", "month"] as const;
  const names: Record<string, string> = { today: "Today", yesterday: "Yesterday", week: "This week", month: "This month" };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-xl border border-ink-200 bg-white p-1 shadow-sm">
        {opts.map((o) => (
          <button key={o} onClick={() => (setCustom(false), go({ range: o }))} className={clsx("rounded-lg px-3 py-1.5 text-[13px] font-semibold transition", current === o && !custom ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-ink-50")}>
            {labels[names[o]] ?? names[o]}
          </button>
        ))}
        <button onClick={() => setCustom(true)} className={clsx("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition", custom ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-ink-50")}>
          <CalendarRange className="h-3.5 w-3.5" /> {labels.Custom ?? "Custom"}
        </button>
      </div>
      {custom && (
        <form className="flex items-center gap-2 animate-fade" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); go({ range: "custom", from: String(f.get("from")), to: String(f.get("to")) }); }}>
          <input type="date" name="from" defaultValue={from} className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-[13px]" required />
          <span className="text-ink-400">→</span>
          <input type="date" name="to" defaultValue={to} className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-[13px]" required />
          <button className="h-9 rounded-lg bg-ink-900 px-3 text-[13px] font-semibold text-white">Apply</button>
        </form>
      )}
    </div>
  );
}
