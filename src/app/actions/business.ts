"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, get, run, tx } from "@/lib/db";
import { requireBusiness, requireUser, hashPassword, verifyPassword, currentSessionId } from "@/lib/auth";
import { CURRENCIES } from "@/lib/format";
import type { FormState } from "./auth";

const businessSchema = z.object({
  name: z.string().trim().min(2, "Please enter your shop's name").max(80),
  category: z.string().min(1),
  address: z.string().trim().max(200).optional().default(""),
  gstin: z.string().trim().max(20).optional().default(""),
  currency: z.string().refine((c) => c in CURRENCIES, "Pick a currency"),
  language: z.enum(["en", "ne"]),
  opens_at: z.string().regex(/^(\d{2}:\d{2})?$/).optional().default(""),
  closes_at: z.string().regex(/^(\d{2}:\d{2})?$/).optional().default(""),
  logo: z.string().max(400_000, "Logo is too large").refine((s) => !s || s.startsWith("data:image/"), "Logo must be an image").optional().default(""),
});

const fe = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));

export async function createBusinessAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = businessSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fe(parsed.error), error: "Please check the highlighted fields." };
  const b = parsed.data;
  await tx(async () => {
    const id = Number(
      (await run(
        `INSERT INTO businesses (owner_id, name, logo, category, address, gstin, currency, language, opens_at, closes_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
        user.id, b.name, b.logo || null, b.category, b.address || null, b.gstin || null, b.currency, b.language, b.opens_at || null, b.closes_at || null,
      )).lastInsertRowid,
    );
    await run(`UPDATE users SET active_business_id = ? WHERE id = ?`, id, user.id);
    await audit({ businessId: id, entity: "business", entityId: id, action: "create", after: { ...b, logo: b.logo ? "(image)" : null }, userId: user.id });
  });
  redirect("/dashboard?welcome=1");
}

export async function updateBusinessAction(_: FormState, fd: FormData): Promise<FormState> {
  const { user, business } = await requireBusiness();
  const parsed = businessSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fe(parsed.error), error: "Please check the highlighted fields." };
  const b = parsed.data;
  const logo = fd.get("remove_logo") === "1" ? null : b.logo || business.logo;
  await run(
    `UPDATE businesses SET name=?, logo=?, category=?, address=?, gstin=?, currency=?, language=?, opens_at=?, closes_at=? WHERE id=?`,
    b.name, logo, b.category, b.address || null, b.gstin || null, b.currency, b.language, b.opens_at || null, b.closes_at || null, business.id,
  );
  await audit({ businessId: business.id, entity: "business", entityId: business.id, action: "edit", userId: user.id, after: { ...b, logo: logo ? "(image)" : null } });
  revalidatePath("/", "layout");
  return { ok: "Business profile saved." };
}

export async function switchBusinessAction(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("business_id"));
  if (await get(`SELECT 1 FROM businesses WHERE id = ? AND owner_id = ?`, id, user.id)) {
    await run(`UPDATE users SET active_business_id = ? WHERE id = ?`, id, user.id);
  }
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(fd.get("name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (name.length < 2) return { fieldErrors: { name: "Please enter your name" } };
  if (email && !z.email().safeParse(email).success) return { fieldErrors: { email: "Enter a valid email" } };
  if (email && await get(`SELECT 1 FROM users WHERE email = ? AND id != ?`, email, user.id)) return { fieldErrors: { email: "Another account uses this email" } };
  await run(`UPDATE users SET name = ?, email = ? WHERE id = ?`, name, email || null, user.id);
  revalidatePath("/", "layout");
  return { ok: "Profile saved." };
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("password") ?? "");
  const row = (await get<{ password_hash: string }>(`SELECT password_hash FROM users WHERE id = ?`, user.id))!;
  if (!verifyPassword(current, row.password_hash)) return { fieldErrors: { current: "Current password is not right" } };
  if (next.length < 8) return { fieldErrors: { password: "Use at least 8 characters" } };
  const sid = await currentSessionId();
  await tx(async () => {
    await run(`UPDATE users SET password_hash = ? WHERE id = ?`, hashPassword(next), user.id);
    await run(`DELETE FROM sessions WHERE user_id = ? AND id != ?`, user.id, sid ?? "");
  });
  return { ok: "Password changed. Other devices were signed out." };
}

export async function revokeSessionAction(fd: FormData) {
  const user = await requireUser();
  const id = String(fd.get("session_id") ?? "");
  await run(`DELETE FROM sessions WHERE id = ? AND user_id = ?`, id, user.id);
  revalidatePath("/settings");
}

