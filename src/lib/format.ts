// Shared formatting helpers (safe on server and client).

export const CURRENCIES: Record<string, { symbol: string; label: string; locale: string }> = {
  NPR: { symbol: "Rs.", label: "Nepali Rupee (Rs.)", locale: "en-IN" },
  INR: { symbol: "₹", label: "Indian Rupee (₹)", locale: "en-IN" },
  USD: { symbol: "$", label: "US Dollar ($)", locale: "en-US" },
  BDT: { symbol: "৳", label: "Bangladeshi Taka (৳)", locale: "en-IN" },
  PKR: { symbol: "Rs", label: "Pakistani Rupee (Rs)", locale: "en-IN" },
  LKR: { symbol: "Rs", label: "Sri Lankan Rupee (Rs)", locale: "en-IN" },
};

/** Formats integer paisa as money, e.g. 1234550 -> "Rs. 12,345.50". */
export function money(paisa: number, currency = "NPR", opts: { sign?: boolean } = {}) {
  const c = CURRENCIES[currency] ?? CURRENCIES.NPR;
  const abs = Math.abs(paisa) / 100;
  const hasFraction = Math.round(abs * 100) % 100 !== 0;
  const n = abs.toLocaleString(c.locale, {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  });
  const prefix = paisa < 0 ? "-" : opts.sign && paisa > 0 ? "+" : "";
  return `${prefix}${c.symbol} ${n}`;
}

/** Compact form for chart axes: Rs. 1.2L, Rs. 45K */
export function moneyShort(paisa: number, currency = "NPR") {
  const c = CURRENCIES[currency] ?? CURRENCIES.NPR;
  const v = paisa / 100;
  const a = Math.abs(v);
  let s: string;
  if (a >= 1e7) s = (v / 1e7).toFixed(1) + "Cr";
  else if (a >= 1e5) s = (v / 1e5).toFixed(1) + "L";
  else if (a >= 1e3) s = (v / 1e3).toFixed(1) + "K";
  else s = String(Math.round(v));
  return `${c.symbol}${s.replace(".0", "")}`;
}

/** Parses "1,250.50" or Devanagari digits "१२५०" into paisa. Returns null if invalid. */
export function toPaisa(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const s = devanagariToLatin(String(input)).replace(/[,\s]/g, "").replace(/^(rs\.?|npr|inr|₹|रु\.?|रू\.?)/i, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

export function devanagariToLatin(s: string) {
  return s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
}

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI / QR" },
  { value: "wallet", label: "eSewa / Khalti" },
  { value: "bank", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "other", label: "Other" },
] as const;

export function methodLabel(m: string | null | undefined) {
  return PAYMENT_METHODS.find((p) => p.value === m)?.label ?? "—";
}

export const BUSINESS_CATEGORIES = [
  { value: "kirana", label: "Kirana / General store" },
  { value: "grocery", label: "Grocery" },
  { value: "retail", label: "Retail shop" },
  { value: "wholesale", label: "Wholesaler" },
  { value: "distributor", label: "Distributor" },
  { value: "pharmacy", label: "Pharmacy" },
  { value: "hardware", label: "Hardware" },
  { value: "clothing", label: "Clothing" },
  { value: "restaurant", label: "Restaurant / Cafe" },
  { value: "services", label: "Service provider" },
  { value: "other", label: "Other" },
];

export const EXPENSE_CATEGORIES = [
  "Rent", "Electricity", "Salary", "Transport", "Stock purchase (cash)", "Tea & snacks", "Repairs", "Internet & phone", "Other",
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-15 14:05" -> "15 Dec 2026, 2:05 PM" */
export function dateTime(s: string | null | undefined, withTime = true) {
  if (!s) return "—";
  const [d, t] = s.replace("T", " ").split(" ");
  const [y, m, day] = d.split("-").map(Number);
  let out = `${day} ${MONTHS[m - 1]} ${y}`;
  if (withTime && t) {
    const [hh, mm] = t.split(":").map(Number);
    const ampm = hh >= 12 ? "PM" : "AM";
    out += `, ${((hh + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${ampm}`;
  }
  return out;
}

export function shortDate(s: string) {
  const [, m, day] = s.slice(0, 10).split("-").map(Number);
  return `${day} ${MONTHS[m - 1]}`;
}

export function relativeDay(s: string | null | undefined, today: string) {
  if (!s) return "Never";
  const d = s.slice(0, 10);
  if (d === today) return "Today";
  const diff = Math.round((Date.parse(today) - Date.parse(d)) / 86400000);
  if (diff === 1) return "Yesterday";
  if (diff < 7) return `${diff} days ago`;
  return dateTime(s, false);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

// Nepal is UTC+5:45 all year, with no daylight saving.
const NEPAL_OFFSET_MIN = 345;

/** SQL for the current Nepal time. Hosted servers and databases run on UTC, so "localtime" is wrong there. */
export const SQL_NOW = `datetime('now','+${NEPAL_OFFSET_MIN} minutes')`;

/** "YYYY-MM-DD HH:MM" in Nepal, whatever clock the server or the visitor's device is set to. */
export function nowLocal() {
  return new Date(Date.now() + NEPAL_OFFSET_MIN * 60000).toISOString().slice(0, 16).replace("T", " ");
}
export function todayLocal() {
  return nowLocal().slice(0, 10);
}
