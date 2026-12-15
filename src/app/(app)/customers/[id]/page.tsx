import { PartyDetailPage } from "@/components/party/detail-page";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; to?: string }> }) {
  return <PartyDetailPage type="customer" id={Number((await params).id)} sp={await searchParams} />;
}
