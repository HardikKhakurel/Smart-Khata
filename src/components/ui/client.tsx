"use client";

import { useEffect, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, X } from "lucide-react";
import { money } from "@/lib/format";
import { btn, clsx, plain, type BtnVariant } from "./index";

export function SubmitButton({ children, variant = "primary", size = "md", className, pendingText, busy }: { children: ReactNode; variant?: BtnVariant; size?: "sm" | "md" | "lg"; className?: string; pendingText?: string; /** For forms that submit through onSubmit, which useFormStatus cannot see. */ busy?: boolean }) {
  const status = useFormStatus();
  const pending = busy || status.pending;
  return (
    <button type="submit" disabled={pending} className={btn(variant, size, className)}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Money that counts to its new value when it changes, so a saved entry is visibly felt in the balance. */
export function Amount({ value, currency = "NPR", bare, className }: { value: number; currency?: string; bare?: boolean; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  const fmt = (v: number) => (bare ? plain(v, currency) : money(v, currency));
  useIsoLayoutEffect(() => {
    const from = prev.current;
    prev.current = value;
    const node = el.current;
    if (!node || from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const show = (v: number) => (node.textContent = bare ? plain(v, currency) : money(v, currency));
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 500));
      show(p === 1 ? value : Math.round((from + (value - from) * (1 - (1 - p) ** 3)) / 100) * 100);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    show(from);
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); show(value); };
  }, [value, currency, bare]);
  return <span ref={el} className={clsx("num", className)}>{fmt(value)}</span>;
}

/** A switch between a few choices. The thumb slides to the one you pick. */
export function Segmented<T extends string>({ options, value, onChange, label, tone, className }: { options: { value: T; label: ReactNode }[]; value: T | null; onChange: (v: T) => void; label: string; tone?: (v: T) => string; className?: string }) {
  const i = options.findIndex((o) => o.value === value);
  return (
    <div role="group" aria-label={label} className={clsx("relative grid h-10 rounded-lg bg-ink-900/8 p-[3px]", className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {i >= 0 && (
        <span aria-hidden className={clsx("absolute inset-y-[3px] left-[3px] rounded-md transition-[transform,background-color] duration-200 ease-[var(--ease-out-soft)]", tone && value ? tone(value) : "bg-white shadow-[0_1px_2px_rgb(14_17_32/0.16)]")} style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${i * 100}%)` }} />
      )}
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} className={clsx("relative z-1 truncate rounded-md px-2.5 text-[15px] font-medium transition-colors duration-150", o.value === value ? (tone ? "text-white" : "text-ink-900") : "text-ink-600 hover:text-ink-900")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Built on <dialog>. On phones it is a sheet you can pull down to close. */
export function Modal({ open, onClose, title, note, children }: { open: boolean; onClose: () => void; title: ReactNode; note?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.style.removeProperty("--drag"); d.showModal(); }
    if (!open && d.open) d.close();
  }, [open]);

  const drag = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("button")) return;
      start.current = e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
      ref.current!.dataset.dragging = "true";
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (start.current !== null) ref.current!.style.setProperty("--drag", `${Math.max(0, e.clientY - start.current)}px`);
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => end(e.clientY),
    onPointerCancel: () => end(null),
  };
  function end(y: number | null) {
    if (start.current === null) return;
    const far = y !== null && y - start.current > 90;
    start.current = null;
    delete ref.current!.dataset.dragging;
    if (far) onClose();
    else ref.current!.style.removeProperty("--drag");
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      onClick={(e) => (e.target as HTMLElement).closest("a[href^='/']:not([target])") && onClose()}
      className="panel fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border-0 bg-white p-0 text-ink-900 shadow-[var(--shadow-float)] sm:inset-0 sm:m-auto sm:h-fit sm:max-w-[27rem] sm:rounded-xl"
    >
      <div>
        <div {...drag} className="sticky top-0 z-10 touch-none bg-white px-5 pt-2 pb-3 sm:touch-auto sm:pt-5">
          <span aria-hidden className="mx-auto mb-2 block h-1 w-10 rounded-full bg-ink-200 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-[22px] leading-tight font-semibold">{title}</h2>
              {note && <p className="mt-0.5 text-[15px] text-ink-600">{note}</p>}
            </div>
            <button type="button" onClick={onClose} className="-mt-1 -mr-2 rounded-lg p-2 text-ink-500 hover:bg-ink-50 hover:text-ink-900" aria-label="Close"><X className="h-5 w-5" /></button>
          </div>
        </div>
        <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </dialog>
  );
}

/** A small menu that closes on outside click or Escape. */
export function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: globalThis.PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", h);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("pointerdown", h); document.removeEventListener("keydown", k); };
  }, [open, close]);
  return ref;
}
export const menuCls = "menu absolute z-40 min-w-56 rounded-lg border border-ink-200 bg-white p-1 text-ink-900 shadow-[var(--shadow-float)]";
export const menuItem = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-base hover:bg-ink-50 [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:text-ink-500";
