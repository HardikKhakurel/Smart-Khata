import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/forms";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getUser()) redirect("/dashboard");
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-[28px] font-extrabold tracking-tight">Namaste! Welcome back</h1>
      <p className="mt-1.5 mb-8 text-[15px] text-ink-500">Log in to open your khata.</p>
      {process.env.SHOW_DEMO_LOGIN !== "false" && (
        <div className="mb-6 rounded-2xl border border-dashed border-jama-400 bg-jama-50 px-4 py-3 text-sm text-jama-700">
          <b>Just looking around?</b> Log in to the demo shop with <span className="font-mono font-bold">9800000000</span> and password <span className="font-mono font-bold">demo1234</span>.
        </div>
      )}
      <LoginForm next={next} />
      <p className="mt-8 text-center text-sm text-ink-500">
        New to Smart Khata? <Link href="/signup" className="font-bold text-ink-900 hover:underline">Create a free account</Link>
      </p>
    </>
  );
}
