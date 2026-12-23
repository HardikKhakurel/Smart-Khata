"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireBusiness } from "@/lib/auth";
import { audit, run, tx } from "@/lib/db";
import { SQL_NOW, devanagariToLatin, toPaisa, nowLocal, PAYMENT_METHODS } from "@/lib/format";
import {
  createParty, createTxn, deleteParty, editTxn, getParty, getTxn, logReminder, reverseTxn, setArchived, updateParty, type PartyType,
} from "@/lib/ledger";
import type { FormState } from "./auth";

export type TxnState = (FormState & { savedRef?: string; savedId?: number; balance?: number }) | undefined;

const fe = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));
const money = (msg = "Enter an amount") => z.string().transform((s, ctx) => {
  const v = toPaisa(s);
  if (v === null) { ctx.addIssue({ code: "custom", message: msg }); return z.NEVER; }
  return v;
});
const optText = (max: number) => z.string().trim().max(max).optional().default("");
const methods = PAYMENT_METHODS.map((m) => m.value) as [string, ...string[]];

/** Balances show in the list, the khata and the day page at once, so refresh everything under the shell. */
function refreshLedger() {
  revalidatePath("/", "layout");
}

// ───────── parties ─────────

const partySchema = z.object({
  name: z.string().trim().min(1, "Please enter a name").max(80),
  phone: z.string().transform((s) => devanagariToLatin(s).trim()).refine((s) => !s || /^\+?[\d\s-]{7,18}$/.test(s), "Enter a valid number").optional().default(""),
  email: z.union([z.literal(""), z.email("Enter a valid email")]).optional().default(""),
  address: optText(200),
  notes: optText(500),
  opening_balance: z.string().optional().default("0").transform((s, ctx) => {
    if (!s.trim()) return 0;
    const neg = s.trim().startsWith("-");
    const v = toPaisa(s.replace(/^-/, ""));
    if (v === null) { ctx.addIssue({ code: "custom", message: "Enter a number" }); return z.NEVER; }
    return neg ? -v : v;
  }),
  opening_side: z.enum(["due", "advance"]).optional().default("due"),
});

export async function createPartyAction(type: PartyType, _: FormState, fd: FormData): Promise<FormState> {
  const { user, business } = await requireBusiness();
  const parsed = partySchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fe(parsed.error) };
  const d = parsed.data;
  const opening = d.opening_side === "advance" ? -Math.abs(d.opening_balance) : d.opening_balance;
  const id = await createParty(business.id, user.id, { type, ...d, phone: d.phone.replace(/[\s-]/g, ""), opening_balance: opening });
  refreshLedger();
  redirect(`/${type}s/${id}`);
}

export async function updatePartyAction(id: number, _: FormState, fd: FormData): Promise<FormState> {
  const { user, business } = await requireBusiness();
  const party = await getParty(business.id, id);
  if (!party) return { error: "Not found" };
  const parsed = partySchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fe(parsed.error) };
  const d = parsed.data;
  const opening = d.opening_side === "advance" ? -Math.abs(d.opening_balance) : d.opening_balance;
  await updateParty(business.id, user.id, id, { ...d, phone: d.phone.replace(/[\s-]/g, ""), opening_balance: opening });
  refreshLedger();
  return { ok: "Saved." };
}

export async function archivePartyAction(fd: FormData) {
  const { user, business } = await requireBusiness();
  const id = Number(fd.get("id"));
  const archive = fd.get("archive") === "1";
  const party = await getParty(business.id, id);
  if (!party) return;
  await setArchived(business.id, user.id, id, archive);
  refreshLedger();
}

export async function deletePartyAction(fd: FormData) {
  const { user, business } = await requireBusiness();
  const id = Number(fd.get("id"));
  const party = await getParty(business.id, id);
  if (!party) return;
  if (!await deleteParty(business.id, user.id, id)) {
    // Has history: archive instead so nothing financial disappears.
    await setArchived(business.id, user.id, id, true);
  }
  refreshLedger();
  redirect(`/${party.type}s`);
}

