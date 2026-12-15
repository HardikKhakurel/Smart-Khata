"use client";

import { useEffect } from "react";
import { Printer } from "lucide-react";
import { btn } from "@/components/ui";

export function AutoPrint() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, []);
  return null;
}

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className={btn("primary")}>
      <Printer className="h-4 w-4" /> Print or save as PDF
    </button>
  );
}
