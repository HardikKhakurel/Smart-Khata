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
      <h1 className="text-[34px] leading-tight font-semibold">Start your digital khata</h1>
      <p className="mt-1 mb-7 text-lg text-ink-600">Two minutes to set up. No accounting knowledge needed.</p>
      <SignupForm />
      <p className="mt-7 text-ink-600">
        Already have an account? <Link href="/login" className="font-medium text-pen underline-offset-3 hover:underline">Log in</Link>
      </p>
    </>
  );
}

