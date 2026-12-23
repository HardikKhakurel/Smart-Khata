import { clsx } from "clsx";

/** The Smart Khata mark: a red cloth-bound khata, stitched down the spine, with a K drawn in thread. */
export function LogoMark({ size = 36, className, flat = false }: { size?: number; className?: string; flat?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden>
      {!flat && <rect x="4" y="2" width="40" height="44" rx="5" fill="#8C1A2B" />}
      <path d="M11 7v34" stroke="#F3DCCB" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 5" />
      <path d="M20 13v22M34 13 20.5 25.5M25.5 21.5 35 35" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ size = 34, light = false, className }: { size?: number; light?: boolean; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-2 select-none", className)}>
      <LogoMark size={size} flat={light} />
      <span className={clsx("text-[1.3rem] leading-none font-semibold tracking-[-0.01em]", light ? "text-white" : "text-ink-900")}>Smart Khata</span>
    </span>
  );
}