// ───────── transactions ─────────

async function saveAttachment(businessId: number, file: File | null) {
  if (!file || file.size === 0) return null;
  // Hosted functions accept request bodies up to about 4.5 MB.
  if (file.size > 4 * 1024 * 1024) throw new Error("Attachment must be under 4 MB");
  const ok = /^image\/(png|jpe?g|webp|gif|heic)$/.test(file.type) || file.type === "application/pdf";
  if (!ok) throw new Error("Attach a photo or a PDF");
  const ext = file.type === "application/pdf" ? "pdf" : file.type.split("/")[1].replace("jpeg", "jpg");
  const name = `${businessId}-${crypto.randomBytes(10).toString("hex")}.${ext}`;
  await run(`INSERT INTO attachments (id, business_id, mime, data) VALUES (?,?,?,?)`, name, businessId, file.type, new Uint8Array(await file.arrayBuffer()));
  return name;
}

const txnSchema = z.object({
  party_id: z.coerce.number().int().positive("Pick a customer or supplier"),
  kind: z.enum(["credit", "payment"]),
  amount: money().refine((v) => v > 0, "Amount must be more than zero").refine((v) => v <= 100_000_000_00, "That amount is too large"),
  method: z.enum(methods).optional().or(z.literal("")).default(""),
  description: optText(300),
  txn_at: z.string().optional().default(""),
});

export async function createTxnAction(_: TxnState, fd: FormData): Promise<TxnState> {
  const { user, business } = await requireBusiness();
  const parsed = txnSchema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")));
  if (!parsed.success) return { fieldErrors: fe(parsed.error) };
  const d = parsed.data;
  if (d.txn_at && d.txn_at.slice(0, 10) > nowLocal().slice(0, 10)) return { fieldErrors: { txn_at: "Date cannot be in the future" } };
  let attachment: string | null = null;
  try {
    attachment = await saveAttachment(business.id, fd.get("attachment") as File | null);
  } catch (e) {
    return { fieldErrors: { attachment: (e as Error).message } };
  }
  const party = await getParty(business.id, d.party_id);
  if (!party) return { error: "That customer or supplier no longer exists." };
  const { id, ref } = await createTxn(business.id, user.id, { ...d, attachment });
  refreshLedger();
  return { ok: "Saved", savedRef: ref, savedId: id, balance: party.balance + (d.kind === "credit" ? d.amount : -d.amount) };
}

/** Used by the chat-style quick entry box. */
export async function quickEntryAction(input: { partyId?: number; newPartyName?: string; newPartyType?: PartyType; kind: "credit" | "payment"; amount: number; method?: string | null; description?: string }) {
  const { user, business } = await requireBusiness();
  if (!Number.isInteger(input.amount) || input.amount <= 0) return { error: "Amount must be more than zero" };
  let partyId = input.partyId;
  if (!partyId) {
    const name = input.newPartyName?.trim();
    if (!name) return { error: "Who is this for?" };
    partyId = await createParty(business.id, user.id, { type: input.newPartyType ?? "customer", name: name[0].toUpperCase() + name.slice(1), opening_balance: 0 });
  }
  const party = await getParty(business.id, partyId);
  if (!party) return { error: "Not found" };
  const method = input.method && methods.includes(input.method) ? input.method : null;
  const { id, ref } = await createTxn(business.id, user.id, { party_id: partyId, kind: input.kind, amount: input.amount, method, description: input.description?.slice(0, 300) || null });
  refreshLedger();
  const after = (await getParty(business.id, partyId))!;
  return { ok: true as const, id, ref, partyId, partyName: party.name, partyType: party.type, balance: after.balance };
}

const editSchema = z.object({
  amount: money().refine((v) => v > 0, "Amount must be more than zero"),
  method: z.enum(methods).optional().or(z.literal("")).default(""),
  description: optText(300),
  txn_at: z.string().min(10, "Pick a date"),
  reason: z.string().trim().min(3, "Say why you are changing this entry").max(200),
});

