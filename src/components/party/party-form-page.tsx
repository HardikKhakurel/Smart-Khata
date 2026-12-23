import type { Party, PartyType } from "@/lib/ledger";
import { BackLink } from "./back-link";
import { PartyForm } from "./party-form";

export function PartyFormPage({ type, party }: { type: PartyType; party?: Party }) {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-4 pb-10 sm:px-8 lg:pt-6">
      <BackLink href={party ? `/${type}s/${party.id}` : `/${type}s`} label={party ? party.name : type === "customer" ? "Customers" : "Suppliers"} />
      <h1 className="mt-2 mb-5 text-[28px] leading-tight font-semibold">{party ? `Edit ${party.name}` : `New ${type}`}</h1>
      <PartyForm type={type} party={party} />
    </div>
  );
}
