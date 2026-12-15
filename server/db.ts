import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS
  ? path.join('/tmp', 'tax_assistant_data')
  : path.resolve(process.cwd(), 'data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'tax_assistant.db');
const JSON_FALLBACK_PATH = path.join(DATA_DIR, 'tax_assistant_store.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

interface StoreJson {
  seq: { users: number; calc: number; rep: number; chat: number };
  users: Array<Record<string, any>>;
  profiles: Array<Record<string, any>>;
  income: Array<Record<string, any>>;
  deductions: Array<Record<string, any>>;
  calculations: Array<Record<string, any>>;
  reports: Array<Record<string, any>>;
  chat: Array<Record<string, any>>;
}

let sqliteDb: any = null;
let jsonStore: StoreJson | null = null;
let initialized = false;
let initPromise: Promise<void> | null = null;
let storageMode: 'sqlite' | 'json-fallback' = 'sqlite';

function loadJsonStore(): StoreJson {
  if (jsonStore) return jsonStore;
  if (fs.existsSync(JSON_FALLBACK_PATH)) {
    try {
      jsonStore = JSON.parse(fs.readFileSync(JSON_FALLBACK_PATH, 'utf-8')) as StoreJson;
      return jsonStore;
    } catch {
      // recreate clean store
    }
  }
  jsonStore = {
    seq: { users: 0, calc: 0, rep: 0, chat: 0 },
    users: [],
    profiles: [],
    income: [],
    deductions: [],
    calculations: [],
    reports: [],
    chat: [],
  };
  saveJsonStore();
  return jsonStore;
}

function saveJsonStore(): void {
  if (!jsonStore) return;
  fs.writeFileSync(JSON_FALLBACK_PATH, JSON.stringify(jsonStore), 'utf-8');
}

export function getStorageMode(): string {
  return storageMode;
}

export async function initDatabase(): Promise<void> {
  if (initialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const mod = await import('node:sqlite');
      const DatabaseSync = mod.DatabaseSync;
      sqliteDb = new DatabaseSync(DB_PATH);
      sqliteDb.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT NOT NULL UNIQUE,
          full_name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS user_profiles (
          user_id INTEGER PRIMARY KEY,
          age INTEGER NOT NULL DEFAULT 32,
          pan_masked TEXT NOT NULL DEFAULT '',
          city TEXT NOT NULL DEFAULT 'Bengaluru',
          is_metro INTEGER NOT NULL DEFAULT 1,
          residential_status TEXT NOT NULL DEFAULT 'resident',
          employment_type TEXT NOT NULL DEFAULT 'salaried',
          financial_year TEXT NOT NULL DEFAULT '2025-26',
          preferred_regime TEXT NOT NULL DEFAULT 'auto',
          ai_consent_granted INTEGER NOT NULL DEFAULT 0,
          ai_provider TEXT NOT NULL DEFAULT 'gemini',
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS income_details (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          financial_year TEXT NOT NULL,
          salary_income REAL NOT NULL DEFAULT 0,
          house_property_income REAL NOT NULL DEFAULT 0,
          business_income REAL NOT NULL DEFAULT 0,
          stcg_111a REAL NOT NULL DEFAULT 0,
          ltcg_112a REAL NOT NULL DEFAULT 0,
          capital_gains_other REAL NOT NULL DEFAULT 0,
          savings_interest REAL NOT NULL DEFAULT 0,
          fd_interest REAL NOT NULL DEFAULT 0,
          other_income REAL NOT NULL DEFAULT 0,
          exempt_income REAL NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(user_id, financial_year),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS deductions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          financial_year TEXT NOT NULL,
          basic_plus_da REAL NOT NULL DEFAULT 0,
          hra_received REAL NOT NULL DEFAULT 0,
          rent_paid REAL NOT NULL DEFAULT 0,
          is_metro INTEGER NOT NULL DEFAULT 1,
          hra_exemption REAL NOT NULL DEFAULT 0,
          professional_tax REAL NOT NULL DEFAULT 0,
          lta_exemption REAL NOT NULL DEFAULT 0,
          sec_80c REAL NOT NULL DEFAULT 0,
          sec_80ccd_1b REAL NOT NULL DEFAULT 0,
          sec_80ccd_2 REAL NOT NULL DEFAULT 0,
          sec_80d_self REAL NOT NULL DEFAULT 0,
          sec_80d_parents REAL NOT NULL DEFAULT 0,
          parents_senior_citizen INTEGER NOT NULL DEFAULT 0,
          sec_80e REAL NOT NULL DEFAULT 0,
          sec_80g REAL NOT NULL DEFAULT 0,
          sec_80g_mode TEXT NOT NULL DEFAULT '50_percent_no_limit',
          sec_24b REAL NOT NULL DEFAULT 0,
          sec_80tta_ttb REAL NOT NULL DEFAULT 0,
          other_deductions REAL NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(user_id, financial_year),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS tax_calculations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          financial_year TEXT NOT NULL,
          label TEXT NOT NULL,
          gross_income REAL NOT NULL,
          old_taxable_income REAL NOT NULL,
          new_taxable_income REAL NOT NULL,
          old_tax REAL NOT NULL,
          new_tax REAL NOT NULL,
          recommended_regime TEXT NOT NULL,
          estimated_savings REAL NOT NULL,
          result_json TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS tax_reports (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          calculation_id INTEGER,
          financial_year TEXT NOT NULL,
          title TEXT NOT NULL,
          summary_json TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (calculation_id) REFERENCES tax_calculations(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS chat_history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          role TEXT NOT NULL,
          content TEXT NOT NULL,
          source_type TEXT NOT NULL DEFAULT 'rule_based',
          verified_rules_json TEXT NOT NULL DEFAULT '[]',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
      `);
      storageMode = 'sqlite';
    } catch (err) {
      console.warn('node:sqlite unavailable, using /tmp JSON store fallback:', err instanceof Error ? err.message : err);
      sqliteDb = null;
      loadJsonStore();
      storageMode = 'json-fallback';
    }

    seedDemoUser();
    initialized = true;
  })();

  return initPromise;
}

export const dbRepo = {
  findUserByEmail(email: string) {
    if (sqliteDb) {
      return sqliteDb
        .prepare('SELECT id, email, full_name, password_hash, created_at FROM users WHERE email = ?')
        .get(email) as Record<string, any> | undefined;
    }
    const store = loadJsonStore();
    return store.users.find((u) => u.email === email);
  },

  findUserById(id: number) {
    if (sqliteDb) {
      return sqliteDb
        .prepare('SELECT id, email, full_name, created_at FROM users WHERE id = ?')
        .get(id) as Record<string, any> | undefined;
    }
    const store = loadJsonStore();
    return store.users.find((u) => u.id === id);
  },

  createUser(email: string, fullName: string, passwordHash: string): number {
    if (sqliteDb) {
      const info = sqliteDb
        .prepare('INSERT INTO users (email, full_name, password_hash) VALUES (?, ?, ?)')
        .run(email, fullName, passwordHash);
      return Number(info.lastInsertRowid);
    }
    const store = loadJsonStore();
    store.seq.users += 1;
    const id = store.seq.users;
    store.users.push({
      id,
      email,
      full_name: fullName,
      password_hash: passwordHash,
      created_at: new Date().toISOString(),
    });
    saveJsonStore();
    return id;
  },

  updateUserName(userId: number, fullName: string) {
    if (sqliteDb) {
      sqliteDb.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(fullName, userId);
      return;
    }
    const store = loadJsonStore();
    const u = store.users.find((x) => x.id === userId);
    if (u) {
      u.full_name = fullName;
      saveJsonStore();
    }
  },

  getProfile(userId: number) {
    if (sqliteDb) {
      return sqliteDb.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId) as
        | Record<string, any>
        | undefined;
    }
    const store = loadJsonStore();
    return store.profiles.find((p) => p.user_id === userId);
  },

  upsertProfile(userId: number, p: Record<string, any>) {
    if (sqliteDb) {
      sqliteDb
        .prepare(`
        INSERT INTO user_profiles (
          user_id, age, pan_masked, city, is_metro, residential_status, employment_type,
          financial_year, preferred_regime, ai_consent_granted, ai_provider, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(user_id) DO UPDATE SET
          age = excluded.age,
          pan_masked = excluded.pan_masked,
          city = excluded.city,
          is_metro = excluded.is_metro,
          residential_status = excluded.residential_status,
          employment_type = excluded.employment_type,
          financial_year = excluded.financial_year,
          preferred_regime = excluded.preferred_regime,
          ai_consent_granted = excluded.ai_consent_granted,
          ai_provider = excluded.ai_provider,
          updated_at = datetime('now')
      `)
        .run(
          userId,
          p.age,
          p.pan_masked,
          p.city,
          p.is_metro,
          p.residential_status,
          p.employment_type,
          p.financial_year,
          p.preferred_regime,
          p.ai_consent_granted,
          p.ai_provider
        );
      return this.getProfile(userId);
    }
    const store = loadJsonStore();
    const idx = store.profiles.findIndex((x) => x.user_id === userId);
    const record = { user_id: userId, ...p, updated_at: new Date().toISOString() };
    if (idx >= 0) store.profiles[idx] = record;
    else store.profiles.push(record);
    saveJsonStore();
    return record;
  },

  getIncome(userId: number, fy: string) {
    if (sqliteDb) {
      return sqliteDb
        .prepare('SELECT * FROM income_details WHERE user_id = ? AND financial_year = ?')
        .get(userId, fy) as Record<string, any> | undefined;
    }
    const store = loadJsonStore();
    return store.income.find((x) => x.user_id === userId && x.financial_year === fy);
  },

  upsertIncome(userId: number, fy: string, data: Record<string, number>) {
    if (sqliteDb) {
      sqliteDb
        .prepare(`
        INSERT INTO income_details (
          user_id, financial_year, salary_income, house_property_income, business_income,
          stcg_111a, ltcg_112a, capital_gains_other, savings_interest, fd_interest,
          other_income, exempt_income, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, financial_year) DO UPDATE SET
          salary_income = excluded.salary_income,
          house_property_income = excluded.house_property_income,
          business_income = excluded.business_income,
          stcg_111a = excluded.stcg_111a,
          ltcg_112a = excluded.ltcg_112a,
          capital_gains_other = excluded.capital_gains_other,
          savings_interest = excluded.savings_interest,
          fd_interest = excluded.fd_interest,
          other_income = excluded.other_income,
          exempt_income = excluded.exempt_income,
          updated_at = datetime('now')
      `)
        .run(
          userId,
          fy,
          data.salary_income,
          data.house_property_income,
          data.business_income,
          data.stcg_111a,
          data.ltcg_112a,
          data.capital_gains_other,
          data.savings_interest,
          data.fd_interest,
          data.other_income,
          data.exempt_income
        );
      return;
    }
    const store = loadJsonStore();
    const idx = store.income.findIndex((x) => x.user_id === userId && x.financial_year === fy);
    const rec = { user_id: userId, financial_year: fy, ...data, updated_at: new Date().toISOString() };
    if (idx >= 0) store.income[idx] = rec;
    else store.income.push(rec);
    saveJsonStore();
  },

  deleteIncome(userId: number, fy: string) {
    if (sqliteDb) {
      sqliteDb.prepare('DELETE FROM income_details WHERE user_id = ? AND financial_year = ?').run(userId, fy);
      return;
    }
    const store = loadJsonStore();
    store.income = store.income.filter((x) => !(x.user_id === userId && x.financial_year === fy));
    saveJsonStore();
  },

  getDeductions(userId: number, fy: string) {
    if (sqliteDb) {
      return sqliteDb
        .prepare('SELECT * FROM deductions WHERE user_id = ? AND financial_year = ?')
        .get(userId, fy) as Record<string, any> | undefined;
    }
    const store = loadJsonStore();
    return store.deductions.find((x) => x.user_id === userId && x.financial_year === fy);
  },

  upsertDeductions(userId: number, fy: string, data: Record<string, any>) {
    if (sqliteDb) {
      sqliteDb
        .prepare(`
        INSERT INTO deductions (
          user_id, financial_year, basic_plus_da, hra_received, rent_paid, is_metro,
          hra_exemption, professional_tax, lta_exemption, sec_80c, sec_80ccd_1b, sec_80ccd_2,
          sec_80d_self, sec_80d_parents, parents_senior_citizen, sec_80e, sec_80g, sec_80g_mode,
          sec_24b, sec_80tta_ttb, other_deductions, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, financial_year) DO UPDATE SET
          basic_plus_da = excluded.basic_plus_da,
          hra_received = excluded.hra_received,
          rent_paid = excluded.rent_paid,
          is_metro = excluded.is_metro,
          hra_exemption = excluded.hra_exemption,
          professional_tax = excluded.professional_tax,
          lta_exemption = excluded.lta_exemption,
          sec_80c = excluded.sec_80c,
          sec_80ccd_1b = excluded.sec_80ccd_1b,
          sec_80ccd_2 = excluded.sec_80ccd_2,
          sec_80d_self = excluded.sec_80d_self,
          sec_80d_parents = excluded.sec_80d_parents,
          parents_senior_citizen = excluded.parents_senior_citizen,
          sec_80e = excluded.sec_80e,
          sec_80g = excluded.sec_80g,
          sec_80g_mode = excluded.sec_80g_mode,
          sec_24b = excluded.sec_24b,
          sec_80tta_ttb = excluded.sec_80tta_ttb,
          other_deductions = excluded.other_deductions,
          updated_at = datetime('now')
      `)
        .run(
          userId,
          fy,
          data.basic_plus_da,
          data.hra_received,
          data.rent_paid,
          data.is_metro,
          data.hra_exemption,
          data.professional_tax,
          data.lta_exemption,
          data.sec_80c,
          data.sec_80ccd_1b,
          data.sec_80ccd_2,
          data.sec_80d_self,
          data.sec_80d_parents,
          data.parents_senior_citizen,
          data.sec_80e,
          data.sec_80g,
          data.sec_80g_mode,
          data.sec_24b,
          data.sec_80tta_ttb,
          data.other_deductions
        );
      return;
    }
    const store = loadJsonStore();
    const idx = store.deductions.findIndex((x) => x.user_id === userId && x.financial_year === fy);
    const rec = { user_id: userId, financial_year: fy, ...data, updated_at: new Date().toISOString() };
    if (idx >= 0) store.deductions[idx] = rec;
    else store.deductions.push(rec);
    saveJsonStore();
  },

  deleteDeductions(userId: number, fy: string) {
    if (sqliteDb) {
      sqliteDb.prepare('DELETE FROM deductions WHERE user_id = ? AND financial_year = ?').run(userId, fy);
      return;
    }
    const store = loadJsonStore();
    store.deductions = store.deductions.filter((x) => !(x.user_id === userId && x.financial_year === fy));
    saveJsonStore();
  },

  insertCalculation(row: {
    user_id: number;
    financial_year: string;
    label: string;
    gross_income: number;
    old_taxable_income: number;
    new_taxable_income: number;
    old_tax: number;
    new_tax: number;
    recommended_regime: string;
    estimated_savings: number;
    result_json: string;
  }): number {
    if (sqliteDb) {
      const info = sqliteDb
        .prepare(`
        INSERT INTO tax_calculations (
          user_id, financial_year, label, gross_income, old_taxable_income,
          new_taxable_income, old_tax, new_tax, recommended_regime, estimated_savings, result_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
        .run(
          row.user_id,
          row.financial_year,
          row.label,
          row.gross_income,
          row.old_taxable_income,
          row.new_taxable_income,
          row.old_tax,
          row.new_tax,
          row.recommended_regime,
          row.estimated_savings,
          row.result_json
        );
      return Number(info.lastInsertRowid);
    }
    const store = loadJsonStore();
    store.seq.calc += 1;
    const id = store.seq.calc;
    store.calculations.push({ id, ...row, created_at: new Date().toISOString() });
    saveJsonStore();
    return id;
  },

  listCalculations(userId: number) {
    if (sqliteDb) {
      return sqliteDb
        .prepare(`
        SELECT id, financial_year, label, gross_income, old_taxable_income, new_taxable_income,
               old_tax, new_tax, recommended_regime, estimated_savings, result_json, created_at
        FROM tax_calculations WHERE user_id = ? ORDER BY id DESC LIMIT 30
      `)
        .all(userId) as Array<Record<string, any>>;
    }
    const store = loadJsonStore();
    return store.calculations.filter((x) => x.user_id === userId).slice(-30).reverse();
  },

  deleteCalculation(id: number, userId: number) {
    if (sqliteDb) {
      sqliteDb.prepare('DELETE FROM tax_calculations WHERE id = ? AND user_id = ?').run(id, userId);
      return;
    }
    const store = loadJsonStore();
    store.calculations = store.calculations.filter((x) => !(x.id === id && x.user_id === userId));
    saveJsonStore();
  },

  insertReport(row: {
    user_id: number;
    calculation_id: number | null;
    financial_year: string;
    title: string;
    summary_json: string;
  }): number {
    if (sqliteDb) {
      const info = sqliteDb
        .prepare(`
        INSERT INTO tax_reports (user_id, calculation_id, financial_year, title, summary_json)
        VALUES (?, ?, ?, ?, ?)
      `)
        .run(row.user_id, row.calculation_id, row.financial_year, row.title, row.summary_json);
      return Number(info.lastInsertRowid);
    }
    const store = loadJsonStore();
    store.seq.rep += 1;
    const id = store.seq.rep;
    store.reports.push({ id, ...row, created_at: new Date().toISOString() });
    saveJsonStore();
    return id;
  },

  listReports(userId: number) {
    if (sqliteDb) {
      return sqliteDb
        .prepare(`
        SELECT id, calculation_id, financial_year, title, summary_json, created_at
        FROM tax_reports WHERE user_id = ? ORDER BY id DESC LIMIT 30
      `)
        .all(userId) as Array<Record<string, any>>;
    }
    const store = loadJsonStore();
    return store.reports.filter((x) => x.user_id === userId).slice(-30).reverse();
  },

  listChatHistory(userId: number, limit = 60) {
    if (sqliteDb) {
      return sqliteDb
        .prepare(`
        SELECT id, role, content, source_type, verified_rules_json, created_at
        FROM chat_history WHERE user_id = ? ORDER BY id ASC LIMIT ?
      `)
        .all(userId, limit) as Array<Record<string, any>>;
    }
    const store = loadJsonStore();
    return store.chat.filter((x) => x.user_id === userId).slice(-limit);
  },

  insertChatMessage(row: {
    user_id: number;
    role: string;
    content: string;
    source_type: string;
    verified_rules_json: string;
  }): number {
    if (sqliteDb) {
      const info = sqliteDb
        .prepare(
          'INSERT INTO chat_history (user_id, role, content, source_type, verified_rules_json) VALUES (?, ?, ?, ?, ?)'
        )
        .run(row.user_id, row.role, row.content, row.source_type, row.verified_rules_json);
      return Number(info.lastInsertRowid);
    }
    const store = loadJsonStore();
    store.seq.chat += 1;
    const id = store.seq.chat;
    store.chat.push({ id, ...row, created_at: new Date().toISOString() });
    saveJsonStore();
    return id;
  },

  clearChatHistory(userId: number) {
    if (sqliteDb) {
      sqliteDb.prepare('DELETE FROM chat_history WHERE user_id = ?').run(userId);
      return;
    }
    const store = loadJsonStore();
    store.chat = store.chat.filter((x) => x.user_id !== userId);
    saveJsonStore();
  },
};

export function seedSampleDataForUser(userId: number, financialYear = '2025-26'): void {
  if (!dbRepo.getIncome(userId, financialYear)) {
    dbRepo.upsertIncome(userId, financialYear, {
      salary_income: 1850000,
      house_property_income: 120000,
      business_income: 0,
      stcg_111a: 45000,
      ltcg_112a: 160000,
      capital_gains_other: 0,
      savings_interest: 18500,
      fd_interest: 42000,
      other_income: 15000,
      exempt_income: 24000,
    });
  }

  if (!dbRepo.getDeductions(userId, financialYear)) {
    dbRepo.upsertDeductions(userId, financialYear, {
      basic_plus_da: 925000,
      hra_received: 360000,
      rent_paid: 330000,
      is_metro: 1,
      hra_exemption: 237500,
      professional_tax: 2400,
      lta_exemption: 25000,
      sec_80c: 125000,
      sec_80ccd_1b: 25000,
      sec_80ccd_2: 60000,
      sec_80d_self: 22000,
      sec_80d_parents: 35000,
      parents_senior_citizen: 1,
      sec_80e: 0,
      sec_80g: 10000,
      sec_80g_mode: '50_percent_no_limit',
      sec_24b: 150000,
      sec_80tta_ttb: 10000,
      other_deductions: 0,
    });
  }
}

function seedDemoUser(): void {
  const demoEmail = 'arjun.mehta@taxsaathi.in';
  const existing = dbRepo.findUserByEmail(demoEmail);
  if (existing) return;

  const passwordHash = hashPassword('Demo@2026');
  const userId = dbRepo.createUser(demoEmail, 'Arjun Mehta', passwordHash);

  dbRepo.upsertProfile(userId, {
    age: 34,
    pan_masked: 'ABCPM****K',
    city: 'Bengaluru',
    is_metro: 1,
    residential_status: 'resident',
    employment_type: 'salaried',
    financial_year: '2025-26',
    preferred_regime: 'auto',
    ai_consent_granted: 0,
    ai_provider: 'gemini',
  });

  seedSampleDataForUser(userId, '2025-26');
}
