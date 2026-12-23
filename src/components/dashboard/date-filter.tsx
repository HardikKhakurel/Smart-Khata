"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { useShop } from "@/components/shell/shop";
import { btn, clsx, inputCls } from "@/components/ui";
import { Segmented } from "@/components/ui/client";

type Key = "today" | "yesterday" | "week" | "month" | "custom";

export function DateFilter({ current, from, to }: { current: Key; from: string; to: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const { t } = useShop();
  const [pending, start] = useTransition();
  const [picked, setPicked] = useOptimistic<Key>(current);
  const [custom, setCustom] = useState(current === "custom");
  const go = (key: Key, params: Record<string, string> = {}) => {
    const next = new URLSearchParams(sp.toString());
    ["range", "from", "to", "welcome"].forEach((k) => next.delete(k));
    Object.entries({ range: key, ...params }).forEach(([k, v]) => next.set(k, v));
    start(() => {
      setPicked(key);
      router.push(`${path}?${next.toString()}`, { scroll: false });
    });
  };
  const small = clsx(inputCls, "h-10! w-auto! min-w-0 flex-1 px-2.5! text-[15px]!");
  return (
    <div className={clsx("w-full transition-opacity sm:w-auto", pending && "opacity-80")}>
      <Segmented<Key>
        label="Period" className="sm:w-[30rem]" value={custom ? "custom" : picked}
        onChange={(k) => { setCustom(k === "custom"); if (k !== "custom") go(k); }}
        options={[{ value: "today", label: t("Today") }, { value: "yesterday", label: <><span className="sm:hidden">{t("Yest.")}</span><span className="hidden sm:inline">{t("Yesterday")}</span></> }, { value: "week", label: <><span className="sm:hidden">{t("Week")}</span><span className="hidden sm:inline">{t("This week")}</span></> }, { value: "month", label: <><span className="sm:hidden">{t("Month")}</span><span className="hidden sm:inline">{t("This month")}</span></> }, { value: "custom", label: t("Dates") }]}
      />
      <div className="reveal" data-open={custom}>
        <div>
          <form key={`${from}${to}`} className="flex items-center gap-2 pt-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); go("custom", { from: String(f.get("from")), to: String(f.get("to")) }); }}>
            <input type="date" name="from" defaultValue={from} className={small} aria-label="From" required /> to
            <input type="date" name="to" defaultValue={to} className={small} aria-label="To" required />
            <button className={btn("primary")}>Show</button>
          </form>
        </div>
      </div>
    </div>
  );
}
