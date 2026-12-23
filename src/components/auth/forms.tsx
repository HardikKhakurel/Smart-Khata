"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  forgotPasswordAction, loginAction, resendOtpAction, resetPasswordAction, signupAction, verifyPhoneAction, type FormState,
} from "@/app/actions/auth";
import { Alert, Button, Field, Input, Optional, inputCls } from "@/components/ui";
import { SubmitButton } from "@/components/ui/client";

function Password({ name = "password", autoComplete, error, label = "Password" }: { name?: string; autoComplete: string; error?: string; label?: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error}>
      <div className="relative">
        <input name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required className={inputCls + " pr-11"} />
        <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-400 hover:text-ink-700" aria-label={show ? "Hide password" : "Show password"}>
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </Field>
  );
}

export function LoginForm({ next, demo }: { next?: string; demo?: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const openDemo = () => {
    const f = form.current!;
    (f.elements.namedItem("login") as HTMLInputElement).value = "9800000000";
    (f.elements.namedItem("password") as HTMLInputElement).value = "demo1234";
    f.requestSubmit();
  };
  const [state, action] = useActionState<FormState, FormData>(loginAction, undefined);
  return (
    <form ref={form} action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Mobile number or email">
        <Input name="login" autoComplete="username" inputMode="text" placeholder="98XXXXXXXX" defaultValue={state?.values?.login} required autoFocus />
      </Field>
      <Password autoComplete="current-password" />
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-[15px] font-medium text-pen underline-offset-3 hover:underline">Forgot password?</Link>
      </div>
      <SubmitButton size="lg" className="w-full" pendingText="Opening…">Log in</SubmitButton>
      {demo && <Button type="button" variant="outline" size="lg" className="w-full" onClick={openDemo}>Look around the demo shop</Button>}
    </form>
  );
}

export function SignupForm() {
  const [state, action] = useActionState<FormState, FormData>(signupAction, undefined);
  const f = state?.fieldErrors ?? {};
  const v = state?.values ?? {};
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <Field label="Your name" error={f.name}><Input name="name" autoComplete="name" placeholder="Hari Bahadur" defaultValue={v.name} required autoFocus /></Field>
      <Field label="Mobile number" error={f.phone} hint="We send a 6-digit code to verify it."><Input name="phone" type="tel" autoComplete="tel" placeholder="98XXXXXXXX" defaultValue={v.phone} required /></Field>
      <Field label={<>Email <Optional /></>} error={f.email}><Input name="email" type="email" autoComplete="email" placeholder="you@shop.com" defaultValue={v.email} /></Field>
      <Password autoComplete="new-password" error={f.password} />
      <SubmitButton size="lg" className="w-full" pendingText="Creating account…">Create account</SubmitButton>
    </form>
  );
}

export function VerifyForm({ phone, devOtp }: { phone: string; devOtp?: string }) {
  const [state, action] = useActionState<FormState, FormData>(verifyPhoneAction, undefined);
  const [resend, resendAction] = useActionState<FormState, FormData>(resendOtpAction, undefined);
  const shown = resend?.devOtp ?? devOtp;
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        {state?.error && <Alert>{state.error}</Alert>}
        {resend?.error && <Alert>{resend.error}</Alert>}
        {resend?.ok && <Alert tone="jama">{resend.ok}</Alert>}
        <Field label={`Code sent to ${phone}`}>
          <Input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9०-९]{6}" placeholder="••••••" className="text-center text-2xl font-semibold tracking-[0.6em] h-14" required autoFocus />
        </Field>
        {shown && (
          <Alert tone="saffron">
            This demo doesn&apos;t send SMS yet. Your code is <b className="num tracking-widest">{shown}</b>.
          </Alert>
        )}
        <SubmitButton size="lg" className="w-full" pendingText="Checking…">Verify number</SubmitButton>
      </form>
      <form action={resendAction} className="text-center">
        <button className="text-[15px] font-medium text-pen underline-offset-3 hover:underline">Didn&apos;t get it? Send a new code</button>
      </form>
    </div>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState<FormState, FormData>(forgotPasswordAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <Field label="Mobile number or email"><Input name="login" placeholder="98XXXXXXXX" defaultValue={state?.values?.login} required autoFocus /></Field>
      <SubmitButton size="lg" className="w-full" pendingText="Sending…">Send reset code</SubmitButton>
    </form>
  );
}

export function ResetForm({ login, devOtp }: { login: string; devOtp?: string }) {
  const [state, action] = useActionState<FormState, FormData>(resetPasswordAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <input type="hidden" name="login" value={login} />
      <Field label="6-digit code"><Input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" className="text-center text-xl font-semibold tracking-[0.5em]" defaultValue={state?.values?.code} required autoFocus /></Field>
      {devOtp && <Alert tone="saffron">This demo doesn&apos;t send SMS yet. Your reset code is <b className="num tracking-widest">{devOtp}</b>.</Alert>}
      <Password autoComplete="new-password" label="New password" error={state?.fieldErrors?.password} />
      <SubmitButton size="lg" className="w-full" pendingText="Saving…">Set new password</SubmitButton>
    </form>
  );
}
