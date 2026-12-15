"use client";

import { useActionState } from "react";
import { changePasswordAction, updateProfileAction } from "@/app/actions/business";
import type { FormState } from "@/app/actions/auth";
import { Alert, Field, Input } from "@/components/ui";
import { SubmitButton } from "@/components/ui/client";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action] = useActionState<FormState, FormData>(updateProfileAction, undefined);
  const f = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      {state?.ok && <Alert tone="jama">{state.ok}</Alert>}
      <Field label="Name" error={f.name}><Input name="name" defaultValue={name} required /></Field>
      <Field label="Email" error={f.email}><Input name="email" type="email" defaultValue={email} /></Field>
      <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(changePasswordAction, undefined);
  const f = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      {state?.ok && <Alert tone="jama">{state.ok}</Alert>}
      <Field label="Current password" error={f.current}><Input name="current" type="password" autoComplete="current-password" required /></Field>
      <Field label="New password" error={f.password}><Input name="password" type="password" autoComplete="new-password" required /></Field>
      <SubmitButton pendingText="Saving…">Change password</SubmitButton>
    </form>
  );
}
