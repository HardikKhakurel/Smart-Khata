import { clsx } from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { initials, money } from "@/lib/format";

export { clsx };

const btnBase =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-jama-400";
const btnVariants = {
  primary: "bg-ink-900 text-white hover:bg-ink-800 shadow-sm",
  jama: "bg-jama-600 text-white hover:bg-jama-700 shadow-sm",
  udhar: "bg-udhar-600 text-white hover:bg-udhar-700 shadow-sm",
  outline: "border border-ink-200 bg-white text-ink-800 hover:bg-ink-50 hover:border-ink-300",
  ghost: "text-ink-700 hover:bg-ink-100",
  danger: "border border-udhar-100 bg-udhar-50 text-udhar-700 hover:bg-udhar-100",
};
const btnSizes = { sm: "h-8 px-3 text-[13px]", md: "h-10 px-4 text-sm", lg: "h-12 px-5 text-[15px]" };

export type BtnVariant = keyof typeof btnVariants;
export function btn(variant: BtnVariant = "primary", size: keyof typeof btnSizes = "md", extra?: string) {
  return clsx(btnBase, btnVariants[variant], btnSizes[size], extra);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: BtnVariant; size?: keyof typeof btnSizes }) {
  return <button className={btn(variant, size, className)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: BtnVariant; size?: keyof typeof btnSizes }) {
  return <Link className={btn(variant, size, className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={clsx("rounded-[var(--radius-card)] border border-ink-100 bg-white shadow-[var(--shadow-card)]", className)} {...props} />;
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
      <div>
        <h3 className="text-[15px] font-bold text-ink-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[13px] text-ink-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export const inputCls =
  "w-full rounded-xl border border-ink-200 bg-white px-3.5 h-11 text-[15px] text-ink-900 placeholder:text-ink-400 transition focus:border-ink-700 focus:outline-none focus:ring-4 focus:ring-ink-100 disabled:bg-ink-50";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={clsx(inputCls, className)} {...props} />;
}
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={clsx(inputCls, "h-auto min-h-20 py-2.5", className)} {...props} />;
}
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={clsx(inputCls, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%235a7294%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:14px] bg-[right_14px_center] bg-no-repeat pr-9", className)} {...props} />;
}

export function Field({ label, hint, error, children, className }: { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink-700">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-udhar-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-ink-500">{hint}</span> : null}
    </label>
  );
}

export function Badge({ tone = "ink", children, className }: { tone?: "ink" | "jama" | "udhar" | "saffron"; children: ReactNode; className?: string }) {
  const tones = {
    ink: "bg-ink-100 text-ink-700",
    jama: "bg-jama-100 text-jama-700",
    udhar: "bg-udhar-100 text-udhar-700",
    saffron: "bg-saffron-100 text-[#8a5a12]",
  };
  return <span className={clsx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", tones[tone], className)}>{children}</span>;
}

const AVATAR_COLORS = ["bg-[#e8eefb] text-[#2c4c8f]", "bg-[#e5f6ef] text-[#09734f]", "bg-[#fdeee6] text-[#a64b1c]", "bg-[#f1e9fb] text-[#6b3fa0]", "bg-[#fbeaf0] text-[#a33a63]", "bg-[#e6f4f8] text-[#1f6e86]"];
export function Avatar({ name, size = 40, className }: { name: string; size?: number; className?: string }) {
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length;
  return (
    <span
      className={clsx("inline-flex shrink-0 items-center justify-center rounded-full font-bold", AVATAR_COLORS[idx], className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name) || "?"}
    </span>
  );
}

/** Balance shown with meaning: for customers >0 is "will get", for suppliers >0 is "will give". */
export function BalanceText({ paisa, currency, type, className, showLabel = true }: { paisa: number; currency: string; type: "customer" | "supplier"; className?: string; showLabel?: boolean }) {
  if (paisa === 0) return <span className={clsx("num font-bold text-ink-500", className)}>{money(0, currency)}{showLabel && <span className="ml-1.5 text-xs font-medium">settled</span>}</span>;
  const due = paisa > 0;
  const label = type === "customer" ? (due ? "to receive" : "advance") : due ? "to pay" : "advance paid";
  const tone = type === "customer" ? (due ? "text-udhar-600" : "text-jama-600") : due ? "text-udhar-600" : "text-jama-600";
  return (
    <span className={clsx("num font-bold", tone, className)}>
      {money(Math.abs(paisa), currency)}
      {showLabel && <span className="ml-1.5 text-xs font-medium opacity-80">{label}</span>}
    </span>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-50 text-ink-500">{icon}</div>}
      <p className="text-[15px] font-bold text-ink-900">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-ink-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, back }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back}
        <h1 className="text-[26px] font-extrabold tracking-tight text-ink-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Alert({ tone = "udhar", children }: { tone?: "udhar" | "jama" | "saffron"; children: ReactNode }) {
  const tones = {
    udhar: "border-udhar-100 bg-udhar-50 text-udhar-700",
    jama: "border-jama-100 bg-jama-50 text-jama-700",
    saffron: "border-saffron-100 bg-saffron-100/50 text-[#7a4f0f]",
  };
  return <div className={clsx("rounded-xl border px-3.5 py-2.5 text-sm font-medium", tones[tone])}>{children}</div>;
}
