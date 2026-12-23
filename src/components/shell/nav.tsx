"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarDays, PenLine, ReceiptText, Truck, UsersRound } from "lucide-react";
import { clsx } from "@/components/ui";
import { useShop } from "./shop";

const NAV = [
  { href: "/dashboard", label: "Today", icon: CalendarDays },
  { href: "/customers", label: "Customers", icon: UsersRound },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
  { href: "/ledger", label: "Ledger", icon: BookOpen },
  { href: "/expenses", label: "Expenses", icon: ReceiptText },
];
const isAt = (path: string, href: string) => path === href || path.startsWith(href + "/");

/** Index tabs cut into the edge of the cover: the open one is the colour of the page behind it. */
export function SpineNav() {
  const path = usePathname();
  const { t } = useShop();
  return (
    <nav aria-label="Main" className="mt-7 flex flex-col gap-1 pl-2">
      {NAV.map((n) => {
        const on = isAt(path, n.href);
        return (
          <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={clsx("flex h-[62px] flex-col items-center justify-center gap-1 rounded-l-lg pr-2 text-sm leading-none font-medium transition-colors duration-150 focus-visible:outline-white", on ? "bg-canvas text-cloth" : "text-white/85 hover:bg-white/10 hover:text-white")}>
            <n.icon className="h-[22px] w-[22px]" strokeWidth={on ? 2.2 : 1.8} />
            {t(n.label)}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  const { t, openQuick } = useShop();
  // Inside one khata the writing box takes the bottom of the screen instead.
  if (/^\/(customers|suppliers)\/./.test(path)) return null;
  const item = (n: (typeof NAV)[number]) => {
    const on = isAt(path, n.href);
    return (
      <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={clsx("flex flex-col items-center justify-center gap-1 text-[13px] leading-none font-medium transition-transform active:scale-95", on ? "text-cloth" : "text-ink-500")}>
        <n.icon className="h-[23px] w-[23px]" strokeWidth={on ? 2.2 : 1.8} />
        {t(n.label)}
      </Link>
    );
  };
  return (
    <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-ink-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5">
        {NAV.slice(0, 2).map(item)}
        <button onClick={openQuick} className="flex items-center justify-center" aria-label={t("Write")}>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cloth text-white transition-transform active:scale-90"><PenLine className="h-[22px] w-[22px]" /></span>
        </button>
        {NAV.slice(2, 4).map(item)}
      </div>
    </nav>
  );
}
