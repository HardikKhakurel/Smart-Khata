import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { PartyForm } from "@/components/party/party-form";

export const metadata = { title: "Add customer" };

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader back={<Link href="/customers" className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> Customers</Link>} title="Add customer" />
      <Card className="p-6"><PartyForm type="customer" /></Card>
    </div>
  );
}
