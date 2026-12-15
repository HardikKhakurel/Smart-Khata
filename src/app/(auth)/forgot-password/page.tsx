import Link from "next/link";
import { ForgotForm } from "@/components/auth/forms";

export const metadata = { title: "Forgot password" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="text-[28px] font-extrabold tracking-tight">Reset your password</h1>
      <p className="mt-1.5 mb-8 text-[15px] text-ink-500">We&apos;ll send a code to the mobile number on your account.</p>
      <ForgotForm />
      <p className="mt-8 text-center text-sm text-ink-500"><Link href="/login" className="font-bold text-ink-900 hover:underline">Back to log in</Link></p>
    </>
  );
}
