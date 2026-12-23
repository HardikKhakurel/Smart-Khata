import { PartyFrame } from "@/components/party/party-frame";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PartyFrame type="customer">{children}</PartyFrame>;
}
