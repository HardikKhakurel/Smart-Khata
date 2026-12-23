import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { getParty } from "@/lib/ledger";
import { PartyFormPage } from "@/components/party/party-form-page";

export const metadata = { title: "Edit supplier" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { business } = await requireBusiness();
  const party = await getParty(business.id, Number((await params).id));
  if (!party || party.type !== "supplier") notFound();
  return <PartyFormPage type="supplier" party={party} />;
}
