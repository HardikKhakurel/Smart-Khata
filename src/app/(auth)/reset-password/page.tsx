import Link from "next/link";
import { ResetForm } from "@/components/auth/forms";
import { devOtpFor, findUserByLogin } from "@/lib/auth";

export const metadata = { title: "Set a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ login?: string }> }) {
  const { login = "" } = await searchParams;
  const user = login ? await findUserByLogin(login) : undefined;
  return (
    <>
      <h1 className="text-[28px] font-extrabold tracking-tight">Enter your code</h1>
      <p className="mt-1.5 mb-8 text-[15px] text-ink-500">If <b className="text-ink-800">{login || "that account"}</b> is registered, a code is on its way. It expires in 10 minutes.</p>
      <ResetForm login={login} devOtp={user ? await devOtpFor(user.id, "reset_password") : undefined} />
      <p className="mt-8 text-center text-sm text-ink-500"><Link href="/forgot-password" className="font-bold text-ink-900 hover:underline">Send another code</Link></p>
    </>
  );
}
