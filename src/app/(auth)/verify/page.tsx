import { redirect } from "next/navigation";
import { VerifyForm } from "@/components/auth/forms";
import { devOtpFor, getUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { Steps } from "@/components/auth/steps";

export const metadata = { title: "Verify your number" };

export default async function VerifyPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.phone_verified_at) redirect("/dashboard");
  return (
    <>
      <Steps at={2} />
      <h1 className="text-[28px] font-extrabold tracking-tight">Verify your mobile</h1>
      <p className="mt-1.5 mb-8 text-[15px] text-ink-500">Enter the 6-digit code we sent. It keeps your khata safe if you lose your password.</p>
      <VerifyForm phone={user.phone} devOtp={await devOtpFor(user.id, "verify_phone")} />
      <form action={logoutAction} className="mt-8 text-center">
        <button className="text-xs text-ink-400 hover:text-ink-700">Wrong number? Log out and start again</button>
      </form>
    </>
  );
}
