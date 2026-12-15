import Link from "next/link";
import { Logo } from "@/components/logo";
import { BottomNav, SideNav } from "@/components/shell/nav";
import { NAV_LABELS } from "@/components/shell/nav-items";
import { BusinessSwitcher, UserMenu } from "@/components/shell/menus";
import { businessesFor, requireBusiness } from "@/lib/auth";
import { t } from "@/lib/i18n";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, business } = await requireBusiness();
  const all = (await businessesFor(user.id)).map((b) => ({ id: b.id, name: b.name }));
  const lang = business.language;
  const labels = Object.fromEntries(NAV_LABELS.map((l) => [l, t(lang, l)]));
  const cur = { id: business.id, name: business.name, logo: business.logo, category: business.category };
  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink-900 px-4 py-5 lg:flex">
        <Link href="/dashboard" className="px-2"><Logo light size={34} /></Link>
        <div className="mt-6 mb-4 rounded-2xl bg-white/5 p-1"><BusinessSwitcher current={cur} businesses={all} dark /></div>
        <SideNav labels={labels} />
        <div className="mt-auto rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-transparent p-4">
          <p className="text-xs font-bold text-white">Tip</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-300">Press <kbd className="rounded bg-white/10 px-1 font-mono">/</kbd> on the dashboard and type <span className="text-jama-400">ram lai 500 udharo</span>.</p>
        </div>
      </aside>
      <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-ink-100 bg-canvas/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="lg:hidden"><Link href="/dashboard"><Logo size={30} /></Link></div>
        <div className="flex-1" />
        <div className="hidden text-right sm:block">
          <p className="text-sm font-bold leading-tight">{business.name}</p>
          <p className="text-xs text-ink-500">{user.name}</p>
        </div>
        <UserMenu name={user.name} phone={user.phone} logoutLabel={t(lang, "Log out")} />
      </header>
      <main className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-12">{children}</main>
      <BottomNav labels={labels} />
    </div>
  );
}
