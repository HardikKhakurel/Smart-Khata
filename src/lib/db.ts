import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { Client, InStatement, Transaction } from "@libsql/client/web";
import { SQL_NOW } from "./format";

/** Accepts the names the Turso Vercel integration may inject, as well as our own. */
const env = process.env;
const libsqlUrl = env.TURSO_DATABASE_URL || env.TURSO_URL || env.LIBSQL_URL ||
  (env.DATABASE_URL?.startsWith("libsql://") ? env.DATABASE_URL : undefined);
const libsqlToken = env.TURSO_AUTH_TOKEN || env.TURSO_DATABASE_TOKEN || env.LIBSQL_AUTH_TOKEN || env.DATABASE_AUTH_TOKEN;


/**
 * One small async data layer with two drivers:
 *
 *  - Local (default): SQLite in ./data via Node's built-in `node:sqlite`.
 *    Nothing native to compile, works offline on the shop's own computer.
 *  - Hosted: Turso / libSQL over HTTP when TURSO_DATABASE_URL is set.
 *    This is what runs on Vercel, where the filesystem does not persist.
 *
 * Both speak the same SQLite dialect, so the schema in /db is shared.
 * All money is stored as integer paisa (1 rupee = 100) to avoid float errors.
 */

type Param = string | number | bigint | null | Uint8Array;
type Row = Record<string, unknown>;

interface Exec {
  all(sql: string, params: Param[]): Promise<Row[]>;
  run(sql: string, params: Param[]): Promise<{ changes: number; lastInsertRowid: number }>;
}

const DATA_DIR = process.env.SMART_KHATA_DATA_DIR ?? path.join(process.cwd(), "data");
const MIGRATIONS_DIR = path.join(process.cwd(), "db");

function migrations(): { version: number; sql: string }[] {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d{3}_.+\.sql$/.test(f))
    .sort()
    .map((f) => ({ version: parseInt(f, 10), sql: fs.readFileSync(path.join(MIGRATIONS_DIR, f), "utf8") }));
}

// ───────── local driver ─────────

async function openLocal() {
  const { DatabaseSync } = await import("node:sqlite");
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, "smart-khata.db"));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  const { user_version } = db.prepare("PRAGMA user_version").get() as { user_version: number };
  for (const m of migrations()) {
    if (m.version <= user_version) continue;
    db.exec("BEGIN");
    try {
      db.exec(m.sql);
      db.exec(`PRAGMA user_version = ${m.version}`);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return db;
}

function localExec(db: DatabaseSync): Exec {
  return {
    async all(sql, params) {
      return db.prepare(sql).all(...params).map((r) => ({ ...r }));
    },
    async run(sql, params) {
      const r = db.prepare(sql).run(...params);
      return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) };
    },
  };
}

// ───────── hosted driver (Turso / libSQL) ─────────

async function openRemote() {
  const { createClient } = await import("@libsql/client/web");
  const client = createClient({ url: libsqlUrl!, authToken: libsqlToken });
  await client.execute("CREATE TABLE IF NOT EXISTS _migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')))");
  const done = new Set((await client.execute("SELECT version FROM _migrations")).rows.map((r) => Number(r.version)));
  for (const m of migrations()) {
    if (done.has(m.version)) continue;
    await client.executeMultiple(m.sql);
    await client.execute({ sql: "INSERT INTO _migrations (version) VALUES (?)", args: [m.version] });
  }
  await client.execute("PRAGMA foreign_keys = ON");
  return client;
}

function remoteExec(c: Client | Transaction): Exec {
  const toRows = (rs: { rows: unknown[]; columns: string[] }) =>
    rs.rows.map((r) => {
      const o: Row = {};
      rs.columns.forEach((col, i) => {
        const v = (r as unknown[])[i];
        o[col] = typeof v === "bigint" ? Number(v) : v instanceof ArrayBuffer ? new Uint8Array(v) : v;
      });
      return o;
    });
  return {
    async all(sql, params) {
      return toRows(await c.execute({ sql, args: params } as InStatement));
    },
    async run(sql, params) {
      const r = await c.execute({ sql, args: params } as InStatement);
      return { changes: r.rowsAffected, lastInsertRowid: Number(r.lastInsertRowid ?? 0) };
    },
  };
}

// ───────── shared plumbing ─────────

export const isHosted = !!libsqlUrl;

type Conn = { exec: Exec; transaction: <T>(fn: () => Promise<T>) => Promise<T> };
const g = globalThis as unknown as { __skConn?: Promise<Conn> };
const txStore = new AsyncLocalStorage<Exec>();

function connect(): Promise<Conn> {
  if (g.__skConn) return g.__skConn;
  g.__skConn = (async (): Promise<Conn> => {
    if (isHosted) {
      const client = await openRemote();
      return {
        exec: remoteExec(client),
        async transaction(fn) {
          const t = await client.transaction("write");
          try {
            const out = await txStore.run(remoteExec(t), fn);
            await t.commit();
            return out;
          } catch (e) {
            await t.rollback().catch(() => {});
            throw e;
          } finally {
            t.close();
          }
        },
      };
    }
    const db = await openLocal();
    const exec = localExec(db);
    let queue: Promise<unknown> = Promise.resolve();
    return {
      exec,
      // One SQLite connection: serialise transactions so they never interleave.
      transaction(fn) {
        const job = queue.then(async () => {
          db.exec("BEGIN IMMEDIATE");
          try {
            const out = await txStore.run(exec, fn);
            db.exec("COMMIT");
            return out;
          } catch (e) {
            db.exec("ROLLBACK");
            throw e;
          }
        });
        queue = job.catch(() => {});
        return job;
      },
    };
  })();
  g.__skConn.catch(() => (g.__skConn = undefined));
  return g.__skConn;
}

async function ex(): Promise<Exec> {
  return txStore.getStore() ?? (await connect()).exec;
}

export async function all<T>(sql: string, ...params: Param[]): Promise<T[]> {
  return (await (await ex()).all(sql, params)) as T[];
}
export async function get<T>(sql: string, ...params: Param[]): Promise<T | undefined> {
  return (await (await ex()).all(sql, params))[0] as T | undefined;
}
export async function run(sql: string, ...params: Param[]) {
  return (await ex()).run(sql, params);
}

/** Runs fn atomically. Calls to all/get/run inside it join the transaction automatically. */
export async function tx<T>(fn: () => Promise<T>): Promise<T> {
  if (txStore.getStore()) return fn(); // already inside one
  return (await connect()).transaction(fn);
}

export async function audit(input: {
  businessId: number;
  entity: string;
  entityId: number;
  action: string;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  userId?: number | null;
}) {
  await run(
    `INSERT INTO audit_log (business_id, entity, entity_id, action, before_json, after_json, reason, user_id, created_at)
     VALUES (?,?,?,?,?,?,?,?,${SQL_NOW})`,
    input.businessId,
    input.entity,
    input.entityId,
    input.action,
    input.before === undefined ? null : JSON.stringify(input.before),
    input.after === undefined ? null : JSON.stringify(input.after),
    input.reason ?? null,
    input.userId ?? null,
  );
}
