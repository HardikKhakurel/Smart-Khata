"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { clsx } from "@/components/ui";

/** Opens at the newest entry, like turning to the last written page, and follows new ones down.
    The blank space below keeps the last line clear of the Saved message. */
export function KhataScroll({ count, children }: { count: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useRef<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (seen.current === null) el.scrollTop = el.scrollHeight;
    else if (count > seen.current) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    seen.current = count;
  }, [count]);
  return <div ref={ref} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-20">{children}</div>;
}

/** Totals, notes and reminders: a column on wide screens, a drawer under the name on smaller ones. */
export function DetailsDrawer({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-rule xl:hidden">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex h-10 w-full items-center gap-1.5 px-4 text-[15px] font-medium text-ink-600 hover:text-ink-900 sm:px-5">
        Totals, notes and reminders <ChevronDown className={clsx("h-4 w-4 transition-transform duration-200", open && "rotate-180")} />
      </button>
      <div className="reveal" data-open={open}><div><div className="max-h-[50dvh] overflow-y-auto border-t border-rule px-4 py-4 sm:px-5">{children}</div></div></div>
    </div>
  );
}
