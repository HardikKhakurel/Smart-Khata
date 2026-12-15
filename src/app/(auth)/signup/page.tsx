import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/forms";
import { getUser } from "@/lib/auth";
import { Steps } from "@/components/auth/steps";

export const metadata = { title: "Create account" };

export default async function SignupPage() {
  if (await getUser()) redirect("/dashboard");
  return (
    <>
      <Steps at={1} />
      <h1 className="text-[28px] font-extrabold tracking-tight">Start your digital khata</h1>
      <p className="mt-1.5 mb-8 text-[15px] text-ink-500">Two minutes to set up. No accounting knowledge needed.</p>
      <SignupForm />
      <p className="mt-8 text-center text-sm text-ink-500">
        Already have an account? <Link href="/login" className="font-bold text-ink-900 hover:underline">Log in</Link>
      </p>
    </>
  );
}

