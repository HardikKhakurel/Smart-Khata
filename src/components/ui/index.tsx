import { clsx } from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { initials, money } from "@/lib/format";

export { clsx };

const btnBase =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium select-none transition-[background-color,border-color,transform,opacity] duration-100 active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none";
const btnVariants = {
  primary: "bg-ink-900 text-white hover:bg-ink-800",
  jama: "bg-jama-600 text-white hover:bg-jama-700",
  udhar: "bg-udhar-600 text-white hover:bg-udhar-700",
  outline: "border border-ink-200 bg-white text-ink-800 hover:border-ink-300 hover:bg-ink-50",
  ghost: "text-ink-700 hover:bg-ink-900/6",
  danger: "text-udhar-700 hover:bg-udhar-50",
};
const btnSizes = { sm: "h-9 px-3 text-[15px]", md: "h-10 px-4 text-[15px]", lg: "h-12 px-5 text-[17px]" };

export type BtnVariant = keyof typeof btnVariants;
export function btn(variant: BtnVariant = "primary", size: keyof typeof btnSizes = "md", extra?: string) {
  return clsx(btnBase, btnVariants[variant], btnSizes[size], extra);
}

export function Button({ variant = "primary", size = "md", className, ...props }: ComponentProps<"button"> & { variant?: BtnVariant; size?: keyof typeof btnSizes }) {
  return <button className={btn(variant, size, className)} {...props} />;
}

export function LinkButton({ variant = "primary", size = "md", className, ...props }: ComponentProps<typeof Link> & { variant?: BtnVariant; size?: keyof typeof btnSizes }) {
  return <Link className={btn(variant, size, className)} {...props} />;
}

/** A white page on the desk. Used once or twice per screen, not around every number. */
export function Sheet({ className, ...props }: ComponentProps<"section">) {
  return <section className={clsx("sheet", className)} {...props} />;
}

export function SheetHeader({ title, note, action }: { title: ReactNode; note?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 pt-4 pb-3">
      <div>
        <h2 className="text-lg leading-snug font-semibold">{title}</h2>
        {note && <p className="text-[15px] text-ink-500">{note}</p>}
      </div>
      {action}
    </div>
  );
}

export const linkCls = "font-medium text-pen underline-offset-3 hover:underline";

export const inputCls =
  "w-full rounded-lg border border-ink-300 bg-white px-3.5 h-11 text-[17px] text-ink-900 placeholder:text-ink-400 transition-[border-color,box-shadow] duration-100 hover:border-ink-400 focus:border-pen focus:outline-none focus:ring-3 focus:ring-pen/15 disabled:bg-ink-50";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={clsx(inputCls, className)} {...props} />;
}
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={clsx(inputCls, "h-auto min-h-20 py-2.5", className)} {...props} />;
}
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={clsx(inputCls, "select-arrow pr-9", className)} {...props} />;
}

export function Field({ label, hint, error, children, className }: { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="mb-1 block text-[15px] font-medium text-ink-700">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-sm font-medium text-udhar-600">{error}</span> : hint ? <span className="mt-1 block text-sm text-ink-500">{hint}</span> : null}
    </label>
  );
}
export const Optional = () => <span className="font-normal text-ink-500">(optional)</span>;

export function Tag({ tone = "ink", children }: { tone?: "ink" | "jama" | "saffron"; children: ReactNode }) {
  const tones = { ink: "bg-ink-100 text-ink-700", jama: "bg-jama-100 text-jama-700", saffron: "bg-saffron-100 text-saffron-700" };
  return <span className={clsx("inline-flex items-center rounded px-1.5 text-[13px] leading-5 font-medium", tones[tone])}>{children}</span>;
}

/** Initials block for the shop and the signed-in person. Customers are shown by name alone, as in a khata. */
export function Monogram({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  return (
    <span className={clsx("inline-flex shrink-0 items-center justify-center rounded-md leading-none font-semibold", className)} style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {initials(name) || "?"}
    </span>
  );
}

/** What a balance means in words. Customers: positive is owed to the shop. Suppliers: positive is owed by the shop. */
export function balanceWord(paisa: number, type: "customer" | "supplier") {
  if (paisa === 0) return "settled";
  return type === "customer" ? (paisa > 0 ? "to receive" : "advance") : paisa > 0 ? "to pay" : "advance paid";
}
export const balanceTone = (paisa: number) => (paisa > 0 ? "text-udhar-600" : paisa < 0 ? "text-jama-600" : "text-ink-500");

/** A figure inside a ledger column: no currency, because the column is already money. */
export function plain(paisa: number, currency = "NPR") {
  return money(paisa, currency).replace(/^(-?)\D+/, "$1");
}

export function EmptyState({ title, body, action }: { title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="px-5 py-12">
      <p className="text-lg font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-md text-ink-600">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, note, actions }: { title: ReactNode; note?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.01em]">{title}</h1>
        {note && <p className="mt-0.5 max-w-xl text-ink-600">{note}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Alert({ tone = "udhar", children }: { tone?: "udhar" | "jama" | "saffron"; children: ReactNode }) {
  const tones = { udhar: "bg-udhar-50 text-udhar-700", jama: "bg-jama-50 text-jama-700", saffron: "bg-saffron-100/60 text-saffron-700" };
  return <div role={tone === "udhar" ? "alert" : "status"} className={clsx("rounded-lg px-3.5 py-2.5 text-[15px]", tones[tone])}>{children}</div>;
}