export async function editTxnAction(id: number, _: FormState, fd: FormData): Promise<FormState> {
  const { user, business } = await requireBusiness();
  const parsed = editSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fe(parsed.error) };
  const { reason, ...d } = parsed.data;
  try {
    await editTxn(business.id, user.id, id, d, reason);
  } catch (e) {
    return { error: (e as Error).message };
  }
  refreshLedger();
  return { ok: "Entry updated. The change is in the audit history." };
}

export async function reverseTxnAction(id: number, _: FormState, fd: FormData): Promise<FormState> {
  const { user, business } = await requireBusiness();
  const reason = String(fd.get("reason") ?? "").trim();
  if (reason.length < 3) return { fieldErrors: { reason: "Say why you are cancelling this entry" } };
  await reverseTxn(business.id, user.id, id, reason);
  refreshLedger();
  return { ok: "Entry cancelled. It stays in the ledger, struck through." };
}

/** The Undo on the "Saved" message. The entry is cancelled, not deleted, like any other correction. */
export async function undoEntryAction(id: number) {
  const { user, business } = await requireBusiness();
  if (!Number.isInteger(id)) return { error: "Not found" };
  const t = await getTxn(business.id, id);
  if (!t) return { error: "That entry was not found." };
  await reverseTxn(business.id, user.id, id, "Undone right after saving");
  refreshLedger();
  return { ok: true as const };
}

export async function logReminderAction(partyId: number, channel: string, message: string) {
  const { user, business } = await requireBusiness();
  if (!await getParty(business.id, partyId)) return;
  await logReminder(business.id, user.id, partyId, channel.slice(0, 20), message.slice(0, 1000));
  revalidatePath(`/customers/${partyId}`);
  revalidatePath(`/suppliers/${partyId}`);
}

// ───────── expenses ─────────

const expenseSchema = z.object({
  category: z.string().trim().min(1, "Pick a category").max(60),
  amount: money().refine((v) => v > 0, "Amount must be more than zero"),
  method: z.enum(methods).optional().default("cash"),
  description: optText(300),
  spent_at: z.string().optional().default(""),
});

export async function createExpenseAction(_: TxnState, fd: FormData): Promise<TxnState> {
  const { user, business } = await requireBusiness();
  const parsed = expenseSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fe(parsed.error) };
  const d = parsed.data;
  const at = d.spent_at ? (d.spent_at.length === 10 ? (d.spent_at === nowLocal().slice(0, 10) ? nowLocal() : `${d.spent_at} 12:00`) : d.spent_at.replace("T", " ").slice(0, 16)) : nowLocal();
  if (at.slice(0, 10) > nowLocal().slice(0, 10)) return { fieldErrors: { spent_at: "Date cannot be in the future" } };
  const id = await tx(async () => {
    const id = Number((await run(`INSERT INTO expenses (business_id, category, amount, method, description, spent_at, created_by, created_at) VALUES (?,?,?,?,?,?,?,${SQL_NOW})`, business.id, d.category, d.amount, d.method, d.description || null, at, user.id)).lastInsertRowid);
    await audit({ businessId: business.id, entity: "expense", entityId: id, action: "create", after: { ...d, spent_at: at }, userId: user.id });
    return id;
  });
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  return { ok: "Expense saved", savedId: id };
}

export async function reverseExpenseAction(fd: FormData) {
  const { user, business } = await requireBusiness();
  const id = Number(fd.get("id"));
  await tx(async () => {
    const r = await run(`UPDATE expenses SET status='reversed' WHERE id = ? AND business_id = ? AND status='active'`, id, business.id);
    if (r.changes) await audit({ businessId: business.id, entity: "expense", entityId: id, action: "reverse", reason: String(fd.get("reason") ?? "") || null, userId: user.id });
  });
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}
