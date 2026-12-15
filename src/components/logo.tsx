import { clsx } from "clsx";

/**
 * The Smart Khata mark: a ledger spine with two strokes that form a "K".
 * The emerald stroke rises (jama, money in); the coral stroke falls (udhar, money out).
 */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden>
      <rect width="48" height="48" rx="13" fill="#0B1B33" />
      <rect x="0.5" y="0.5" width="47" height="47" rx="12.5" stroke="white" strokeOpacity="0.08" />
      <rect x="14" y="11" width="5.5" height="26" rx="2.75" fill="#F4F6F9" />
      <path d="M21.5 24.5 L33.5 12.5" stroke="#31C48D" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M24.5 26 L33.5 35.5" stroke="#E0565F" strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="33.5" cy="12.5" r="1.6" fill="#DEF7EC" />
    </svg>
  );
}

export function Logo({ size = 36, light = false, className }: { size?: number; light?: boolean; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5 select-none", className)}>
      <LogoMark size={size} />
      <span className={clsx("text-[1.15rem] leading-none tracking-tight", light ? "text-white" : "text-ink-900")}>
        <span className="font-medium opacity-80">Smart</span>
        <span className="font-extrabold">Khata</span>
      </span>
    </span>
  );
}
