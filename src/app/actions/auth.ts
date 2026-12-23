"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { get, run, tx } from "@/lib/db";
import { SQL_NOW } from "@/lib/format";
import {
  checkOtp, createSession, destroySession, findUserByLogin, getUser, hashPassword, isValidPhone,
  issueOtp, normalizePhone, showDevOtp, verifyPassword,
} from "@/lib/auth";

export type FormState = { error?: string; fieldErrors?: Record<string, string>; ok?: string; devOtp?: string; values?: Record<string, string> } | undefined;

const fe = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));
const vals = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$") && !k.includes("password")) as [string, string][]);

const signupSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name"),
  phone: z.string().transform(normalizePhone).refine(isValidPhone, "Enter a valid mobile number"),
  email: z.union([z.literal(""), z.email("Enter a valid email")]).optional(),
  password: z.string().min(8, "Use at least 8 characters"),
});

export async function signupAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fe(parsed.error), values: vals(fd) };
  const { name, phone, email, password } = parsed.data;
  const mail = email ? email.toLowerCase() : null;
  if (await findUserByLogin(phone)) return { fieldErrors: { phone: "This number already has an account. Try logging in." }, values: vals(fd) };
  if (mail && await get(`SELECT 1 FROM users WHERE email = ?`, mail)) return { fieldErrors: { email: "This email already has an account." }, values: vals(fd) };
  const id = await tx(async () => Number((await run(`INSERT INTO users (name, phone, email, password_hash) VALUES (?,?,?,?)`, name, phone, mail, hashPassword(password))).lastInsertRowid));
  await createSession(id);
  await issueOtp(id, phone, "verify_phone");
  redirect("/verify");
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const login = String(fd.get("login") ?? "");
  const password = String(fd.get("password") ?? "");
  const user = login ? await findUserByLogin(login) : undefined;
  if (!user || !verifyPassword(password, user.password_hash)) return { error: "That mobile number or password is not right.", values: { login } };
  await createSession(user.id);
  const next = String(fd.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

/** Signed up with the wrong number: drop the unverified account so its email can be used again. */
export async function startOverAction() {
  const user = await getUser();
  await destroySession();
  if (user) await run(`DELETE FROM users WHERE id = ? AND phone_verified_at IS NULL AND NOT EXISTS (SELECT 1 FROM businesses WHERE owner_id = users.id)`, user.id);
  redirect("/signup");
}

export async function verifyPhoneAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) redirect("/login");
  const err = await checkOtp(user.id, "verify_phone", String(fd.get("code") ?? ""));
  if (err) return { error: err };
  await run(`UPDATE users SET phone_verified_at = ${SQL_NOW} WHERE id = ?`, user.id);
  redirect("/onboarding");
}

export async function resendOtpAction(): Promise<FormState> {
  const user = await getUser();
  if (!user) redirect("/login");
  try {
    const code = await issueOtp(user.id, user.phone, "verify_phone");
    return { ok: "A new code is on its way.", devOtp: showDevOtp() ? code : undefined };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function forgotPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const login = String(fd.get("login") ?? "").trim();
  const user = login ? await findUserByLogin(login) : undefined;
  // Same response either way, so the form does not reveal which numbers have accounts.
  if (user) {
    try {
      await issueOtp(user.id, user.phone, "reset_password");
    } catch (e) {
      return { error: (e as Error).message, values: { login } };
    }
  }
  redirect(`/reset-password?login=${encodeURIComponent(login)}`);
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const login = String(fd.get("login") ?? "");
  const code = String(fd.get("code") ?? "");
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return { fieldErrors: { password: "Use at least 8 characters" }, values: { login, code } };
  const user = await findUserByLogin(login);
  if (!user) return { error: "That code is not right.", values: { login } };
  const err = await checkOtp(user.id, "reset_password", code);
  if (err) return { error: err, values: { login } };
  await tx(async () => {
    await run(`UPDATE users SET password_hash = ?, phone_verified_at = COALESCE(phone_verified_at, ${SQL_NOW}) WHERE id = ?`, hashPassword(password), user.id);
    await run(`DELETE FROM sessions WHERE user_id = ?`, user.id); // sign out every device
  });
  await createSession(user.id);
  redirect("/dashboard");
}
