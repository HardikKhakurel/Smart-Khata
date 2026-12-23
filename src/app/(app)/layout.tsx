import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { BottomNav, SpineNav } from "@/components/shell/nav";
import { ShopMenu } from "@/components/shell/menus";
import { MobileCover } from "@/components/shell/mobile-cover";
import { ShopProvider } from "@/components/shell/shop";
import { businessesFor, requireBusiness } from "@/lib/auth";
import { todayLocal } from "@/lib/format";
import { listAllParties } from "@/lib/ledger";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, business } = await requireBusiness();
  const [businesses, rows] = await Promise.all([businessesFor(user.id), listAllParties(business.id)]);
  const parties = rows.map((p) => ({ id: p.id, name: p.name, type: p.type, phone: p.phone, code: p.code, balance: p.balance, last_txn_at: p.last_txn_at, created_at: p.created_at, archived: !!p.archived_at }));
  const menu = {
    current: { id: business.id, name: business.name, logo: business.logo },
    businesses: businesses.map((b) => ({ id: b.id, name: b.name })),
    user: { name: user.name, phone: user.phone },
  };
  return (
    <ShopProvider parties={parties} currency={business.currency} lang={business.language} today={todayLocal()}>
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-24 flex-col bg-cloth pt-5 pb-5 lg:flex">
        <span aria-hidden className="absolute inset-y-3 left-[5px] w-px" style={{ background: "repeating-linear-gradient(to bottom, var(--color-thread) 0 9px, transparent 9px 17px)", opacity: 0.75 }} />
        <Link href="/dashboard" aria-label="Smart Khata, today" className="mx-auto"><LogoMark size={40} flat /></Link>
        <SpineNav />
        <div className="mx-auto mt-auto"><ShopMenu {...menu} up /></div>
      </aside>
      <MobileCover name={business.name}><ShopMenu {...menu} /></MobileCover>
      <main className="lg:pl-24">{children}</main>
      <BottomNav />
    </ShopProvider>
  );
}
