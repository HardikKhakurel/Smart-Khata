import { PartyFormPage } from "@/components/party/party-form-page";

export const metadata = { title: "New customer" };

export default function Page() {
  return <PartyFormPage type="customer" />;
}
