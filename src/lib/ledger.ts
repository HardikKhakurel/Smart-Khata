import "server-only";
import crypto from "node:crypto";
import { all, get, run, tx, audit } from "./db";
import { nowLocal, todayLocal } from "./format";

export type PartyType = "customer" | "supplier";

export type Party = {
  id: number;
  business_id: number;
  type: PartyType;
  code: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  opening_balance: number;
  notes: string | null;
  share_token: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PartyWithBalance = Party & {
  total_credit: number;
  total_paid: number;
  balance: number;
  last_txn_at: string | null;
  txn_count: number;
};

export type Txn = {
  id: number;
  business_id: number;
  party_id: number;
  kind: "credit" | "payment";
  amount: number;
  method: string | null;
  description: string | null;
  txn_at: string;
  ref_no: string;
  attachment: string | null;
  status: "active" | "reversed";
  reversal_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type TxnWithParty = Txn & { party_name: string; party_type: PartyType; party_code: string };

/** The one place the accounting rule lives: opening + credit given − payments received (active rows only). */
const BALANCE_SELECT = `
  p.*,
  COALESCE(SUM(CASE WHEN t.status='active' AND t.kind='credit'  THEN t.amount END), 0) AS total_credit,
  COALESCE(SUM(CASE WHEN t.status='active' AND t.kind='payment' THEN t.amount END), 0) AS total_paid,
  p.opening_balance
    + COALESCE(SUM(CASE WHEN t.status='active' AND t.kind='credit'  THEN t.amount END), 0)
    - COALESCE(SUM(CASE WHEN t.status='active' AND t.kind='payment' THEN t.amount END), 0) AS balance,
  MAX(t.txn_at) AS last_txn_at,
  COUNT(t.id) AS txn_count`;

export type PartyFilter = {
  type: PartyType;
  q?: string;
  filter?: "all" | "due" | "settled" | "advance" | "archived";
  sort?: "balance" | "recent" | "name" | "oldest";
};

export async function listParties(businessId: number, f: PartyFilter): Promise<PartyWithBalance[]> {
  const where: string[] = ["p.business_id = ?", "p.type = ?"];
  const params: (string | number)[] = [businessId, f.type];
  if (f.filter === "archived") where.push("p.archived_at IS NOT NULL");
  else where.push("p.archived_at IS NULL");
  if (f.q?.trim()) {
    const q = f.q.trim();
    where.push("(p.name LIKE ? OR p.phone LIKE ? OR p.code LIKE ?)");
    params.push(`%${q}%`, `%${q.replace(/\D/g, "") || q}%`, `%${q}%`);
  }
  const having =
    f.filter === "due" ? "HAVING balance > 0" : f.filter === "settled" ? "HAVING balance = 0" : f.filter === "advance" ? "HAVING balance < 0" : "";
  const order =
    f.sort === "recent"
      ? "ORDER BY COALESCE(last_txn_at, p.created_at) DESC"
      : f.sort === "name"
        ? "ORDER BY p.name COLLATE NOCASE"
        : f.sort === "oldest"
          ? "ORDER BY COALESCE(last_txn_at, p.created_at) ASC"
          : "ORDER BY balance DESC, p.name COLLATE NOCASE";
  return await all<PartyWithBalance>(
    `SELECT ${BALANCE_SELECT} FROM parties p LEFT JOIN transactions t ON t.party_id = p.id
     WHERE ${where.join(" AND ")} GROUP BY p.id ${having} ${order}`,
    ...params,
  );
}

export async function getParty(businessId: number, id: number) {
  return await get<PartyWithBalance>(
    `SELECT ${BALANCE_SELECT} FROM parties p LEFT JOIN transactions t ON t.party_id = p.id
     WHERE p.business_id = ? AND p.id = ? GROUP BY p.id`,
    businessId,
    id,
  );
}

export async function getPartyByShareToken(token: string) {
  return await get<PartyWithBalance>(
    `SELECT ${BALANCE_SELECT} FROM parties p LEFT JOIN transactions t ON t.party_id = p.id
     WHERE p.share_token = ? GROUP BY p.id`,
    token,
  );
}

export type LedgerRow = Txn & { running: number };

/** Chronological ledger with running balance. Reversed rows are shown but do not move the balance. */
export async function ledgerFor(party: Party, range?: { from?: string; to?: string }) {
  const rows = await all<Txn>(
    `SELECT * FROM transactions WHERE party_id = ? ORDER BY txn_at, id`,
    party.id,
  );
  let running = party.opening_balance;
  let openingForRange = party.opening_balance;
  const out: LedgerRow[] = [];
  for (const r of rows) {
    if (r.status === "active") running += r.kind === "credit" ? r.amount : -r.amount;
    const d = r.txn_at.slice(0, 10);
    if (range?.from && d < range.from) {
      openingForRange = running;
      continue;
    }
    if (range?.to && d > range.to) continue;
    out.push({ ...r, running });
  }
  return { opening: openingForRange, rows: out, closing: out.length ? out[out.length - 1].running : openingForRange };
}

export async function nextCode(businessId: number, type: PartyType) {
  const b = (await get<{ next_party_no: number }>(`SELECT next_party_no FROM businesses WHERE id = ?`, businessId))!;
  await run(`UPDATE businesses SET next_party_no = next_party_no + 1 WHERE id = ?`, businessId);
  return `${type === "customer" ? "C" : "S"}-${String(b.next_party_no).padStart(4, "0")}`;
}

async function nextRef(businessId: number) {
  const b = (await get<{ next_txn_no: number }>(`SELECT next_txn_no FROM businesses WHERE id = ?`, businessId))!;
  await run(`UPDATE businesses SET next_txn_no = next_txn_no + 1 WHERE id = ?`, businessId);
  return `SK-${String(b.next_txn_no).padStart(6, "0")}`;
}

export async function createParty(
  businessId: number,
  userId: number,
  data: { type: PartyType; name: string; phone?: string | null; email?: string | null; address?: string | null; opening_balance: number; notes?: string | null },
) {
  return await tx(async () => {
    const code = await nextCode(businessId, data.type);
    const r = await run(
      `INSERT INTO parties (business_id, type, code, name, phone, email, address, opening_balance, notes, share_token)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      businessId,
      data.type,
      code,
      data.name,
      data.phone || null,
      data.email || null,
      data.address || null,
      data.opening_balance,
      data.notes || null,
      crypto.randomBytes(12).toString("base64url"),
    );
    const id = Number(r.lastInsertRowid);
    await audit({ businessId, entity: "party", entityId: id, action: "create", after: { ...data, code }, userId });
    return id;
  });
}

export async function updateParty(
  businessId: number,
  userId: number,
  id: number,
  data: { name: string; phone?: string | null; email?: string | null; address?: string | null; opening_balance: number; notes?: string | null },
) {
  return await tx(async () => {
    const before = await get<Party>(`SELECT * FROM parties WHERE id = ? AND business_id = ?`, id, businessId);
    if (!before) throw new Error("Not found");
    await run(
      `UPDATE parties SET name=?, phone=?, email=?, address=?, opening_balance=?, notes=?, updated_at=datetime('now','localtime') WHERE id=?`,
      data.name,
      data.phone || null,
      data.email || null,
      data.address || null,
      data.opening_balance,
      data.notes || null,
      id,
    );
    const pick = (p: Partial<Party>) => ({ name: p.name, phone: p.phone, email: p.email, address: p.address, opening_balance: p.opening_balance, notes: p.notes });
    await audit({ businessId, entity: "party", entityId: id, action: "edit", before: pick(before), after: pick(data), userId });
  });
}

export async function setArchived(businessId: number, userId: number, id: number, archived: boolean) {
  await tx(async () => {
    await run(
      `UPDATE parties SET archived_at = ${archived ? "datetime('now','localtime')" : "NULL"}, updated_at = datetime('now','localtime') WHERE id = ? AND business_id = ?`,
      id,
      businessId,
    );
    await audit({ businessId, entity: "party", entityId: id, action: archived ? "archive" : "restore", userId });
  });
}

/** Permanent delete is only allowed for a party with no ledger history. */
export async function deleteParty(businessId: number, userId: number, id: number) {
  return await tx(async () => {
    const n = (await get<{ n: number }>(`SELECT COUNT(*) n FROM transactions WHERE party_id = ?`, id))!.n;
    if (n > 0) return false;
    const before = await get<Party>(`SELECT * FROM parties WHERE id = ? AND business_id = ?`, id, businessId);
    if (!before) return false;
    await run(`DELETE FROM reminders WHERE party_id = ?`, id);
    await run(`DELETE FROM parties WHERE id = ?`, id);
    await audit({ businessId, entity: "party", entityId: id, action: "delete", before, userId });
    return true;
  });
}

export async function createTxn(
  businessId: number,
  userId: number,
  data: { party_id: number; kind: "credit" | "payment"; amount: number; method?: string | null; description?: string | null; txn_at?: string | null; attachment?: string | null },
) {
  return await tx(async () => {
    const party = await get<Party>(`SELECT * FROM parties WHERE id = ? AND business_id = ?`, data.party_id, businessId);
    if (!party) throw new Error("Party not found");
    const ref = await nextRef(businessId);
    const txnAt = normaliseTxnAt(data.txn_at);
    const r = await run(
      `INSERT INTO transactions (business_id, party_id, kind, amount, method, description, txn_at, ref_no, attachment, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      businessId,
      data.party_id,
      data.kind,
      data.amount,
      data.kind === "payment" ? data.method || "cash" : data.method || null,
      data.description || null,
      txnAt,
      ref,
      data.attachment || null,
      userId,
    );
    const id = Number(r.lastInsertRowid);
    if (party.archived_at) await run(`UPDATE parties SET archived_at = NULL WHERE id = ?`, party.id);
    await audit({ businessId, entity: "transaction", entityId: id, action: "create", after: { ...data, txn_at: txnAt, ref_no: ref }, userId });
    return { id, ref };
  });
}

function normaliseTxnAt(v?: string | null) {
  if (!v) return nowLocal();
  const s = v.replace("T", " ");
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    // A date with no time: keep today's time if it is today, else midday.
    return s === todayLocal() ? nowLocal() : `${s} 12:00`;
  }
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) return s.slice(0, 16);
  throw new Error("Invalid date");
}

export async function editTxn(
  businessId: number,
  userId: number,
  id: number,
  data: { amount: number; method?: string | null; description?: string | null; txn_at: string },
  reason: string,
) {
  return await tx(async () => {
    const before = await get<Txn>(`SELECT * FROM transactions WHERE id = ? AND business_id = ?`, id, businessId);
    if (!before) throw new Error("Not found");
    if (before.status !== "active") throw new Error("A reversed entry cannot be edited");
    const after = {
      amount: data.amount,
      method: before.kind === "payment" ? data.method || "cash" : data.method || null,
      description: data.description || null,
      txn_at: normaliseTxnAt(data.txn_at),
    };
    await run(
      `UPDATE transactions SET amount=?, method=?, description=?, txn_at=?, updated_at=datetime('now','localtime') WHERE id=?`,
      after.amount,
      after.method,
      after.description,
      after.txn_at,
      id,
    );
    await audit({
      businessId,
      entity: "transaction",
      entityId: id,
      action: "edit",
      before: { amount: before.amount, method: before.method, description: before.description, txn_at: before.txn_at },
      after,
      reason,
      userId,
    });
  });
}

export async function reverseTxn(businessId: number, userId: number, id: number, reason: string) {
  return await tx(async () => {
    const before = await get<Txn>(`SELECT * FROM transactions WHERE id = ? AND business_id = ?`, id, businessId);
    if (!before) throw new Error("Not found");
    if (before.status === "reversed") return;
    await run(`UPDATE transactions SET status='reversed', reversal_reason=?, updated_at=datetime('now','localtime') WHERE id=?`, reason, id);
    await audit({ businessId, entity: "transaction", entityId: id, action: "reverse", before: { status: "active" }, after: { status: "reversed" }, reason, userId });
  });
}

export type AuditRow = {
  id: number;
  action: string;
  before_json: string | null;
  after_json: string | null;
  reason: string | null;
  user_name: string | null;
  created_at: string;
};

export async function auditFor(entity: string, entityId: number, businessId: number) {
  return await all<AuditRow>(
    `SELECT a.id, a.action, a.before_json, a.after_json, a.reason, u.name AS user_name, a.created_at
     FROM audit_log a LEFT JOIN users u ON u.id = a.user_id
     WHERE a.entity = ? AND a.entity_id = ? AND a.business_id = ? ORDER BY a.id`,
    entity,
    entityId,
    businessId,
  );
}

export async function getTxn(businessId: number, id: number) {
  return await get<TxnWithParty>(
    `SELECT t.*, p.name AS party_name, p.type AS party_type, p.code AS party_code
     FROM transactions t JOIN parties p ON p.id = t.party_id WHERE t.business_id = ? AND t.id = ?`,
    businessId,
    id,
  );
}

export type TxnFilter = {
  from?: string;
  to?: string;
  type?: PartyType | "all";
  kind?: "credit" | "payment" | "all";
  status?: "active" | "reversed" | "all";
  q?: string;
  limit?: number;
};

export async function listTxns(businessId: number, f: TxnFilter = {}) {
  const where = ["t.business_id = ?"];
  const params: (string | number)[] = [businessId];
  const add = (clause: string, v: string) => {
    where.push(clause);
    params.push(v);
  };
  if (f.from) add("substr(t.txn_at,1,10) >= ?", f.from);
  if (f.to) add("substr(t.txn_at,1,10) <= ?", f.to);
  if (f.type && f.type !== "all") add("p.type = ?", f.type);
  if (f.kind && f.kind !== "all") add("t.kind = ?", f.kind);
  if (f.status && f.status !== "all") add("t.status = ?", f.status);
  if (f.q?.trim()) {
    where.push("(p.name LIKE ? OR t.ref_no LIKE ? OR t.description LIKE ?)");
    const q = `%${f.q.trim()}%`;
    params.push(q, q, q);
  }
  return await all<TxnWithParty>(
    `SELECT t.*, p.name AS party_name, p.type AS party_type, p.code AS party_code
     FROM transactions t JOIN parties p ON p.id = t.party_id
     WHERE ${where.join(" AND ")} ORDER BY t.txn_at DESC, t.id DESC LIMIT ${Math.min(f.limit ?? 500, 2000)}`,
    ...params,
  );
}

export async function remindersFor(partyId: number) {
  return await all<{ id: number; channel: string; message: string; created_at: string }>(
    `SELECT id, channel, message, created_at FROM reminders WHERE party_id = ? ORDER BY id DESC LIMIT 20`,
    partyId,
  );
}

export async function logReminder(businessId: number, userId: number, partyId: number, channel: string, message: string) {
  await run(`INSERT INTO reminders (business_id, party_id, channel, message, created_by, created_at) VALUES (?,?,?,?,?,?)`, businessId, partyId, channel, message, userId, nowLocal());
}

export async function searchPartiesByName(businessId: number) {
  return await all<{ id: number; name: string; type: PartyType; phone: string | null }>(
    `SELECT id, name, type, phone FROM parties WHERE business_id = ? AND archived_at IS NULL ORDER BY name`,
    businessId,
  );
}
