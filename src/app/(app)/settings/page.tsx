import Link from "next/link";
import { Monitor, Smartphone, Plus } from "lucide-react";
import { all } from "@/lib/db";
import { businessesFor, currentSessionId, requireBusiness } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Tag, Sheet, SheetHeader, PageHeader, btn, clsx } from "@/components/ui";
import { Desk } from "@/components/shell/mobile-cover";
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
    <Desk className="max-w-3xl!">
      <PageHeader title={t(business.language, "Settings")} />
      <div className="no-bar -mx-4 mb-6 flex gap-6 overflow-x-auto border-b border-ink-300 px-4 sm:mx-0 sm:px-0">
        {TABS.map(([k, l]) => <Link key={k} href={`/settings?tab=${k}`} className={clsx("-mb-px border-b-2 pb-2 font-medium whitespace-nowrap", tab === k ? "border-cloth text-ink-900" : "border-transparent text-ink-600 hover:text-ink-900")}>{l}</Link>)}
      </div>
      <div className="max-w-2xl">
        {tab === "business" && <Sheet className="p-5 sm:p-6"><BusinessSettingsForm business={business} /></Sheet>}
        {tab === "profile" && (
          <div className="space-y-5">
            <Sheet><SheetHeader title="Your profile" note={`Mobile ${user.phone} verified ${dateTime(user.phone_verified_at, false)}`} /><div className="px-5 pb-5"><ProfileForm name={user.name} email={user.email ?? ""} /></div></Sheet>
            <Sheet><SheetHeader title="Change password" note="Other devices are signed out when you change it." /><div className="px-5 pb-5"><PasswordForm /></div></Sheet>
          </div>
        )}
        {tab === "businesses" && (
          <Sheet>
            <SheetHeader title="Your businesses" note="Each one has its own customers, suppliers and ledger." action={<Link href="/onboarding?new=1" className={btn("outline", "sm")}><Plus className="h-4 w-4" /> Add business</Link>} />
            <ul className="divide-y divide-rule border-t border-rule">
              {(await businessesFor(user.id)).map((b) => (
                <li key={b.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="flex-1"><p className="font-semibold">{b.name}</p><p className="text-[15px] text-ink-600 capitalize">{b.category}, {b.currency}</p></div>
                  {b.id === business.id ? <Tag tone="jama">Active</Tag> : (
                    <form action={switchBusinessAction}><input type="hidden" name="business_id" value={b.id} /><button className={btn("ghost", "sm")}>Switch</button></form>
                  )}
                </li>
              ))}
            </ul>
          </Sheet>
        )}
        {tab === "devices" && (
          <Sheet>
            <SheetHeader title="Signed-in devices" note="Sign out any device you don't recognise." />
            <ul className="divide-y divide-rule border-t border-rule">
              {(await all<{ id: string; user_agent: string | null; created_at: string; last_seen_at: string }>(`SELECT id, user_agent, created_at, last_seen_at FROM sessions WHERE user_id = ? ORDER BY last_seen_at DESC`, user.id)).map((s) => {
                const mobile = /Mobile|Android|iPhone/i.test(s.user_agent ?? "");
                const browser = /Edg\//.test(s.user_agent ?? "") ? "Edge" : /Chrome\//.test(s.user_agent ?? "") ? "Chrome" : /Firefox\//.test(s.user_agent ?? "") ? "Firefox" : /Safari\//.test(s.user_agent ?? "") ? "Safari" : "Browser";
                const os = /Windows/.test(s.user_agent ?? "") ? "Windows" : /Android/.test(s.user_agent ?? "") ? "Android" : /iPhone|iPad/.test(s.user_agent ?? "") ? "iOS" : /Mac OS/.test(s.user_agent ?? "") ? "macOS" : /Linux/.test(s.user_agent ?? "") ? "Linux" : "";
                return (
                  <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="text-ink-500">{mobile ? <Smartphone className="h-6 w-6" /> : <Monitor className="h-6 w-6" />}</span>
                    <div className="flex-1"><p className="font-semibold">{browser}{os && ` on ${os}`} {s.id === sid && <Tag tone="jama">This device</Tag>}</p><p className="text-[15px] text-ink-600">Signed in {dateTime(s.created_at)} and last active {dateTime(s.last_seen_at)}</p></div>
                    {s.id !== sid && <form action={revokeSessionAction}><input type="hidden" name="session_id" value={s.id} /><button className={btn("danger", "sm")}>Sign out</button></form>}
                  </li>
                );
              })}
            </ul>
          </Sheet>
        )}
      </div>
    </Desk>
  );
}
