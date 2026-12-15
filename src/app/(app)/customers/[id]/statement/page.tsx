import { StatementPage } from "@/components/party/statement";

export const metadata = { title: "Statement" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; to?: string; print?: string }> }) {
  return <StatementPage type="customer" id={Number((await params).id)} sp={await searchParams} />;
}
