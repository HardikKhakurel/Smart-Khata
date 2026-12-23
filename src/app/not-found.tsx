import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { btn } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[80dvh] max-w-md flex-col items-start justify-center px-6">
      <LogoMark size={52} />
      <h1 className="mt-5 text-[32px] leading-tight font-semibold">This page isn&apos;t in the khata</h1>
      <p className="mt-1 text-lg text-ink-600">The link may be wrong, or the khata was archived.</p>
      <Link href="/dashboard" className={btn("primary", "lg", "mt-6")}>Go to today&apos;s page</Link>
    </div>
  );
}
