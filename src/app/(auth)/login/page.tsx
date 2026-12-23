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
      <h1 className="text-[34px] leading-tight font-semibold">Namaste</h1>
      <p className="mt-1 mb-7 text-lg text-ink-600">Log in to open your khata.</p>
      <LoginForm next={next} demo={process.env.SHOW_DEMO_LOGIN !== "false"} />
      <p className="mt-7 text-ink-600">
        New here? <Link href="/signup" className="font-medium text-pen underline-offset-3 hover:underline">Start your own khata</Link>
      </p>
    </>
  );
}
