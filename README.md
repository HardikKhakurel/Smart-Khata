<p align="center"><img src="public/logo.svg" width="72" alt="Smart Khata logo" /></p>
<h1 align="center">Smart Khata</h1>
<p align="center">A digital <b>udharo / bahi khata</b> for local shops. Keep customer credit, supplier dues, payments and expenses in one place, and write entries the way you talk: <code>ram lai 500 udharo</code>.</p>

---

![Today's page](docs/screenshots/dashboard.png)

![A customer's khata](docs/screenshots/customer-ledger.png)

| Landing page | On a phone |
| --- | --- |
| ![Landing page](docs/screenshots/landing.png) | ![Today, a khata and a new entry on a phone](docs/screenshots/phone.png) |

## Design

The interface is modelled on the notebook it replaces: a red cloth cover with a stitched spine, white pages with blue ruling and a red margin line. Red amounts are always udhar and green amounts are always jama.

- **Write first.** The entry box is on every screen (press `/`). It reads your sentence back as you type and shows the new balance before you save.
- **Two columns, like paper.** A customer's khata opens beside the list of names on a computer, and slides over it on a phone.
- **Count notes, not digits.** Tap banknotes in their real colours to add up an amount.
- **Undo.** Every save can be undone from the message at the bottom. The entry is struck through, never erased.
- Type is [Anek](https://github.com/EkType/Anek), one family drawn for both Latin and Devanagari.

## What it does

- **Digital ledger (udhar &amp; jama)** for every customer and supplier: opening balance, debit and credit columns, running balance, reference numbers, notes and photo/PDF attachments.
- **Chat-style quick entry** in English, Romanized Nepali or Devanagari: `sita le 1,200 tiryo esewa`, `राम लाई ५०० उधारो`, `hari 2k jama`. It shows what it understood before you save, knows that the 2 in `2 kg chini 300` is a quantity, and offers to create a new customer if the name is new.
- **Honest records.** Balances follow one rule: *opening + credit given − payments received*. Entries are never deleted. Edits keep the old values and a reason, cancellations stay visible (struck through), and the audit log is append-only, enforced by database triggers.
- **Dashboard** with money to receive and to pay, collections, udhar given, expenses and supplier payments for today, yesterday, this week, this month or any dates; who owes the most, and charts for daily collections, monthly in and out, and entries written (each with a table view).
- **Customers and suppliers**: search by name, number or ID, filter by owes / settled / advance / archived, sort by balance or activity, archive or delete (delete only when there is no history).
- **Statements**: PDF, CSV for Excel, a printable ledger, and a read-only link to share on WhatsApp.
- **Reminders** in English or Nepali by WhatsApp or SMS, logged on the customer.
- **Accounts**: sign up with a mobile number, OTP verification, login, logout, forgot/reset password, profile, signed-in devices with remote sign-out, and several businesses under one account (name, logo, category, address, tax number, currency, language, opening hours).
- **Nepali interface** for the main navigation and actions when the business language is नेपाली.

## Tech

The data layer (`src/lib/db.ts`) has two drivers behind one async API: a local SQLite file through Node's built-in `node:sqlite`, and [Turso](https://turso.tech) (hosted libSQL) when `TURSO_DATABASE_URL` is set. Receipts are stored in the database, so hosting needs no separate file storage.



Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · SQLite through Node's built-in `node:sqlite` (no native modules to compile) · Recharts · jsPDF · Zod. Passwords use scrypt; sessions are random tokens stored hashed; OTPs are hashed, rate-limited and expire in 10 minutes.

## Run it

Needs **Node.js 22.13 or newer** (Node 24 LTS recommended).

```bash
npm install
npm run seed      # optional: a demo shop with 90 days of entries
npm run dev       # http://localhost:3005
```

Demo login: **9800000000 / demo1234**.

For a faster production build: `npm run build` then `npm start`.

No SMS gateway is needed locally. Until you configure one in `.env.local` (see `.env.example`), OTP codes are printed in the terminal and shown on the screen.

## Project layout

```
db/001_init.sql            schema: users, sessions, OTPs, businesses, parties, transactions, expenses, reminders, audit_log
src/lib/ledger.ts          balances, running ledger, create / edit / cancel with audit
src/lib/quick-entry.ts     the English + Nepali entry parser
src/lib/dashboard.ts       dashboard figures and chart series
src/components/shell/       the cover, navigation, and the shared entry forms, Saved and Undo
src/app/actions/           server actions (auth, business, ledger)
src/app/(auth)/            signup, verify, login, forgot / reset password
src/app/(app)/             dashboard, customers, suppliers, ledger, expenses, settings
src/app/l/[token]          public read-only statement
scripts/seed.mjs           demo data
```

## Deploy on Vercel

1. Create a Turso database (or add the Turso integration from the Vercel Marketplace) and note its URL and auth token.
2. Import this repository in Vercel and set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
3. Optional demo data: run `npm run seed` locally with those two variables set; it copies the demo shop into the empty hosted database.

The live site is at [smart-khata-gray.vercel.app](https://smart-khata-gray.vercel.app). Every push to `main` is deployed there automatically.

Without an SMS gateway, sign-up codes are shown on screen (fine for a demo). Set `SMS_PROVIDER` and `SHOW_DEV_OTP=false` for real use, and `SHOW_DEMO_LOGIN=false` to hide the demo login hint.

## Roadmap

Billing and invoices, products and inventory, and reports are next.

---

**Software's For You** by Hardik Khakurel.
