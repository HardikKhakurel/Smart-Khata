CREATE TABLE users (
    id            INTEGER PRIMARY KEY,
    name          TEXT NOT NULL,
    phone         TEXT NOT NULL UNIQUE,
    email         TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    phone_verified_at TEXT,
    active_business_id INTEGER,
    created_at    TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE sessions (
    id          TEXT PRIMARY KEY,           -- sha256 of the cookie token
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_agent  TEXT,
    ip          TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    last_seen_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    expires_at  TEXT NOT NULL
  );
  CREATE INDEX idx_sessions_user ON sessions(user_id);

  CREATE TABLE otp_codes (
    id          INTEGER PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose     TEXT NOT NULL CHECK (purpose IN ('verify_phone','reset_password')),
    code_hash   TEXT NOT NULL,
    attempts    INTEGER NOT NULL DEFAULT 0,
    expires_at  TEXT NOT NULL,
    consumed_at TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );
  CREATE INDEX idx_otp_user ON otp_codes(user_id, purpose);

  CREATE TABLE businesses (
    id         INTEGER PRIMARY KEY,
    owner_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    logo       TEXT,                        -- data URL, small
    category   TEXT NOT NULL DEFAULT 'kirana',
    address    TEXT,
    gstin      TEXT,                        -- GSTIN / PAN / VAT number, optional
    currency   TEXT NOT NULL DEFAULT 'NPR',
    language   TEXT NOT NULL DEFAULT 'en',
    opens_at   TEXT,
    closes_at  TEXT,
    next_party_no INTEGER NOT NULL DEFAULT 1,
    next_txn_no   INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );
  CREATE INDEX idx_business_owner ON businesses(owner_id);

  -- Customers and suppliers share one ledger model.
  -- For a customer, balance > 0 means they owe the shop (to receive).
  -- For a supplier, balance > 0 means the shop owes them (to pay).
  CREATE TABLE parties (
    id          INTEGER PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    type        TEXT NOT NULL CHECK (type IN ('customer','supplier')),
    code        TEXT NOT NULL,
    name        TEXT NOT NULL,
    phone       TEXT,
    email       TEXT,
    address     TEXT,
    opening_balance INTEGER NOT NULL DEFAULT 0,
    notes       TEXT,
    share_token TEXT NOT NULL UNIQUE,
    archived_at TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    UNIQUE (business_id, code)
  );
  CREATE INDEX idx_parties_business ON parties(business_id, type);

  -- kind 'credit'  = Udhar given to a customer / goods taken on credit from a supplier
  -- kind 'payment' = Jama received from a customer / payment made to a supplier
  -- Rows are never deleted. A reversal sets status = 'reversed' and is logged.
  CREATE TABLE transactions (
    id          INTEGER PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    party_id    INTEGER NOT NULL REFERENCES parties(id),
    kind        TEXT NOT NULL CHECK (kind IN ('credit','payment')),
    amount      INTEGER NOT NULL CHECK (amount > 0),
    method      TEXT,
    description TEXT,
    txn_at      TEXT NOT NULL,              -- local date-time 'YYYY-MM-DD HH:MM'
    ref_no      TEXT NOT NULL,
    attachment  TEXT,                       -- file name under data/uploads
    status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','reversed')),
    reversal_reason TEXT,
    created_by  INTEGER REFERENCES users(id),
    created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    UNIQUE (business_id, ref_no)
  );
  CREATE INDEX idx_txn_party ON transactions(party_id, txn_at);
  CREATE INDEX idx_txn_business ON transactions(business_id, txn_at);

  CREATE TABLE expenses (
    id          INTEGER PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    category    TEXT NOT NULL,
    amount      INTEGER NOT NULL CHECK (amount > 0),
    method      TEXT,
    description TEXT,
    spent_at    TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','reversed')),
    created_by  INTEGER REFERENCES users(id),
    created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );
  CREATE INDEX idx_exp_business ON expenses(business_id, spent_at);

  CREATE TABLE reminders (
    id          INTEGER PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    party_id    INTEGER NOT NULL REFERENCES parties(id),
    channel     TEXT NOT NULL,
    message     TEXT NOT NULL,
    created_by  INTEGER REFERENCES users(id),
    created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );

  -- Append-only audit trail for every change to financial records.
  CREATE TABLE audit_log (
    id          INTEGER PRIMARY KEY,
    business_id INTEGER NOT NULL,
    entity      TEXT NOT NULL,              -- 'transaction' | 'party' | 'expense' | 'business'
    entity_id   INTEGER NOT NULL,
    action      TEXT NOT NULL,              -- 'create' | 'edit' | 'reverse' | 'archive' | 'restore' | 'delete'
    before_json TEXT,
    after_json  TEXT,
    reason      TEXT,
    user_id     INTEGER,
    created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );
  CREATE INDEX idx_audit_entity ON audit_log(entity, entity_id);
  CREATE TRIGGER audit_log_no_update BEFORE UPDATE ON audit_log
    BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
  CREATE TRIGGER audit_log_no_delete BEFORE DELETE ON audit_log
    BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
  CREATE TRIGGER transactions_no_delete BEFORE DELETE ON transactions
    BEGIN SELECT RAISE(ABORT, 'transactions are never deleted; reverse them instead'); END;
