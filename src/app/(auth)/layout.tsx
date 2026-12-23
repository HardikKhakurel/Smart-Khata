import Link from "next/link";
import { Logo, LogoMark } from "@/components/logo";

/** The closed khata: cloth cover on the left, first page on the right. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative flex items-center bg-cloth px-5 py-4 text-white lg:flex-col lg:items-start lg:justify-between lg:p-14 lg:pl-20">
        <span aria-hidden className="absolute inset-y-6 left-9 hidden w-0.5 lg:block" style={{ background: "repeating-linear-gradient(to bottom, var(--color-thread) 0 16px, transparent 16px 30px)", opacity: 0.8 }} />
        <Link href="/" className="lg:hidden"><Logo light size={30} /></Link>
        <Link href="/" aria-label="Smart Khata home" className="hidden lg:block"><LogoMark size={64} flat /></Link>
        <div className="hidden lg:block">
          <p className="text-[clamp(3rem,5.2vw,5rem)] leading-[1.05] font-semibold">स्मार्ट खाता</p>
          <p className="mt-3 max-w-sm text-xl text-white/90">Your shop&apos;s udharo, jama and dues, written the way you say them.</p>
        </div>
      </aside>
      <main className="flex flex-1 items-start justify-center bg-white px-5 py-10 sm:px-10 lg:items-center"><div className="w-full max-w-[25rem]">{children}</div></main>
    </div>
  );
}
