import Link from "next/link";
import { Monitor, Smartphone, Plus } from "lucide-react";
import { all } from "@/lib/db";
import { businessesFor, currentSessionId, requireBusiness } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Badge, Card, CardHeader, PageHeader, btn, clsx } from "@/components/ui";
import { BusinessSettingsForm } from "@/components/business/business-form";
import { PasswordForm, ProfileForm } from "@/components/business/profile-forms";
import { revokeSessionAction, switchBusinessAction } from "@/app/actions/business";

export const metadata = { title: "Settings" };

const TABS = [["business", "Business profile"], ["profile", "Your profile"], ["businesses", "Businesses"], ["devices", "Devices"]] as const;

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { user, business } = await requireBusiness();
  const requested = (await searchParams).tab;
  const tab = TABS.some(([k]) => k === requested) ? requested! : "business";
  const sid = await currentSessionId();
  return (
    <>
      <PageHeader title={t(business.language, "Settings")} />
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-ink-200 bg-white p-1 sm:inline-flex">
        {TABS.map(([k, l]) => <Link key={k} href={`/settings?tab=${k}`} className={clsx("rounded-lg px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap", tab === k ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-ink-50")}>{l}</Link>)}
      </div>
      <div className="max-w-2xl">
        {tab === "business" && <Card className="p-6"><BusinessSettingsForm business={business} /></Card>}
        {tab === "profile" && (
          <div className="space-y-5">
            <Card><CardHeader title="Your profile" subtitle={`Mobile ${user.phone} · verified ${dateTime(user.phone_verified_at, false)}`} /><div className="px-5 pb-5"><ProfileForm name={user.name} email={user.email ?? ""} /></div></Card>
            <Card><CardHeader title="Change password" subtitle="Other devices are signed out when you change it." /><div className="px-5 pb-5"><PasswordForm /></div></Card>
          </div>
        )}
        {tab === "businesses" && (
          <Card>
            <CardHeader title="Your businesses" subtitle="Each one has its own customers, suppliers and ledger." action={<Link href="/onboarding?new=1" className={btn("outline", "sm")}><Plus className="h-4 w-4" /> Add business</Link>} />
            <ul className="divide-y divide-ink-50 px-2 pb-2">
              {(await businessesFor(user.id)).map((b) => (
                <li key={b.id} className="flex items-center gap-3 px-3 py-3">
                  <div className="flex-1"><p className="font-bold">{b.name}</p><p className="text-xs text-ink-500 capitalize">{b.category} · {b.currency}</p></div>
                  {b.id === business.id ? <Badge tone="jama">Active</Badge> : (
                    <form action={switchBusinessAction}><input type="hidden" name="business_id" value={b.id} /><button className={btn("ghost", "sm")}>Switch</button></form>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
        {tab === "devices" && (
          <Card>
            <CardHeader title="Signed-in devices" subtitle="Sign out any device you don't recognise." />
            <ul className="divide-y divide-ink-50 px-2 pb-2">
              {(await all<{ id: string; user_agent: string | null; created_at: string; last_seen_at: string }>(`SELECT id, user_agent, created_at, last_seen_at FROM sessions WHERE user_id = ? ORDER BY last_seen_at DESC`, user.id)).map((s) => {
                const mobile = /Mobile|Android|iPhone/i.test(s.user_agent ?? "");
                const browser = /Edg\//.test(s.user_agent ?? "") ? "Edge" : /Chrome\//.test(s.user_agent ?? "") ? "Chrome" : /Firefox\//.test(s.user_agent ?? "") ? "Firefox" : /Safari\//.test(s.user_agent ?? "") ? "Safari" : "Browser";
                const os = /Windows/.test(s.user_agent ?? "") ? "Windows" : /Android/.test(s.user_agent ?? "") ? "Android" : /iPhone|iPad/.test(s.user_agent ?? "") ? "iOS" : /Mac OS/.test(s.user_agent ?? "") ? "macOS" : /Linux/.test(s.user_agent ?? "") ? "Linux" : "";
                return (
                  <li key={s.id} className="flex items-center gap-3 px-3 py-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-50 text-ink-600">{mobile ? <Smartphone className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}</span>
                    <div className="flex-1"><p className="font-semibold">{browser}{os && ` on ${os}`} {s.id === sid && <Badge tone="jama">This device</Badge>}</p><p className="text-xs text-ink-500">Signed in {dateTime(s.created_at)} · last active {dateTime(s.last_seen_at)}</p></div>
                    {s.id !== sid && <form action={revokeSessionAction}><input type="hidden" name="session_id" value={s.id} /><button className={btn("danger", "sm")}>Sign out</button></form>}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
