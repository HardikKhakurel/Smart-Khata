import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { get, run, all } from "./db";
import { SQL_NOW, devanagariToLatin } from "./format";
import { sendSms } from "./sms";

export const SESSION_COOKIE = "sk_session";
const SESSION_DAYS = 30;
const OTP_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

export type User = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  phone_verified_at: string | null;
  active_business_id: number | null;
  created_at: string;
};

export type Business = {
  id: number;
  owner_id: number;
  name: string;
  logo: string | null;
  category: string;
  address: string | null;
  gstin: string | null;
  currency: string;
  language: "en" | "ne";
  opens_at: string | null;
  closes_at: string | null;
  created_at: string;
};

// ---------- passwords (scrypt, built into Node) ----------

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string) {
  const [alg, saltB64, hashB64] = stored.split("$");
  if (alg !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, "base64"), expected.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(expected, actual);
}

const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

// ---------- phone numbers ----------

/**
 * One stored form per number, however it was typed. Nepali mobiles become the plain 98XXXXXXXX,
 * with or without +977 and in either script. Other countries keep their + code.
 */
export function normalizePhone(input: string) {
  const typed = devanagariToLatin(input).trim();
  const digits = typed.replace(/\D/g, "").replace(/^00/, "");
  const nepali = digits.match(/^977(9\d{9})$/);
  if (nepali) return nepali[1];
  return typed.startsWith("+") || typed.startsWith("00") ? "+" + digits : digits;
}
export function isValidPhone(p: string) {
  return /^\+?\d{7,15}$/.test(p);
}

// ---------- sessions ----------

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  const h = await headers();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000);
  await run(
    `INSERT INTO sessions (id, user_id, user_agent, ip, expires_at, created_at, last_seen_at) VALUES (?,?,?,?,?,${SQL_NOW},${SQL_NOW})`,
    sha256(token),
    userId,
    (h.get("user-agent") ?? "").slice(0, 300),
    (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null,
    expires.toISOString(),
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await run(`DELETE FROM sessions WHERE id = ?`, sha256(token));
  jar.delete(SESSION_COOKIE);
}

export const currentSessionId = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sha256(token) : null;
});

