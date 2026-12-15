"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronsUpDown, LogOut, Plus, Settings, UserRound } from "lucide-react";
import { switchBusinessAction } from "@/app/actions/business";
import { logoutAction } from "@/app/actions/auth";
import { Avatar, clsx } from "@/components/ui";

function useClickOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    return () => (document.removeEventListener("mousedown", h), document.removeEventListener("keydown", k));
  }, [open, close]);
  return ref;
}

export function BusinessSwitcher({ current, businesses, dark }: { current: { id: number; name: string; logo: string | null; category: string }; businesses: { id: number; name: string }[]; dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(open, () => setOpen(false));
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className={clsx("flex w-full items-center gap-3 rounded-2xl p-2 text-left transition", dark ? "hover:bg-white/5" : "hover:bg-ink-100")}>
        {current.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current.logo} alt="" className="h-9 w-9 rounded-xl object-cover" />
        ) : (
          <Avatar name={current.name} size={36} className="rounded-xl!" />
        )}
        <span className="min-w-0 flex-1">
          <span className={clsx("block truncate text-sm font-bold", dark ? "text-white" : "text-ink-900")}>{current.name}</span>
          <span className={clsx("block text-xs capitalize", dark ? "text-ink-400" : "text-ink-500")}>{current.category}</span>
        </span>
        <ChevronsUpDown className={clsx("h-4 w-4", dark ? "text-ink-400" : "text-ink-500")} />
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 min-w-60 animate-pop rounded-2xl border border-ink-100 bg-white p-1.5 text-ink-900 shadow-[var(--shadow-lift)]">
          <p className="px-3 pt-2 pb-1 text-[11px] font-bold tracking-wider text-ink-400 uppercase">Your businesses</p>
          {businesses.map((b) => (
            <form key={b.id} action={switchBusinessAction}>
              <input type="hidden" name="business_id" value={b.id} />
              <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-ink-50">
                <span className="flex-1 truncate">{b.name}</span>
                {b.id === current.id && <Check className="h-4 w-4 text-jama-600" />}
              </button>
            </form>
          ))}
          <div className="my-1 h-px bg-ink-100" />
          <Link href="/onboarding?new=1" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-ink-700 hover:bg-ink-50"><Plus className="h-4 w-4" /> Add a business</Link>
        </div>
      )}
    </div>
  );
}

export function UserMenu({ name, phone, logoutLabel }: { name: string; phone: string; logoutLabel: string }) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(open, () => setOpen(false));
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-full p-0.5 transition hover:ring-4 hover:ring-ink-100" aria-label="Account menu">
        <Avatar name={name} size={36} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-64 animate-pop rounded-2xl border border-ink-100 bg-white p-1.5 shadow-[var(--shadow-lift)]">
          <div className="px-3 py-2.5">
            <p className="text-sm font-bold">{name}</p>
            <p className="text-xs text-ink-500">{phone}</p>
          </div>
          <div className="my-1 h-px bg-ink-100" />
          <Link href="/settings?tab=profile" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-ink-50"><UserRound className="h-4 w-4" /> Profile</Link>
          <Link href="/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-ink-50"><Settings className="h-4 w-4" /> Settings</Link>
          <form action={logoutAction}>
            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-udhar-600 hover:bg-udhar-50"><LogOut className="h-4 w-4" /> {logoutLabel}</button>
          </form>
        </div>
      )}
    </div>
  );
}
