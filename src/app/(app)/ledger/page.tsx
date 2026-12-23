import { requireBusiness } from "@/lib/auth";
import { listTxns, type TxnFilter } from "@/lib/ledger";
import { money } from "@/lib/format";
import { t } from "@/lib/i18n";
import { EmptyState, PageHeader, Sheet } from "@/components/ui";
import { EntryTable } from "@/components/ledger/entry-table";
import { LedgerCsvButton } from "@/components/ledger/ledger-csv";
import { LedgerFilters } from "@/components/ledger/ledger-filters";
import { Desk } from "@/components/shell/mobile-cover";

export const metadata = { title: "Ledger" };

type SP = { q?: string; from?: string; to?: string; type?: string; kind?: string; status?: string };

export default async function LedgerPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { business } = await requireBusiness();
  const d = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const f: TxnFilter = {
    q: sp.q,
    from: d(sp.from),
    to: d(sp.to),
    type: (["customer", "supplier"].includes(sp.type ?? "") ? sp.type : "all") as TxnFilter["type"],
    kind: (["credit", "payment"].includes(sp.kind ?? "") ? sp.kind : "all") as TxnFilter["kind"],
    status: (["active", "reversed"].includes(sp.status ?? "") ? sp.status : "all") as TxnFilter["status"],
    limit: 1000,
  };
  const rows = await listTxns(business.id, f);
  const cur = business.currency;
  const act = rows.filter((r) => r.status === "active");
  const sum = (k: "credit" | "payment") => act.filter((r) => r.kind === k).reduce((a, r) => a + r.amount, 0);

  return (
    <Desk className="max-w-4xl!">
      <PageHeader
        title={t(business.language, "Ledger")}
        note="Every entry, newest first. Cancelled ones stay on the page, struck through."
        actions={<LedgerCsvButton rows={rows.map((r) => ({ txn_at: r.txn_at, ref_no: r.ref_no, party: r.party_name, party_type: r.party_type, kind: r.kind, amount: r.amount, method: r.method, description: r.description, status: r.status }))} />}
      />
      <LedgerFilters>
        <Sheet>
          {rows.length === 0 ? (
            <EmptyState title="No entries match" body="Try more dates, or clear the filters." />
          ) : (
            <>
              <p className="flex flex-wrap gap-x-6 gap-y-1 px-5 py-3.5 text-ink-600">
                <span><b className="num font-semibold text-ink-900">{rows.length}</b> {rows.length === 1 ? "entry" : "entries"}</span>
                <span>Udhar and purchases <b className="num font-semibold text-ink-900">{money(sum("credit"), cur)}</b></span>
                <span>Payments <b className="num font-semibold text-ink-900">{money(sum("payment"), cur)}</b></span>
              </p>
              <EntryTable rows={rows} currency={cur} when="time" byDay />
            </>
          )}
        </Sheet>
      </LedgerFilters>
    </Desk>
  );
}
