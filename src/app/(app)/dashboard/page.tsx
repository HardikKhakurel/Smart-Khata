import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import { dashboardData } from "@/lib/dashboard";
import { listTxns } from "@/lib/ledger";
import { parseRange } from "@/lib/range";
import { todayLocal } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Alert, Sheet, clsx, linkCls } from "@/components/ui";
import { Amount } from "@/components/ui/client";
import { DateFilter } from "@/components/dashboard/date-filter";
import { BusinessCharts } from "@/components/dashboard/charts";
import { Standing } from "@/components/dashboard/standing";
import { EntryTable } from "@/components/ledger/entry-table";
import { QuickEntry } from "@/components/ledger/quick-entry";
import { WriteButtons } from "@/components/ledger/write-buttons";
import { Desk } from "@/components/shell/mobile-cover";

export const metadata = { title: "Today" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string; welcome?: string }> }) {
  const sp = await searchParams;
  const { business } = await requireBusiness();
  const range = parseRange(sp);
  const [d, inRange] = await Promise.all([dashboardData(business.id, range), listTxns(business.id, { from: range.from, to: range.to, limit: 30 })]);
  // A quiet morning still shows the last few entries instead of an empty page.
  const latest = inRange.length ? inRange : await listTxns(business.id, { limit: 6 });
  const cur = business.currency;
  const L = (k: string) => t(business.language, k);
  const isToday = range.key === "today";
  const date = new Date(todayLocal() + "T00:00:00").toLocaleDateString(business.language === "ne" ? "ne-NP" : "en-GB", { weekday: "long", day: "numeric", month: "long" });
  const vs = d.prevCollections ? Math.round(((d.collections.s - d.prevCollections) / d.prevCollections) * 100) : null;

  return (
    <Desk>
      {sp.welcome && <div className="mb-5"><Alert tone="jama">Your khata is ready. Write your first entry below, or add a customer.</Alert></div>}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="text-[28px] leading-tight font-semibold">{date}</h1>
        <DateFilter current={range.key} from={range.from} to={range.to} />
      </div>

      <QuickEntry />
      <div className="mt-2 mb-7"><WriteButtons /></div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(17rem,1fr)]">
        <Sheet className="order-2 lg:order-1">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-5 pt-4 pb-4 sm:grid-cols-4">
            {[
              { k: L("Collections"), v: d.collections.s, tone: "text-jama-600" },
              { k: L("Udhar given"), v: d.udharGiven.s, tone: "text-udhar-600" },
              { k: L("Expenses"), v: d.expenses.s, tone: "" },
              { k: L("Paid to suppliers"), v: d.supplierPaid.s, tone: "" },
            ].map((s) => (
              <div key={s.k}>
                <dt className="text-[15px] text-ink-600">{s.k}</dt>
                <dd><Amount value={s.v} currency={cur} className={clsx("text-[22px] leading-tight font-semibold", s.tone)} /></dd>
              </div>
            ))}
          </dl>
          {inRange.length ? (
            <EntryTable rows={inRange} currency={cur} when={range.from === range.to ? "time" : "date"} />
          ) : (
            <>
              <p className="border-t border-rule px-5 py-4 text-ink-600">{isToday ? "Nothing written today yet." : "Nothing was written in this period."}{latest.length > 0 && " The latest entries:"}</p>
              {latest.length > 0 && <EntryTable rows={latest} currency={cur} when="date" />}
            </>
          )}
          <p className="flex flex-wrap justify-between gap-2 border-t border-rule px-5 py-3 text-[15px]">
            <Link href={`/ledger?from=${range.from}&to=${range.to}`} className={linkCls}>Open in the ledger</Link>
            {vs !== null && <span className="text-ink-600">Collected {Math.abs(vs)}% {vs >= 0 ? "more" : "less"} than the {range.from === range.to ? "day" : "period"} before</span>}
          </p>
        </Sheet>
        <div className="order-1 lg:order-2"><Standing /></div>
      </div>

      <div className="mt-5"><BusinessCharts daily={d.dailySeries} monthly={d.monthlySeries} currency={cur} /></div>
    </Desk>
  );
}
