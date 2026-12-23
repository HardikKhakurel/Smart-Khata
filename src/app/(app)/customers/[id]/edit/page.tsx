import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { getParty } from "@/lib/ledger";
import { PartyFormPage } from "@/components/party/party-form-page";

export const metadata = { title: "Edit customer" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { business } = await requireBusiness();
  const party = await getParty(business.id, Number((await params).id));
  if (!party || party.type !== "customer") notFound();
  return <PartyFormPage type="customer" party={party} />;
}
