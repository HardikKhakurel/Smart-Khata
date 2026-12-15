import "server-only";
import { all, get } from "./db";
import { addDays, daysBetween, type DateRange } from "./range";
import { todayLocal } from "./format";

export async function dashboardData(businessId: number, range: DateRange) {
  // Outstanding positions (all time, active rows only).
  const positions = await all<{ type: string; receivable: number; payable: number; due_count: number }>(
    `SELECT type,
       SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END) AS receivable,
       SUM(CASE WHEN balance < 0 THEN -balance ELSE 0 END) AS payable,
       SUM(CASE WHEN balance > 0 THEN 1 ELSE 0 END) AS due_count
     FROM (
       SELECT p.type, p.opening_balance
         + COALESCE(SUM(CASE WHEN t.status='active' AND t.kind='credit' THEN t.amount END),0)
         - COALESCE(SUM(CASE WHEN t.status='active' AND t.kind='payment' THEN t.amount END),0) AS balance
       FROM parties p LEFT JOIN transactions t ON t.party_id = p.id
       WHERE p.business_id = ? AND p.archived_at IS NULL GROUP BY p.id
     ) GROUP BY type`,
    businessId,
  );
  const cust = positions.find((p) => p.type === "customer");
  const supp = positions.find((p) => p.type === "supplier");

  // Flows in the selected range.
  const flow = async (type: string, kind: string, from: string, to: string) =>
    (await get<{ s: number; n: number }>(
      `SELECT COALESCE(SUM(t.amount),0) s, COUNT(*) n FROM transactions t JOIN parties p ON p.id = t.party_id
       WHERE t.business_id = ? AND t.status='active' AND p.type = ? AND t.kind = ? AND substr(t.txn_at,1,10) BETWEEN ? AND ?`,
      businessId, type, kind, from, to,
    ))!;
  const expenseSum = async (from: string, to: string) =>
    (await get<{ s: number; n: number }>(
      `SELECT COALESCE(SUM(amount),0) s, COUNT(*) n FROM expenses WHERE business_id = ? AND status='active' AND substr(spent_at,1,10) BETWEEN ? AND ?`,
      businessId, from, to,
    ))!;

  const collections = await flow("customer", "payment", range.from, range.to);
  const udharGiven = await flow("customer", "credit", range.from, range.to);
  const supplierPaid = await flow("supplier", "payment", range.from, range.to);
  const purchases = await flow("supplier", "credit", range.from, range.to);
  const expenses = await expenseSum(range.from, range.to);

  // Previous period of the same length, for deltas.
  const len = daysBetween(range.from, range.to).length;
  const pFrom = addDays(range.from, -len);
  const pTo = addDays(range.from, -1);
  const prevCollections = (await flow("customer", "payment", pFrom, pTo)).s;
  const prevUdhar = (await flow("customer", "credit", pFrom, pTo)).s;

  // Daily series: at least 14 days so the chart is never a single bar.
  const chartFrom = len < 14 ? addDays(range.to, -13) : range.from;
  const days = daysBetween(chartFrom, range.to);
  const daily = await all<{ d: string; kind: string; type: string; s: number; n: number }>(
    `SELECT substr(t.txn_at,1,10) d, t.kind, p.type, SUM(t.amount) s, COUNT(*) n
     FROM transactions t JOIN parties p ON p.id = t.party_id
     WHERE t.business_id = ? AND t.status='active' AND substr(t.txn_at,1,10) BETWEEN ? AND ?
     GROUP BY d, t.kind, p.type`,
    businessId, chartFrom, range.to,
  );
  const dailyExp = await all<{ d: string; s: number }>(
    `SELECT substr(spent_at,1,10) d, SUM(amount) s FROM expenses WHERE business_id = ? AND status='active' AND substr(spent_at,1,10) BETWEEN ? AND ? GROUP BY d`,
    businessId, chartFrom, range.to,
  );
  const dailySeries = days.map((d) => {
    const pick = (kind: string, type: string) => daily.find((r) => r.d === d && r.kind === kind && r.type === type);
    return {
      day: d,
      collected: pick("payment", "customer")?.s ?? 0,
      udhar: pick("credit", "customer")?.s ?? 0,
      count: daily.filter((r) => r.d === d).reduce((a, r) => a + r.n, 0),
      expenses: dailyExp.find((r) => r.d === d)?.s ?? 0,
    };
  });

  // Monthly: last 6 months, money in vs money out.
  const today = todayLocal();
  const months: string[] = [];
  const base = new Date(today + "T00:00:00");
  for (let i = 5; i >= 0; i--) {
    const m = new Date(base.getFullYear(), base.getMonth() - i, 1);
    months.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`);
  }
  const monthly = await all<{ m: string; kind: string; type: string; s: number }>(
    `SELECT substr(t.txn_at,1,7) m, t.kind, p.type, SUM(t.amount) s FROM transactions t JOIN parties p ON p.id = t.party_id
     WHERE t.business_id = ? AND t.status='active' AND substr(t.txn_at,1,7) >= ? GROUP BY m, t.kind, p.type`,
    businessId, months[0],
  );
  const monthlyExp = await all<{ m: string; s: number }>(
    `SELECT substr(spent_at,1,7) m, SUM(amount) s FROM expenses WHERE business_id = ? AND status='active' AND substr(spent_at,1,7) >= ? GROUP BY m`,
    businessId, months[0],
  );
  const monthlySeries = months.map((m) => {
    const s = (kind: string, type: string) => monthly.find((r) => r.m === m && r.kind === kind && r.type === type)?.s ?? 0;
    return {
      month: m,
      moneyIn: s("payment", "customer"),
      moneyOut: s("payment", "supplier") + (monthlyExp.find((r) => r.m === m)?.s ?? 0),
      udhar: s("credit", "customer"),
    };
  });

  // Top customer dues.
  const topDues = await all<{ id: number; name: string; balance: number }>(
    `SELECT p.id, p.name, p.opening_balance
       + COALESCE(SUM(CASE WHEN t.status='active' AND t.kind='credit' THEN t.amount END),0)
       - COALESCE(SUM(CASE WHEN t.status='active' AND t.kind='payment' THEN t.amount END),0) AS balance
     FROM parties p LEFT JOIN transactions t ON t.party_id = p.id
     WHERE p.business_id = ? AND p.type='customer' AND p.archived_at IS NULL
     GROUP BY p.id HAVING balance > 0 ORDER BY balance DESC LIMIT 8`,
    businessId,
  );

  const partyCounts = (await get<{ customers: number; suppliers: number }>(
    `SELECT SUM(type='customer') customers, SUM(type='supplier') suppliers FROM parties WHERE business_id = ? AND archived_at IS NULL`,
    businessId,
  ))!;

  return {
    receivable: cust?.receivable ?? 0,
    customerAdvance: cust?.payable ?? 0,
    dueCustomers: cust?.due_count ?? 0,
    payable: supp?.receivable ?? 0, // supplier balance > 0 means we owe them
    dueSuppliers: supp?.due_count ?? 0,
    collections,
    udharGiven,
    supplierPaid,
    purchases,
    expenses,
    prevCollections,
    prevUdhar,
    dailySeries,
    monthlySeries,
    topDues,
    customers: partyCounts.customers ?? 0,
    suppliers: partyCounts.suppliers ?? 0,
  };
}

export async function recentActivity(businessId: number) {
  return await all<{ id: number; name: string; type: string; last_txn_at: string; last_kind: string; last_amount: number }>(
    `SELECT p.id, p.name, p.type, t.txn_at AS last_txn_at, t.kind AS last_kind, t.amount AS last_amount
     FROM parties p JOIN transactions t ON t.id = (
       SELECT id FROM transactions WHERE party_id = p.id AND status='active' ORDER BY txn_at DESC, id DESC LIMIT 1)
     WHERE p.business_id = ? AND p.type='customer' ORDER BY t.txn_at DESC LIMIT 6`,
    businessId,
  );
}

export async function listExpenses(businessId: number, from: string, to: string) {
  return await all<{ id: number; category: string; amount: number; method: string | null; description: string | null; spent_at: string; status: string }>(
    `SELECT * FROM expenses WHERE business_id = ? AND substr(spent_at,1,10) BETWEEN ? AND ? ORDER BY spent_at DESC, id DESC`,
    businessId, from, to,
  );
}
