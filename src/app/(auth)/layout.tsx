import Link from "next/link";
import { Logo } from "@/components/logo";
import { ShieldCheck, Languages, WifiOff } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-ink-900 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -top-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-jama-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -left-24 h-[26rem] w-[26rem] rounded-full bg-udhar-500/15 blur-3xl" />
        <Link href="/" className="relative"><Logo light /></Link>
        <div className="relative mt-auto max-w-md">
          <p className="text-[13px] font-semibold tracking-[0.2em] text-jama-400 uppercase">Bahi khata, reimagined</p>
          <h2 className="mt-4 text-[40px] leading-[1.08] font-extrabold tracking-tight">
            Every rupee of udharo, <span className="text-jama-400">remembered.</span>
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-300">
            Write it the way you say it: <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[13px] text-white">ram lai 500 udharo</span>. Smart Khata keeps the balance, the history and the reminders.
          </p>
          <ul className="mt-10 space-y-3 text-sm text-ink-200">
            <li className="flex items-center gap-3"><ShieldCheck className="h-4 w-4 text-jama-400" /> Entries are never silently changed. Every edit is logged.</li>
            <li className="flex items-center gap-3"><Languages className="h-4 w-4 text-jama-400" /> English, नेपाली and Romanized Nepali.</li>
            <li className="flex items-center gap-3"><WifiOff className="h-4 w-4 text-jama-400" /> Runs on your own computer. Your data stays with you.</li>
          </ul>
        </div>
        <p className="relative mt-12 text-xs text-ink-500">© {new Date().getFullYear()} Smart Khata · Software&apos;s For You</p>
      </aside>
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px] animate-rise">
          <div className="mb-8 lg:hidden"><Logo /></div>
          {children}
        </div>
      </main>
    </div>
  );
}
