"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Truck, BookOpenText, Wallet, Settings } from "lucide-react";
import { clsx } from "@/components/ui";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
  { href: "/ledger", label: "Ledger", icon: BookOpenText },
  { href: "/expenses", label: "Expenses", icon: Wallet },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function SideNav({ labels }: { labels: Record<string, string> }) {
  const path = usePathname();
  return (
    <nav className="space-y-1">
      {NAV.map((n) => {
        const active = path === n.href || path.startsWith(n.href + "/");
        return (
          <Link
            key={n.href}
            href={n.href}
            className={clsx(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition",
              active ? "bg-white/10 text-white" : "text-ink-300 hover:bg-white/5 hover:text-white",
            )}
          >
            <n.icon className={clsx("h-[18px] w-[18px]", active ? "text-jama-400" : "text-ink-400 group-hover:text-ink-200")} />
            {labels[n.label] ?? n.label}
            {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-jama-400" />}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ labels }: { labels: Record<string, string> }) {
  const path = usePathname();
  const items = NAV.filter((n) => n.href !== "/settings" && n.href !== "/expenses");
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-ink-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      {items.map((n) => {
        const active = path === n.href || path.startsWith(n.href + "/");
        return (
          <Link key={n.href} href={n.href} className={clsx("flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold", active ? "text-ink-900" : "text-ink-400")}>
            <n.icon className={clsx("h-5 w-5", active && "text-jama-600")} />
            {labels[n.label] ?? n.label}
          </Link>
        );
      })}
    </nav>
  );
}
