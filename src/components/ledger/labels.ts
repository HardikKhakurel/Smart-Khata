export function kindLabelServer(kind: "credit" | "payment", partyType: "customer" | "supplier") {
  if (partyType === "customer") return kind === "credit" ? "Udhar given" : "Jama received";
  return kind === "credit" ? "Purchase on credit" : "Payment made";
}
