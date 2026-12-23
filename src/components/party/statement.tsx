import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { getParty, ledgerFor, type PartyType } from "@/lib/ledger";
import { BackLink } from "./back-link";
import { StatementView } from "./statement-view";
import { AutoPrint, PrintButton } from "./print";

export async function StatementPage({ type, id, sp }: { type: PartyType; id: number; sp: { from?: string; to?: string; print?: string } }) {
  const { business } = await requireBusiness();
  const party = await getParty(business.id, id);
  if (!party || party.type !== type) notFound();
  const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const range = { from: valid(sp.from), to: valid(sp.to) };
  return (
    <div className="px-4 py-6 sm:px-8">
      <div className="no-print mx-auto mb-4 max-w-3xl flex items-center justify-between">
        <BackLink href={`/${type}s/${id}`} label={party.name} />
        <PrintButton />
      </div>
      <StatementView business={business} party={party} ledger={await ledgerFor(party, range)} range={range} />
      {sp.print && <AutoPrint />}
    </div>
  );
}
