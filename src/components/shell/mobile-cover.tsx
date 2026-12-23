"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { clsx } from "@/components/ui";

/** The cloth cover as a phone header. An open khata has its own header, so it steps aside there. */
export function MobileCover({ name, children }: { name: string; children: ReactNode }) {
  const inKhata = /^\/(customers|suppliers)\/./.test(usePathname());
  return (
    <header className={clsx("no-print relative z-40 flex h-15 items-center justify-between bg-cloth px-4 text-white lg:hidden", inKhata && "hidden")}>
      <span className="truncate text-xl font-semibold">{name}</span>
      {children}
      <span aria-hidden className="absolute inset-x-2 bottom-[3px] h-px opacity-75" style={{ background: "repeating-linear-gradient(to right, var(--color-thread) 0 9px, transparent 9px 17px)" }} />
    </header>
  );
}

export function Desk({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("mx-auto max-w-6xl px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-14", className)}>{children}</div>;
}
