import Link from "next/link";
import { ResetForm } from "@/components/auth/forms";
import { devOtpFor, findUserByLogin } from "@/lib/auth";

export const metadata = { title: "Set a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ login?: string }> }) {
  const { login = "" } = await searchParams;
  const user = login ? await findUserByLogin(login) : undefined;
  return (
    <>
      <h1 className="text-[34px] leading-tight font-semibold">Enter your code</h1>
      <p className="mt-1 mb-7 text-lg text-ink-600">If <b className="text-ink-800">{login || "that account"}</b> is registered, a code is on its way. It expires in 10 minutes.</p>
      <ResetForm login={login} devOtp={user ? await devOtpFor(user.id, "reset_password") : undefined} />
      <p className="mt-7 text-ink-600"><Link href="/forgot-password" className="font-medium text-pen underline-offset-3 hover:underline">Send another code</Link></p>
    </>
  );
}
