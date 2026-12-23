"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Check, LogOut, Plus, ReceiptText, Settings } from "lucide-react";
import { switchBusinessAction } from "@/app/actions/business";
import { logoutAction } from "@/app/actions/auth";
import { Monogram, clsx } from "@/components/ui";
import { menuCls, menuItem, useDismiss } from "@/components/ui/client";
import { useShop } from "./shop";

type Biz = { id: number; name: string };

/** Shops, settings and sign out behind the shop's own mark. */
export function ShopMenu({ current, businesses, user, up }: { current: Biz & { logo: string | null }; businesses: Biz[]; user: { name: string; phone: string }; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const { t } = useShop();
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${current.name}: shops and settings`} className="block rounded-md ring-white/40 transition hover:ring-3 focus-visible:outline-white">
        {current.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current.logo} alt="" className="h-10 w-10 rounded-md object-cover" />
        ) : <Monogram name={current.name} size={40} className="bg-thread text-cloth-deep" />}
      </button>
      {open && (
        <div className={clsx(menuCls, "w-68", up ? "bottom-0 left-full ml-4" : "top-full right-0 mt-2")} style={{ "--origin": up ? "bottom left" : "top right" } as React.CSSProperties}>
          {businesses.map((b) => (
            <form key={b.id} action={switchBusinessAction}>
              <input type="hidden" name="business_id" value={b.id} />
              <button className={menuItem} disabled={b.id === current.id}>
                <span className="flex-1 truncate font-semibold">{b.name}</span>
                {b.id === current.id && <Check />}
              </button>
            </form>
          ))}
          <Link href="/onboarding?new=1" className={menuItem}><Plus /> Add another shop</Link>
          <hr className="my-1 border-ink-100" />
          <Link href="/expenses" onClick={close} className={clsx(menuItem, "lg:hidden")}><ReceiptText /> {t("Expenses")}</Link>
          <Link href="/settings" onClick={close} className={menuItem}><Settings /> {t("Settings")}</Link>
          <form action={logoutAction}><button className={menuItem}><LogOut /> {t("Log out")}</button></form>
          <p className="border-t border-ink-100 px-3 pt-2 pb-1.5 text-sm text-ink-500">Signed in as {user.name}, <span className="num">{user.phone}</span></p>
        </div>
      )}
    </div>
  );
}
