import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'tax_assistant.db');
export const db = new DatabaseSync(DB_PATH);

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

export function initDatabase(): void {
  db.exec(`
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

  seedDemoUser();
}

export function seedSampleDataForUser(userId: number, financialYear = '2025-26'): void {
  const existingIncome = db
    .prepare('SELECT id FROM income_details WHERE user_id = ? AND financial_year = ?')
    .get(userId, financialYear);
  if (!existingIncome) {
    db.prepare(`
      INSERT INTO income_details (
        user_id, financial_year, salary_income, house_property_income, business_income,
        stcg_111a, ltcg_112a, capital_gains_other, savings_interest, fd_interest, other_income, exempt_income
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, financialYear, 1850000, 120000, 0, 45000, 160000, 0, 18500, 42000, 15000, 24000);
  }

  const existingDed = db
    .prepare('SELECT id FROM deductions WHERE user_id = ? AND financial_year = ?')
    .get(userId, financialYear);
  if (!existingDed) {
    db.prepare(`
      INSERT INTO deductions (
        user_id, financial_year, basic_plus_da, hra_received, rent_paid, is_metro,
        hra_exemption, professional_tax, lta_exemption, sec_80c, sec_80ccd_1b, sec_80ccd_2,
        sec_80d_self, sec_80d_parents, parents_senior_citizen, sec_80e, sec_80g, sec_80g_mode,
        sec_24b, sec_80tta_ttb, other_deductions
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      financialYear,
      925000,
      360000,
      330000,
      1,
      237500,
      2400,
      25000,
      125000,
      25000,
      60000,
      22000,
      35000,
      1,
      0,
      10000,
      '50_percent_no_limit',
      150000,
      10000,
      0
    );
  }
}

function seedDemoUser(): void {
  const demoEmail = 'arjun.mehta@taxsaathi.in';
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail) as { id: number } | undefined;
  if (existing) return;

  const passwordHash = hashPassword('Demo@2026');
  const insertUser = db
    .prepare('INSERT INTO users (email, full_name, password_hash) VALUES (?, ?, ?)')
    .run(demoEmail, 'Arjun Mehta', passwordHash);
  const userId = Number(insertUser.lastInsertRowid);

  db.prepare(`
    INSERT INTO user_profiles (
      user_id, age, pan_masked, city, is_metro, residential_status, employment_type, financial_year, preferred_regime, ai_consent_granted, ai_provider
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(userId, 34, 'ABCPM****K', 'Bengaluru', 1, 'resident', 'salaried', '2025-26', 'auto', 0, 'gemini');

  seedSampleDataForUser(userId, '2025-26');
}
