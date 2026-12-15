import Link from "next/link";
import { ArrowRight, BellRing, BookOpenText, FileDown, History, Languages, LineChart, ShieldCheck, Truck, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { getUser } from "@/lib/auth";
import { btn } from "@/components/ui";

const FEATURES = [
  { icon: BookOpenText, title: "A real bahi khata", body: "Every customer gets their own ledger with opening balance, udhar, jama and a running balance on every line." },
  { icon: Languages, title: "Write it how you say it", body: "“ram lai 500 udharo”, “sita le 1200 tiryo”, or राम लाई ५०० उधारो. Smart Khata understands and asks before saving." },
  { icon: History, title: "Nothing silently changes", body: "Edits keep the old values and a reason. Cancelled entries stay on the page, struck through. The audit log can't be edited." },
  { icon: BellRing, title: "Polite reminders", body: "Send a ready-made reminder in English or Nepali on WhatsApp or SMS, and keep a record of when you asked." },
  { icon: Truck, title: "Suppliers too", body: "Track stock bought on credit and what you've paid, on the same simple ledger." },
  { icon: FileDown, title: "Statements in one tap", body: "PDF, CSV for Excel, a printable ledger, or a read-only link your customer can open." },
  { icon: LineChart, title: "Know your day", body: "Collections, udhar given, expenses and who owes the most, for today, this week or any dates." },
  { icon: Users, title: "More than one shop", body: "Run several businesses from one account and switch between them in a click." },
];

export default async function Home() {
  const user = await getUser();
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          {user ? (
            <Link href="/dashboard" className={btn("primary")}>Open my khata <ArrowRight className="h-4 w-4" /></Link>
          ) : (
            <>
              <Link href="/login" className={btn("ghost")}>Log in</Link>
              <Link href="/signup" className={btn("primary")}>Start free</Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-3 py-1 text-xs font-semibold text-ink-600"><ShieldCheck className="h-3.5 w-3.5 text-jama-600" /> For kirana, wholesale and every local shop</p>
          <h1 className="mt-5 text-[44px] leading-[1.04] font-extrabold tracking-tight text-ink-900 sm:text-[58px]">
            Your udharo khata,<br /><span className="text-jama-600">without the notebook.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-600">Smart Khata keeps track of who owes you, who you owe, and every rupee in between. Type entries the way you talk, in Nepali or English.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={user ? "/dashboard" : "/signup"} className={btn("primary", "lg")}>{user ? "Go to dashboard" : "Create your khata"} <ArrowRight className="h-4 w-4" /></Link>
            {!user && <Link href="/login" className={btn("outline", "lg")}>I have an account</Link>}
          </div>
        </div>

        {/* Product sketch: chat entry + ledger */}
        <div className="relative animate-rise [animation-delay:120ms]">
          <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-jama-100 via-transparent to-udhar-100 blur-2xl" />
          <div className="paper rounded-3xl border border-ink-100 bg-white p-5 shadow-[var(--shadow-lift)]">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e8eefb] text-sm font-bold text-[#2c4c8f]">RT</span><div><p className="font-bold">Ram Bahadur Thapa</p><p className="text-xs text-ink-500">C-0007 · 98XXXXXX21</p></div></div>
              <div className="text-right"><p className="text-[11px] font-semibold text-ink-500">You will get</p><p className="num text-xl font-extrabold text-udhar-600">Rs. 2,350</p></div>
            </div>
            <div className="space-y-2 pl-14">
              {[["12 Dec", "Chamal 5 kg, tel 1 L", "1,450", "", "2,850"], ["13 Dec", "Payment · eSewa", "", "1,000", "1,850"], ["15 Dec", "Chini, chiya patti", "500", "", "2,350"]].map((r) => (
                <div key={r[0]} className="grid grid-cols-[52px_1fr_60px_60px_64px] items-center text-[13px]">
                  <span className="text-xs text-ink-400">{r[0]}</span><span className="truncate font-medium">{r[1]}</span>
                  <span className="num text-right font-bold text-udhar-600">{r[2]}</span><span className="num text-right font-bold text-jama-600">{r[3]}</span><span className="num text-right font-bold">{r[4]}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 space-y-2 rounded-2xl bg-ink-50 p-3">
              <div className="flex justify-end"><span className="rounded-2xl rounded-br-md bg-ink-900 px-3 py-1.5 text-sm text-white">ram lai 500 udharo chini</span></div>
              <div className="flex"><span className="rounded-2xl rounded-bl-md bg-udhar-50 px-3 py-1.5 text-sm text-udhar-700">Saved SK-000124. Ram now owes Rs. 2,350.</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-ink-100 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="max-w-xl text-3xl font-extrabold tracking-tight">Everything the red cloth khata did, and the things it couldn&apos;t.</h2>
          <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-jama-400"><f.icon className="h-5 w-5" /></span>
                <h3 className="mt-4 font-bold">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm text-ink-500">
        <Logo size={26} />
        <p>Built by Software&apos;s For You · Your data stays on your computer.</p>
      </footer>
    </div>
  );
}
