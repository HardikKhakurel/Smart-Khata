import Link from "next/link";
import { ForgotForm } from "@/components/auth/forms";

export const metadata = { title: "Forgot password" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="text-[34px] leading-tight font-semibold">Reset your password</h1>
      <p className="mt-1 mb-7 text-lg text-ink-600">We&apos;ll send a code to the mobile number on your account.</p>
      <ForgotForm />
      <p className="mt-7 text-ink-600"><Link href="/login" className="font-medium text-pen underline-offset-3 hover:underline">Back to log in</Link></p>
    </>
  );
}
