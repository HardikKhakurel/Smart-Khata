// Message builders shared by reminders, WhatsApp sharing and statements.
import { money } from "./format";

export function waNumber(phone: string | null | undefined, currency: string) {
  if (!phone) return null;
  const d = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return d;
  if (d.length === 10 && currency === "NPR" && /^9[78]/.test(d)) return "977" + d;
  if (d.length === 10 && currency === "INR") return "91" + d;
  if (d.length === 10) return (currency === "NPR" ? "977" : "91") + d;
  return d;
}

export function reminderText(opts: { name: string; balance: number; currency: string; business: string; link?: string; lang?: string }) {
  const amt = money(opts.balance, opts.currency);
  if (opts.lang === "ne")
    return `नमस्ते ${opts.name} जी, ${opts.business} मा तपाईंको ${amt} बाँकी छ। सुविधा अनुसार भुक्तानी गरिदिनुहोला। धन्यवाद!${opts.link ? `\nखाता हेर्नुहोस्: ${opts.link}` : ""}`;
  return `Namaste ${opts.name} ji, a friendly reminder from ${opts.business}: your balance due is ${amt}. Please pay at your convenience. Dhanyabad!${opts.link ? `\nSee your khata: ${opts.link}` : ""}`;
}

export function shareText(opts: { name: string; balance: number; currency: string; business: string; type: "customer" | "supplier"; link: string }) {
  const b = opts.balance;
  const amt = money(Math.abs(b), opts.currency);
  const line =
    b === 0 ? "Your account is fully settled." : opts.type === "customer" ? (b > 0 ? `Balance due: ${amt}` : `Advance with us: ${amt}`) : b > 0 ? `We owe you: ${amt}` : `Advance paid to you: ${amt}`;
  return `${opts.business}: khata for ${opts.name}\n${line}\nFull statement: ${opts.link}`;
}
