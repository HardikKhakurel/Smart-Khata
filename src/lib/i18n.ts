// A small dictionary for the words shopkeepers see most. English is the source;
// Nepali is used when the business language is "ne".
const ne: Record<string, string> = {
  Dashboard: "ड्यासबोर्ड",
  Customers: "ग्राहकहरू",
  Suppliers: "सप्लायरहरू",
  Ledger: "खाता",
  Expenses: "खर्च",
  Settings: "सेटिङ",
  "Give Udhar": "उधारो दिनुहोस्",
  "Receive Payment": "भुक्तानी लिनुहोस्",
  "Add Customer": "ग्राहक थप्नुहोस्",
  "Add Supplier": "सप्लायर थप्नुहोस्",
  "Add Expense": "खर्च थप्नुहोस्",
  "Create Bill": "बिल बनाउनुहोस्",
  "Add Product": "सामान थप्नुहोस्",
  "To receive": "लिनुपर्ने",
  "To pay": "दिनुपर्ने",
  Collections: "असुली",
  "Udhar given": "दिएको उधारो",
  Udhar: "उधारो",
  Jama: "जम्मा",
  Today: "आज",
  Yesterday: "हिजो",
  "This week": "यो हप्ता",
  "This month": "यो महिना",
  Custom: "आफैँ छान्नुहोस्",
  "Log out": "लग आउट",
  "Quick entry": "छिटो इन्ट्री",
};

export type Lang = "en" | "ne";
export function t(lang: Lang | string | undefined, key: string) {
  return lang === "ne" ? (ne[key] ?? key) : key;
}
