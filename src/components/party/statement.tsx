import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { getParty, ledgerFor, type PartyType } from "@/lib/ledger";
import { StatementView } from "./statement-view";
import { AutoPrint, PrintButton } from "./print";

export async function StatementPage({ type, id, sp }: { type: PartyType; id: number; sp: { from?: string; to?: string; print?: string } }) {
  const { business } = await requireBusiness();
  const party = await getParty(business.id, id);
  if (!party || party.type !== type) notFound();
  const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const range = { from: valid(sp.from), to: valid(sp.to) };
  return (
    <div>
      <div className="no-print mb-4 flex items-center justify-between">
        <Link href={`/${type}s/${id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> {party.name}</Link>
        <PrintButton />
      </div>
      <StatementView business={business} party={party} ledger={await ledgerFor(party, range)} range={range} />
      {sp.print && <AutoPrint />}
    </div>
  );
}
