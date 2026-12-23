export type Kind = "credit" | "payment";
export type PartyKind = "customer" | "supplier";

export function kindLabel(kind: Kind, partyType: PartyKind) {
  if (partyType === "customer") return kind === "credit" ? "Udhar given" : "Jama received";
  return kind === "credit" ? "Bought on credit" : "Paid to supplier";
}

/** What to show when an entry has no description. */
export function entryTitle(e: { description: string | null; kind: Kind; method: string | null }, partyType: PartyKind, methodLabel: (m: string | null) => string) {
  return e.description || (e.kind === "payment" ? `Paid by ${methodLabel(e.method).toLowerCase().replace("esewa / khalti", "eSewa or Khalti").replace("upi / qr", "QR")}` : partyType === "customer" ? "Udhar" : "Stock on credit");
}