export const getUser = cache(async (): Promise<User | null> => {
  const sid = await currentSessionId();
  if (!sid) return null;
  const s = await get<{ user_id: number; expires_at: string; last_seen_at: string }>(
    `SELECT user_id, expires_at, last_seen_at FROM sessions WHERE id = ?`,
    sid,
  );
  if (!s) return null;
  if (Date.parse(s.expires_at) < Date.now()) {
    await run(`DELETE FROM sessions WHERE id = ?`, sid);
    return null;
  }
  // Touch at most every 5 minutes.
  if (Date.now() - Date.parse(s.last_seen_at.replace(" ", "T") + "+05:45") > 5 * 60000) {
    await run(`UPDATE sessions SET last_seen_at = ${SQL_NOW} WHERE id = ?`, sid);
  }
  return (
    await get<User>(
      `SELECT id, name, phone, email, phone_verified_at, active_business_id, created_at FROM users WHERE id = ?`,
      s.user_id,
    ) ?? null
  );
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function businessesFor(userId: number) {
  return await all<Business>(`SELECT * FROM businesses WHERE owner_id = ? ORDER BY created_at`, userId);
}

/** The signed-in user plus their active business. Sends them to the right step if something is missing. */
export const requireBusiness = cache(async () => {
  const user = await requireUser();
  if (!user.phone_verified_at) redirect("/verify");
  let business = user.active_business_id
    ? await get<Business>(`SELECT * FROM businesses WHERE id = ? AND owner_id = ?`, user.active_business_id, user.id)
    : undefined;
  if (!business) {
    business = await get<Business>(`SELECT * FROM businesses WHERE owner_id = ? ORDER BY id LIMIT 1`, user.id);
    if (!business) redirect("/onboarding");
    await run(`UPDATE users SET active_business_id = ? WHERE id = ?`, business.id, user.id);
  }
  return { user, business };
});

// ---------- OTP ----------

/**
 * With no SMS gateway configured (SMS_PROVIDER=console, the default) there is no way
 * to receive a code, so the screen shows it. Configure a real provider before going public.
 */
export function showDevOtp() {
  return (process.env.SMS_PROVIDER ?? "console") === "console" && process.env.SHOW_DEV_OTP !== "false";
}

// Demo mode (no SMS gateway): the latest code is kept in the database so the
// verify screen can show it, whichever server instance handles the request.
export async function devOtpFor(userId: number, purpose: "verify_phone" | "reset_password") {
  if (!showDevOtp()) return undefined;
  const row = await get<{ demo_code: string | null }>(
    `SELECT demo_code FROM otp_codes WHERE user_id = ? AND purpose = ? AND consumed_at IS NULL ORDER BY id DESC LIMIT 1`,
    userId,
    purpose,
  );
  return row?.demo_code ?? undefined;
}

/** Creates a 6-digit OTP, sends it through the configured SMS provider, and returns it for dev display. */
export async function issueOtp(userId: number, phone: string, purpose: "verify_phone" | "reset_password") {
  const recent = await get<{ n: number }>(
    `SELECT COUNT(*) n FROM otp_codes WHERE user_id = ? AND created_at > datetime('now','localtime','-15 minutes')`,
    userId,
  );
  if ((recent?.n ?? 0) >= 5) throw new Error("Too many codes requested. Please wait 15 minutes.");
  await run(`UPDATE otp_codes SET consumed_at = datetime('now','localtime') WHERE user_id = ? AND purpose = ? AND consumed_at IS NULL`, userId, purpose);
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await run(
    `INSERT INTO otp_codes (user_id, purpose, code_hash, expires_at, demo_code) VALUES (?,?,?,?,?)`,
    userId,
    purpose,
    sha256(`${userId}:${purpose}:${code}`),
    new Date(Date.now() + OTP_MINUTES * 60000).toISOString(),
    showDevOtp() ? code : null,
  );
  const what = purpose === "verify_phone" ? "verify your number" : "reset your password";
  await sendSms(phone, `Smart Khata: ${code} is your code to ${what}. It expires in ${OTP_MINUTES} minutes.`, code);
  return code;
}

export async function checkOtp(userId: number, purpose: "verify_phone" | "reset_password", code: string) {
  const row = await get<{ id: number; code_hash: string; attempts: number; expires_at: string }>(
    `SELECT id, code_hash, attempts, expires_at FROM otp_codes
     WHERE user_id = ? AND purpose = ? AND consumed_at IS NULL ORDER BY id DESC LIMIT 1`,
    userId,
    purpose,
  );
  if (!row) return "No active code. Please request a new one.";
  if (Date.parse(row.expires_at) < Date.now()) return "This code has expired. Please request a new one.";
  if (row.attempts >= OTP_MAX_ATTEMPTS) return "Too many wrong attempts. Please request a new code.";
  const ok = crypto.timingSafeEqual(
    Buffer.from(row.code_hash),
    Buffer.from(sha256(`${userId}:${purpose}:${devanagariToLatin(code).trim()}`)),
  );
  if (!ok) {
    await run(`UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?`, row.id);
    return "That code is not right.";
  }
  await run(`UPDATE otp_codes SET consumed_at = datetime('now','localtime') WHERE id = ?`, row.id);
  return null;
}

export async function findUserByLogin(login: string) {
  const l = login.trim();
  if (l.includes("@")) return await get<User & { password_hash: string }>(`SELECT * FROM users WHERE email = ?`, l.toLowerCase());
  const phone = normalizePhone(l);
  // Accounts made before numbers were normalised may still be stored with +977.
  return await get<User & { password_hash: string }>(`SELECT * FROM users WHERE phone IN (?, ?) ORDER BY phone = ? DESC`, phone, `+977${phone}`, phone);
}
