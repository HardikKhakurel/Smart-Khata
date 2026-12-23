import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Anek (Ek Type, OFL): one family drawn for both scripts, so नेपाली and English sit together naturally.
// The overrides centre capitals in the line. As shipped, text rides high inside buttons.
const latin = localFont({
  src: "./fonts/anek-latin.woff2", variable: "--font-anek", weight: "400 600", display: "swap",
  declarations: [{ prop: "font-stretch", value: "90% 100%" }, { prop: "ascent-override", value: "110%" }, { prop: "descent-override", value: "53%" }],
});
const devanagari = localFont({
  src: "./fonts/anek-devanagari.woff2", variable: "--font-anek-deva", weight: "400 600", display: "swap", preload: false,
  declarations: [{ prop: "unicode-range", value: "U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20B9, U+25CC, U+A8E0-A8FF" }, { prop: "ascent-override", value: "110%" }, { prop: "descent-override", value: "53%" }],
});

export const metadata: Metadata = {
  title: { default: "Smart Khata: your shop's udharo khata", template: "%s · Smart Khata" },
  description: "Keep your shop's udharo and jama ledger, customers, suppliers and daily cash in one simple place.",
};

export const viewport: Viewport = { themeColor: "#8c1a2b", interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${latin.variable} ${devanagari.variable} h-full`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
