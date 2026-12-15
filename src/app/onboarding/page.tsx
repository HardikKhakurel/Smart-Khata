import { redirect } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { OnboardingForm } from "@/components/business/business-form";
import { Steps } from "@/components/auth/steps";
import { businessesFor, requireUser } from "@/lib/auth";

export const metadata = { title: "Set up your shop" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const user = await requireUser();
  if (!user.phone_verified_at) redirect("/verify");
  const { new: isNew } = await searchParams;
  const existing = await businessesFor(user.id);
  if (existing.length && !isNew) redirect("/dashboard");
  return (
    <div className="min-h-screen bg-canvas">
      <header className="flex items-center justify-between px-6 py-5">
        <Logo />
        {existing.length > 0 && <Link href="/dashboard" className="text-sm font-semibold text-ink-600 hover:text-ink-900">Cancel</Link>}
      </header>
      <main className="mx-auto max-w-lg px-5 pt-4 pb-16">
        {!existing.length && <Steps at={3} />}
        <h1 className="text-[28px] font-extrabold tracking-tight">{existing.length ? "Add another business" : `Welcome, ${user.name.split(" ")[0]}!`}</h1>
        <p className="mt-1.5 mb-8 text-[15px] text-ink-500">{existing.length ? "Each business keeps its own customers, suppliers and ledger." : "Tell us a little about your shop. Three quick steps."}</p>
        <div className="rounded-3xl border border-ink-100 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
          <OnboardingForm />
        </div>
      </main>
    </div>
  );
}
