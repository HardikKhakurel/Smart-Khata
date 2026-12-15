import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { PartyForm } from "@/components/party/party-form";

export const metadata = { title: "Add supplier" };

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader back={<Link href="/suppliers" className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> Suppliers</Link>} title="Add supplier" />
      <Card className="p-6"><PartyForm type="supplier" /></Card>
    </div>
  );
}
