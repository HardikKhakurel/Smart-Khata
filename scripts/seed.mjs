// Fills the database with a realistic demo shop.
//   npm run seed                 -> adds the demo account if it isn't there yet
//   npm run seed -- --fresh-demo -> removes the old demo account first, then adds it again
// With TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN) set, the demo is built in memory and
// copied into that hosted database instead. The hosted database must be empty.
// Demo login: 9800000000 / demo1234
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// The shop is in Nepal; hosted builds run on UTC.
process.env.TZ = "Asia/Kathmandu";

const root = process.cwd();
const dataDir = process.env.SMART_KHATA_DATA_DIR ?? path.join(root, "data");
const e = process.env;
const libsqlUrl = e.TURSO_DATABASE_URL || e.TURSO_URL || e.LIBSQL_URL || (e.DATABASE_URL?.startsWith("libsql://") ? e.DATABASE_URL : undefined);
const libsqlToken = e.TURSO_AUTH_TOKEN || e.TURSO_DATABASE_TOKEN || e.LIBSQL_AUTH_TOKEN || e.DATABASE_AUTH_TOKEN;
const remote = !!libsqlUrl;
if (process.argv.includes("--hosted-only") && !remote) {
  console.log("No hosted database configured; skipping demo seed.");
  process.exit(0);
}
if (!remote) fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(remote ? ":memory:" : path.join(dataDir, "smart-khata.db"));
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
const ver = db.prepare("PRAGMA user_version").get().user_version;
for (const f of fs.readdirSync(path.join(root, "db")).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort()) {
  const v = parseInt(f, 10);
  if (v <= ver) continue;
  db.exec(fs.readFileSync(path.join(root, "db", f), "utf8"));
  db.exec(`PRAGMA user_version = ${v}`);
}

const PHONE = "9800000000";
const existing = db.prepare("SELECT id FROM users WHERE phone = ?").get(PHONE);
if (existing && !process.argv.includes("--fresh-demo")) {
  console.log("Demo account already exists. Log in with 9800000000 / demo1234 (run with --fresh-demo to rebuild it).");
  process.exit(0);
}
if (existing) {
  // The ledger tables refuse deletes on purpose, so drop the triggers just for this demo reset.
  db.exec("DROP TRIGGER IF EXISTS transactions_no_delete; DROP TRIGGER IF EXISTS audit_log_no_delete;");
  const biz = db.prepare("SELECT id FROM businesses WHERE owner_id = ?").all(existing.id).map((b) => b.id);
  for (const b of biz) {
    for (const t of ["audit_log", "reminders", "expenses", "transactions", "parties"]) db.prepare(`DELETE FROM ${t} WHERE business_id = ?`).run(b);
  }
  db.prepare("DELETE FROM users WHERE id = ?").run(existing.id);
  db.exec(`
    CREATE TRIGGER audit_log_no_delete BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
    CREATE TRIGGER transactions_no_delete BEFORE DELETE ON transactions BEGIN SELECT RAISE(ABORT, 'transactions are never deleted; reverse them instead'); END;`);
}

// Deterministic randomness so screenshots look the same each time.
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = (a) => a[Math.floor(rand() * a.length)];
const p2 = (n) => String(n).padStart(2, "0");
const local = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;

const salt = crypto.randomBytes(16);
const hash = `scrypt$${salt.toString("base64")}$${crypto.scryptSync("demo1234", salt, 64, { N: 16384, r: 8, p: 1 }).toString("base64")}`;

db.exec("BEGIN");
const userId = Number(db.prepare("INSERT INTO users (name, phone, email, password_hash, phone_verified_at) VALUES (?,?,?,?,datetime('now','localtime'))").run("Hari Shrestha", PHONE, "demo@smartkhata.app", hash).lastInsertRowid);
const bizId = Number(db.prepare("INSERT INTO businesses (owner_id, name, category, address, gstin, currency, language, opens_at, closes_at) VALUES (?,?,?,?,?,?,?,?,?)").run(userId, "Laxmi Kirana Pasal", "kirana", "Bagbazar, Kathmandu-28", "601234567", "NPR", "en", "06:30", "21:00").lastInsertRowid);
db.prepare("UPDATE users SET active_business_id = ? WHERE id = ?").run(bizId, userId);
db.prepare("INSERT INTO businesses (owner_id, name, category, address, currency, language) VALUES (?,?,?,?,?,?)").run(userId, "Shrestha Wholesale", "wholesale", "Asan, Kathmandu", "NPR", "ne");

