import Link from "next/link";
import { Logo } from "@/components/logo";
import { TryKhata } from "@/components/landing/try-khata";
import { btn } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { reminderText } from "@/lib/share";

const SAID = [
  ["ram lai 500 udharo", "Ram took goods worth Rs. 500 on udhar"],
  ["sita le 1,200 tiryo esewa", "Sita paid Rs. 1,200 through eSewa"],
  ["राम लाई ५०० उधारो", "The same, in Devanagari"],
  ["hari 2k jama", "Hari paid Rs. 2,000 in cash"],
];
const REST = [
  ["Every customer has their own page", "Udhar on one side, jama on the other, and the balance after every line. Suppliers get one too."],
  ["Nothing disappears", "Fix a mistake and the old amount is kept with your reason. Cancel an entry and it stays on the page, struck through."],
  ["Statements when they ask", "Send a PDF, print the page, or share a link they can open on their phone but can't change."],
  ["The day at a glance", "What came in, what went out on udhar, what you spent, and who owes the most."],
];

export default async function Home() {
  const user = await getUser();
  return (
    <div className="min-h-dvh bg-white">
      <div className="relative bg-cloth text-white">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 lg:px-8">
          <Logo light />
          <nav className="flex items-center gap-1">
            {user ? <Link href="/dashboard" className="rounded-lg px-3 py-2 font-medium hover:bg-white/10">Open my khata</Link> : <Link href="/login" className="rounded-lg px-3 py-2 font-medium hover:bg-white/10">Log in</Link>}
          </nav>
        </header>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-16 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:px-8 lg:pt-12 lg:pb-24">
          <div>
            <h1 className="text-[clamp(2.75rem,6.4vw,5.25rem)] leading-[1.02] font-semibold tracking-[-0.02em]">Write udharo the way you say it</h1>
            <p className="mt-5 max-w-md text-xl leading-relaxed text-white/90">Smart Khata is the red notebook on your counter, on your phone. It adds up the balance, remembers who owes you, and asks them politely.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={user ? "/dashboard" : "/signup"} className={btn("primary", "lg", "bg-white! text-cloth-deep! hover:bg-thread!")}>{user ? "Open my khata" : "Start your khata"}</Link>
              {!user && <Link href="/login" className="rounded-lg px-4 py-2.5 text-[17px] font-medium hover:bg-white/10">Look around the demo shop</Link>}
            </div>
          </div>
          <TryKhata />
        </section>
        <span aria-hidden className="absolute inset-x-0 bottom-2.5 h-0.5 opacity-80" style={{ background: "repeating-linear-gradient(to right, var(--color-thread) 0 16px, transparent 16px 30px)" }} />
      </div>

      <section className="mx-auto grid max-w-6xl gap-x-14 gap-y-8 px-5 py-16 lg:grid-cols-[1fr_1.5fr] lg:px-8 lg:py-24">
        <div>
          <h2 className="text-[34px] leading-tight font-semibold">नेपाली, English, or somewhere in between</h2>
          <p className="mt-3 max-w-sm text-lg text-ink-600">No forms to learn. It reads back what it understood and shows the new balance before you save.</p>
        </div>
        <dl className="self-center">
          {SAID.map(([a, b]) => (
            <div key={a} className="grid gap-x-6 border-b border-rule py-3.5 sm:grid-cols-2"><dt className="text-[21px] leading-snug font-medium text-pen">{a}</dt><dd className="self-center text-lg text-ink-700">{b}</dd></div>
          ))}
        </dl>
      </section>

      <section className="bg-canvas">
        <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-8 px-5 py-16 lg:grid-cols-[1.5fr_1fr] lg:px-8 lg:py-24">
          <blockquote className="order-2 max-w-lg rounded-2xl rounded-bl-sm bg-[#dcf5d8] px-5 py-4 text-xl leading-relaxed lg:order-1" lang="ne">{reminderText({ name: "राम", balance: 235000, currency: "NPR", business: "लक्ष्मी किराना पसल", lang: "ne" })}</blockquote>
          <div className="order-1 lg:order-2">
            <h2 className="text-[34px] leading-tight font-semibold">Asking for money is awkward. This helps.</h2>
            <p className="mt-3 max-w-sm text-lg text-ink-600">Tap Remind and a polite message is ready for WhatsApp or SMS, in Nepali or English. The khata notes when you sent it.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8 lg:py-24">
        <dl className="grid gap-x-14 gap-y-9 sm:grid-cols-2">
          {REST.map(([a, b]) => <div key={a}><dt className="text-2xl leading-snug font-semibold">{a}</dt><dd className="mt-1.5 max-w-md text-lg text-ink-600">{b}</dd></div>)}
        </dl>
        {!user && <Link href="/signup" className={btn("primary", "lg", "mt-12")}>Start your khata</Link>}
      </section>

      <footer className="border-t border-ink-200"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-7 text-ink-600 lg:px-8"><Logo size={28} /><p>Software&apos;s For You by Hardik Khakurel</p></div></footer>
    </div>
  );
}
