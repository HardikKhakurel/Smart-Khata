import { notFound } from "next/navigation";
import { get } from "@/lib/db";
import type { Business } from "@/lib/auth";
import { getPartyByShareToken, ledgerFor } from "@/lib/ledger";
import { StatementView } from "@/components/party/statement-view";
import { Logo } from "@/components/logo";
import { PrintButton } from "@/components/party/print";

export const metadata = { title: "Your khata", robots: { index: false } };

// Public, read-only statement shared with a customer or supplier.
export default async function SharedLedger({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const party = /^[\w-]{10,30}$/.test(token) ? await getPartyByShareToken(token) : undefined;
  if (!party || party.archived_at) notFound();
  const business = (await get<Business>(`SELECT * FROM businesses WHERE id = ?`, party.business_id))!;
  return (
    <div className="min-h-dvh px-3 py-6 sm:px-4 sm:py-8">
      <div className="mx-auto mb-5 flex max-w-3xl items-center justify-between no-print">
        <Logo size={30} />
        <PrintButton />
      </div>
      <StatementView business={business} party={party} ledger={await ledgerFor(party)} range={{}} />
      <p className="mt-6 text-center text-[15px] text-ink-600 no-print">This is a read-only copy shared by {business.name}.</p>
    </div>
  );
}
