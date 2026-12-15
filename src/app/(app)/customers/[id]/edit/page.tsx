import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { getParty } from "@/lib/ledger";
import { Card, PageHeader } from "@/components/ui";
import { PartyForm } from "@/components/party/party-form";

export const metadata = { title: "Edit customer" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { business } = await requireBusiness();
  const party = await getParty(business.id, Number((await params).id));
  if (!party || party.type !== "customer") notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader back={<Link href={`/customers/${party.id}`} className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> {party.name}</Link>} title={`Edit ${party.name}`} />
      <Card className="p-6"><PartyForm type="customer" party={party} /></Card>
    </div>
  );
}