let partyNo = 1;
let txnNo = 1;
const audit = db.prepare("INSERT INTO audit_log (business_id, entity, entity_id, action, before_json, after_json, reason, user_id, created_at) VALUES (?,?,?,?,?,?,?,?,?)");
const addParty = (type, name, phone, opening, notes) => {
  const code = `${type === "customer" ? "C" : "S"}-${String(partyNo++).padStart(4, "0")}`;
  const id = Number(
    db.prepare("INSERT INTO parties (business_id, type, code, name, phone, opening_balance, notes, share_token, address) VALUES (?,?,?,?,?,?,?,?,?)")
      .run(bizId, type, code, name, phone, opening, notes ?? null, crypto.randomBytes(12).toString("base64url"), pick(["Bagbazar", "Putalisadak", "Dillibazar", "Kamalpokhari", "Maitidevi"]) + ", Kathmandu").lastInsertRowid,
  );
  audit.run(bizId, "party", id, "create", null, JSON.stringify({ name, opening_balance: opening }), null, userId, local(new Date(Date.now() - 90 * 864e5)));
  return id;
};
const addTxn = (partyId, kind, amount, at, desc, method) => {
  const ref = `SK-${String(txnNo++).padStart(6, "0")}`;
  const ts = local(at);
  const id = Number(
    db.prepare("INSERT INTO transactions (business_id, party_id, kind, amount, method, description, txn_at, ref_no, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .run(bizId, partyId, kind, amount, kind === "payment" ? method ?? "cash" : null, desc ?? null, ts, ref, userId, ts + ":00", ts + ":00").lastInsertRowid,
  );
  audit.run(bizId, "transaction", id, "create", null, JSON.stringify({ kind, amount, txn_at: ts, ref_no: ref }), null, userId, ts + ":00");
  return id;
};

const customers = [
  ["Ram Bahadur Thapa", "9841234521", 120000, "Pays on the 1st of every month"],
  ["Sita Sharma", "9851098765", 0],
  ["Hari Prasad Adhikari", "9803344556", 45000],
  ["Gita Maharjan", "9818765432", 0, "Prefers eSewa"],
  ["Bikash Gurung", "9860011223", 0],
  ["Sunita Tamang", "9842233445", 30000],
  ["Krishna Karki", "9808877665", 0],
  ["Anita Rai", "9849988776", 0],
  ["Rajesh Shrestha", "9813456789", 210000, "Restaurant owner, bulk buyer"],
  ["Laxmi Poudel", "9861122334", 0],
  ["Dipak Bhandari", "9845566778", 0],
  ["Puja Khadka", null, 0],
  ["राम कुमार श्रेष्ठ", "9840001122", 0],
  ["Manoj Yadav", "9807766554", 0],
];
const items = ["Chamal 5 kg", "Tel 1 L, chini 1 kg", "Dal 2 kg", "Chiya patti, dudh", "Sabun, shampoo", "Masala set", "Atta 10 kg", "Biscuit, noodles", "Ghee 1 L", "Gas cylinder refill", "Eggs 2 dozen", "Monthly saman"];
const custIds = customers.map(([n, ph, ob, notes]) => addParty("customer", n, ph, ob, notes));

const now = new Date();
for (let day = 89; day >= 0; day--) {
  const d = new Date(now);
  d.setDate(d.getDate() - day);
  const entries = Math.floor(rand() * 4) + (day < 7 ? 2 : 0);
  for (let i = 0; i < entries; i++) {
    const at = new Date(d);
    at.setHours(7 + Math.floor(rand() * 13), Math.floor(rand() * 60));
    if (at > now) at.setTime(now.getTime() - (i + 1) * 9 * 60000);
    const c = pick(custIds);
    if (rand() < 0.62) addTxn(c, "credit", Math.round((150 + rand() * 2800) / 10) * 1000, at, pick(items));
    else addTxn(c, "payment", Math.round((200 + rand() * 2200) / 50) * 5000, at, rand() < 0.3 ? "Partial payment" : null, pick(["cash", "cash", "wallet", "upi", "bank"]));
  }
}
// A couple of customers fully settle up.
for (const c of [custIds[4], custIds[9]]) {
  const bal = db.prepare("SELECT p.opening_balance + COALESCE(SUM(CASE WHEN t.kind='credit' THEN t.amount ELSE -t.amount END),0) b FROM parties p LEFT JOIN transactions t ON t.party_id=p.id AND t.status='active' WHERE p.id=? GROUP BY p.id").get(c).b;
  if (bal > 0) addTxn(c, "payment", bal, new Date(now.getTime() - 3 * 3600e3), "Cleared full balance", "cash");
  else if (bal < 0) addTxn(c, "credit", -bal, new Date(now.getTime() - 3 * 3600e3), "Adjusted against advance");
}

const suppliers = [["Shree Ganesh Traders", "9851011223", 850000], ["Himalayan Dairy Supply", "9841122110", 0], ["Annapurna Rice Mill", "9802233441", 0], ["Everest Oil Distributors", "9813300998", 0]];
const supIds = suppliers.map(([n, ph, ob]) => addParty("supplier", n, ph, ob));
for (let w = 12; w >= 0; w--) {
  for (const s of supIds) {
    const at = new Date(now);
    at.setDate(at.getDate() - w * 7 - Math.floor(rand() * 5));
    at.setHours(10, 30);
    if (at > now) continue;
    addTxn(s, "credit", Math.round(8000 + rand() * 22000) * 100, at, pick(["Weekly stock", "Rice 10 bags", "Dairy delivery", "Oil 20 tins", "Mixed groceries"]));
    if (rand() < 0.85) {
      at.setDate(at.getDate() + 2);
      if (at < now) addTxn(s, "payment", Math.round(12000 + rand() * 22000) * 100, at, null, pick(["bank", "cash"]));
    }
  }
}

// One edited and one cancelled entry, so the audit history has something to show.
const yesterday = local(new Date(now.getTime() - 864e5)) + ":00";
const editId = addTxn(custIds[0], "credit", 50000, new Date(now.getTime() - 2 * 864e5), "Ghee 1 L");
db.prepare("UPDATE transactions SET amount = 95000, updated_at = ? WHERE id = ?").run(yesterday, editId);
audit.run(bizId, "transaction", editId, "edit", JSON.stringify({ amount: 50000, description: "Ghee 1 L" }), JSON.stringify({ amount: 95000, description: "Ghee 1 L" }), "Forgot the price went up", userId, yesterday);
const fourHoursAgo = local(new Date(now.getTime() - 4 * 3600e3)) + ":00";
const revId = addTxn(custIds[1], "credit", 120000, new Date(now.getTime() - 5 * 3600e3), "Atta 10 kg");
db.prepare("UPDATE transactions SET status='reversed', reversal_reason=?, updated_at=? WHERE id=?").run("Entered twice by mistake", fourHoursAgo, revId);
audit.run(bizId, "transaction", revId, "reverse", JSON.stringify({ status: "active" }), JSON.stringify({ status: "reversed" }), "Entered twice by mistake", userId, fourHoursAgo);

const cats = ["Rent", "Electricity", "Salary", "Transport", "Tea & snacks", "Internet & phone"];
for (let day = 89; day >= 0; day -= 3) {
  const d = new Date(now);
  d.setDate(d.getDate() - day);
  d.setHours(18, 0);
  if (d > now) d.setTime(now.getTime() - 3600e3);
  const c = day % 30 < 3 ? pick(["Rent", "Salary"]) : pick(cats);
  const amt = c === "Rent" ? 2500000 : c === "Salary" ? 1800000 : Math.round(200 + rand() * 1800) * 100;
  db.prepare("INSERT INTO expenses (business_id, category, amount, method, description, spent_at, created_by) VALUES (?,?,?,?,?,?,?)").run(bizId, c, amt, "cash", null, local(d), userId);
}
db.prepare("UPDATE businesses SET next_party_no = ?, next_txn_no = ? WHERE id = ?").run(partyNo, txnNo, bizId);
db.exec("COMMIT");

if (remote) {
  const { createClient } = await import("@libsql/client/web");
  const client = createClient({ url: libsqlUrl, authToken: libsqlToken });
  await client.execute("CREATE TABLE IF NOT EXISTS _migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')))");
  const done = new Set((await client.execute("SELECT version FROM _migrations")).rows.map((r) => Number(r.version)));
  for (const f of fs.readdirSync(path.join(root, "db")).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort()) {
    const v = parseInt(f, 10);
    if (done.has(v)) continue;
    await client.executeMultiple(fs.readFileSync(path.join(root, "db", f), "utf8"));
    await client.execute({ sql: "INSERT INTO _migrations (version) VALUES (?)", args: [v] });
  }
  const users = Number((await client.execute("SELECT COUNT(*) n FROM users")).rows[0].n);
  if (users > 0) {
    console.log("The hosted database already has accounts, so the demo was not copied. Use an empty database for the demo.");
    process.exit(0);
  }
  for (const table of ["users", "businesses", "parties", "transactions", "expenses", "reminders", "audit_log"]) {
    const rows = db.prepare(`SELECT * FROM ${table}`).all();
    if (!rows.length) continue;
    const cols = Object.keys(rows[0]);
    const sql = `INSERT INTO ${table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`;
    for (let i = 0; i < rows.length; i += 200) {
      await client.batch(rows.slice(i, i + 200).map((r) => ({ sql, args: cols.map((c) => r[c] ?? null) })), "write");
    }
    console.log(`  copied ${rows.length} ${table}`);
  }
}
console.log(`Demo shop ready: ${custIds.length} customers, ${supIds.length} suppliers, ${txnNo - 1} entries.\nLog in with 9800000000 / demo1234`);
