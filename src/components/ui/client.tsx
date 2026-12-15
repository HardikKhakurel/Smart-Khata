"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { X, Loader2 } from "lucide-react";
import { btn, clsx, type BtnVariant } from "./index";

export function SubmitButton({ children, variant = "primary", size = "md", className, pendingText }: { children: ReactNode; variant?: BtnVariant; size?: "sm" | "md" | "lg"; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={btn(variant, size, className)}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

/** Accessible modal built on <dialog>. */
export function Modal({ open, onClose, title, subtitle, children, tone, wide }: { open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; children: ReactNode; tone?: "jama" | "udhar"; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={clsx(
        "m-auto w-[calc(100%-2rem)] rounded-3xl border-0 bg-white p-0 text-ink-900 shadow-[var(--shadow-lift)] backdrop:bg-ink-950/40 backdrop:backdrop-blur-[2px] open:animate-pop",
        wide ? "max-w-2xl" : "max-w-md",
      )}
    >
      {open && (
        <div>
          <div className={clsx("flex items-start justify-between gap-4 px-6 pt-6 pb-4", tone === "jama" && "bg-gradient-to-b from-jama-50", tone === "udhar" && "bg-gradient-to-b from-udhar-50")}>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
              {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
            </div>
            <button type="button" onClick={onClose} className="-mr-2 rounded-full p-2 text-ink-500 hover:bg-ink-100" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="px-6 pb-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
