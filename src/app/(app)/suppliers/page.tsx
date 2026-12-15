import { PartyListPage } from "@/components/party/list-page";

export const metadata = { title: "Suppliers" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string; sort?: string }> }) {
  return <PartyListPage type="supplier" sp={await searchParams} />;
}
