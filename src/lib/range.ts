// Date range parsing for ?range=today|yesterday|week|month|custom&from=&to=
import { todayLocal } from "./format";

export type RangeKey = "today" | "yesterday" | "week" | "month" | "custom";
export type DateRange = { key: RangeKey; from: string; to: string; label: string };

const iso = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export function parseRange(sp: { range?: string; from?: string; to?: string }, fallback: RangeKey = "today"): DateRange {
  const today = todayLocal();
  const t = new Date(today + "T00:00:00");
  const key = (["today", "yesterday", "week", "month", "custom"].includes(sp.range ?? "") ? sp.range : fallback) as RangeKey;
  const valid = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
  switch (key) {
    case "yesterday": {
      const y = new Date(t);
      y.setDate(y.getDate() - 1);
      return { key, from: iso(y), to: iso(y), label: "Yesterday" };
    }
    case "week": {
      const s = new Date(t);
      s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); // Monday
      return { key, from: iso(s), to: today, label: "This week" };
    }
    case "month": {
      const s = new Date(t.getFullYear(), t.getMonth(), 1);
      return { key, from: iso(s), to: today, label: "This month" };
    }
    case "custom": {
      if (valid(sp.from) && valid(sp.to)) {
        const [from, to] = sp.from! <= sp.to! ? [sp.from!, sp.to!] : [sp.to!, sp.from!];
        return { key, from, to, label: `${from} → ${to}` };
      }
      return { key: "today", from: today, to: today, label: "Today" };
    }
    default:
      return { key: "today", from: today, to: today, label: "Today" };
  }
}

export function daysBetween(from: string, to: string) {
  const out: string[] = [];
  const d = new Date(from + "T00:00:00");
  const end = new Date(to + "T00:00:00");
  while (d <= end && out.length < 400) {
    out.push(iso(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function addDays(day: string, n: number) {
  const d = new Date(day + "T00:00:00");
  d.setDate(d.getDate() + n);
  return iso(d);
}
