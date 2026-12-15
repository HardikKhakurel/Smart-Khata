import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], display: "swap" });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"], weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Smart Khata: digital udharo khata", template: "%s · Smart Khata" },
  description: "Keep your shop's udharo and jama ledger, customers, suppliers and daily cash in one simple place.",
};

export const viewport: Viewport = { themeColor: "#0B1B33" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${devanagari.variable} h-full`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
