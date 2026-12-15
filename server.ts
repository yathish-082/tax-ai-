import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { db, initDatabase, hashPassword, verifyPassword, seedSampleDataForUser } from './server/db.ts';
import { signToken, requireAuth, rateLimit, type AuthenticatedRequest } from './server/auth.ts';
import {
  ensurePythonTaxEngine,
  callPythonTaxCalculate,
  callPythonTaxOptimize,
  callPythonTaxRules,
  stopPythonTaxEngine,
} from './server/pythonClient.ts';
import { askTaxAdvisor } from './server/aiAdvisor.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function sanitizeNonNeg(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, 1_000_000_000_000);
}

function sanitizeStr(val: unknown, maxLen = 120): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getUserFinancialState(userId: number, requestedFy?: string) {
  const profile = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId) as
    | Record<string, any>
    | undefined;
  const fy = requestedFy === '2024-25' || requestedFy === '2025-26' ? requestedFy : profile?.financial_year || '2025-26';

  const income =
    (db
      .prepare('SELECT * FROM income_details WHERE user_id = ? AND financial_year = ?')
      .get(userId, fy) as Record<string, any> | undefined) || {
      salary_income: 0,
      house_property_income: 0,
      business_income: 0,
      stcg_111a: 0,
      ltcg_112a: 0,
      capital_gains_other: 0,
      savings_interest: 0,
      fd_interest: 0,
      other_income: 0,
      exempt_income: 0,
    };

  const deductions =
    (db
      .prepare('SELECT * FROM deductions WHERE user_id = ? AND financial_year = ?')
      .get(userId, fy) as Record<string, any> | undefined) || {
      basic_plus_da: 0,
      hra_received: 0,
      rent_paid: 0,
      is_metro: 1,
      hra_exemption: 0,
      professional_tax: 0,
      lta_exemption: 0,
      sec_80c: 0,
      sec_80ccd_1b: 0,
      sec_80ccd_2: 0,
      sec_80d_self: 0,
      sec_80d_parents: 0,
      parents_senior_citizen: 0,
      sec_80e: 0,
      sec_80g: 0,
      sec_80g_mode: '50_percent_no_limit',
      sec_24b: 0,
      sec_80tta_ttb: 0,
      other_deductions: 0,
    };

  return { profile: profile || { age: 32, residential_status: 'resident', financial_year: fy }, income, deductions, fy };
}

async function createApp() {
  initDatabase();
  await ensurePythonTaxEngine();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health endpoint
  app.get('/api/health', async (_req, res) => {
    try {
      const rules = await callPythonTaxRules('2025-26');
      res.json({ ok: true, database: 'sqlite', taxEngine: rules.label });
    } catch (err) {
      res.status(503).json({ ok: false, error: err instanceof Error ? err.message : 'Service unavailable' });
    }
  });

  // Public tax rules reference endpoint
  app.get('/api/tax/rules', async (req, res) => {
    try {
      const fy = typeof req.query.fy === 'string' ? req.query.fy : '2025-26';
      const rules = await callPythonTaxRules(fy);
      res.json(rules);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load rules' });
    }
  });

  // Public quick preview calculator (used for interactive landing page widget)
  app.post('/api/tax/preview', rateLimit(40, 60_000, 'preview'), async (req, res) => {
    try {
      const salary = sanitizeNonNeg(req.body?.salary_income);
      const sec80c = sanitizeNonNeg(req.body?.sec_80c);
      const hra = sanitizeNonNeg(req.body?.hra_exemption);
      const sec80d = sanitizeNonNeg(req.body?.sec_80d_self);
      const fy = req.body?.financial_year === '2024-25' ? '2024-25' : '2025-26';
      const result = await callPythonTaxCalculate({
        income: { salary_income: salary },
        deductions: { sec_80c: sec80c, hra_exemption: hra, sec_80d_self: sec80d },
        profile: { age: 32, residential_status: 'resident' },
        financial_year: fy,
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Calculation failed' });
    }
  });

  // AUTH ROUTES
  app.post('/api/auth/register', rateLimit(15, 60_000, 'auth_register'), (req, res) => {
    const email = sanitizeStr(req.body?.email, 160).toLowerCase();
    const fullName = sanitizeStr(req.body?.fullName, 100);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const loadSample = Boolean(req.body?.loadSample);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const hash = hashPassword(password);
    const info = db
      .prepare('INSERT INTO users (email, full_name, password_hash) VALUES (?, ?, ?)')
      .run(email, fullName, hash);
    const userId = Number(info.lastInsertRowid);

    db.prepare(`
      INSERT INTO user_profiles (user_id, age, city, is_metro, residential_status, employment_type, financial_year)
      VALUES (?, 32, 'Bengaluru', 1, 'resident', 'salaried', '2025-26')
    `).run(userId);

    if (loadSample) {
      seedSampleDataForUser(userId, '2025-26');
    }

    const token = signToken({ id: userId, email, full_name: fullName });
    res.status(201).json({
      token,
      user: { id: userId, email, fullName },
    });
  });

  app.post('/api/auth/login', rateLimit(20, 60_000, 'auth_login'), (req, res) => {
    const email = sanitizeStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = db
      .prepare('SELECT id, email, full_name, password_hash FROM users WHERE email = ?')
      .get(email) as { id: number; email: string; full_name: string; password_hash: string } | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(user);
    res.json({
      token,
      user: { id: user.id, email: user.email, fullName: user.full_name },
    });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = db
      .prepare('SELECT id, email, full_name, created_at FROM users WHERE id = ?')
      .get(req.user!.userId) as Record<string, any> | undefined;
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const profile = db
      .prepare('SELECT * FROM user_profiles WHERE user_id = ?')
      .get(req.user!.userId) as Record<string, any> | undefined;
    res.json({
      user: { id: user.id, email: user.email, fullName: user.full_name, createdAt: user.created_at },
      profile,
    });
  });

  // PROFILE & SETTINGS
  app.put('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const fullName = sanitizeStr(req.body?.fullName, 100);
    const age = Math.min(110, Math.max(18, Math.round(Number(req.body?.age || 32))));
    const panMasked = sanitizeStr(req.body?.pan_masked, 20).toUpperCase();
    const city = sanitizeStr(req.body?.city, 60) || 'Bengaluru';
    const isMetro = req.body?.is_metro ? 1 : 0;
    const residentialStatus =
      req.body?.residential_status === 'non_resident' ? 'non_resident' : 'resident';
    const employmentType = ['salaried', 'business', 'freelancer', 'retired'].includes(
      req.body?.employment_type
    )
      ? req.body.employment_type
      : 'salaried';
    const financialYear = req.body?.financial_year === '2024-25' ? '2024-25' : '2025-26';
    const preferredRegime = ['auto', 'old', 'new'].includes(req.body?.preferred_regime)
      ? req.body.preferred_regime
      : 'auto';
    const aiConsentGranted = req.body?.ai_consent_granted ? 1 : 0;
    const aiProvider = req.body?.ai_provider === 'rule-based' ? 'rule-based' : 'gemini';

    if (fullName.length >= 2) {
      db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(fullName, userId);
    }

    db.prepare(`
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
    `).run(
      userId,
      age,
      panMasked,
      city,
      isMetro,
      residentialStatus,
      employmentType,
      financialYear,
      preferredRegime,
      aiConsentGranted,
      aiProvider
    );

    const updated = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId);
    res.json({ ok: true, profile: updated });
  });

  // LOAD SAMPLE DATA FOR CURRENT USER
  app.post('/api/profile/load-sample', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const { fy } = getUserFinancialState(userId, typeof req.body?.financial_year === 'string' ? req.body.financial_year : undefined);
    db.prepare('DELETE FROM income_details WHERE user_id = ? AND financial_year = ?').run(userId, fy);
    db.prepare('DELETE FROM deductions WHERE user_id = ? AND financial_year = ?').run(userId, fy);
    seedSampleDataForUser(userId, fy);
    res.json({ ok: true, financial_year: fy });
  });

  // INCOME DETAILS
  app.get('/api/income', requireAuth, (req: AuthenticatedRequest, res) => {
    const fy = typeof req.query.fy === 'string' ? req.query.fy : undefined;
    const state = getUserFinancialState(req.user!.userId, fy);
    res.json({ financial_year: state.fy, income: state.income });
  });

  app.put('/api/income', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const fy = req.body?.financial_year === '2024-25' ? '2024-25' : '2025-26';
    const data = {
      salary_income: sanitizeNonNeg(req.body?.salary_income),
      house_property_income: sanitizeNonNeg(req.body?.house_property_income),
      business_income: sanitizeNonNeg(req.body?.business_income),
      stcg_111a: sanitizeNonNeg(req.body?.stcg_111a),
      ltcg_112a: sanitizeNonNeg(req.body?.ltcg_112a),
      capital_gains_other: sanitizeNonNeg(req.body?.capital_gains_other),
      savings_interest: sanitizeNonNeg(req.body?.savings_interest),
      fd_interest: sanitizeNonNeg(req.body?.fd_interest),
      other_income: sanitizeNonNeg(req.body?.other_income),
      exempt_income: sanitizeNonNeg(req.body?.exempt_income),
    };

    db.prepare(`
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
    `).run(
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

    res.json({ ok: true, financial_year: fy, income: data });
  });

  // DEDUCTIONS
  app.get('/api/deductions', requireAuth, (req: AuthenticatedRequest, res) => {
    const fy = typeof req.query.fy === 'string' ? req.query.fy : undefined;
    const state = getUserFinancialState(req.user!.userId, fy);
    res.json({ financial_year: state.fy, deductions: state.deductions });
  });

  app.put('/api/deductions', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const fy = req.body?.financial_year === '2024-25' ? '2024-25' : '2025-26';
    const sec80gMode = ['50_percent_no_limit', '100_percent', '50_percent_10_agti'].includes(
      req.body?.sec_80g_mode
    )
      ? req.body.sec_80g_mode
      : '50_percent_no_limit';

    const data = {
      basic_plus_da: sanitizeNonNeg(req.body?.basic_plus_da),
      hra_received: sanitizeNonNeg(req.body?.hra_received),
      rent_paid: sanitizeNonNeg(req.body?.rent_paid),
      is_metro: req.body?.is_metro ? 1 : 0,
      hra_exemption: sanitizeNonNeg(req.body?.hra_exemption),
      professional_tax: sanitizeNonNeg(req.body?.professional_tax),
      lta_exemption: sanitizeNonNeg(req.body?.lta_exemption),
      sec_80c: sanitizeNonNeg(req.body?.sec_80c),
      sec_80ccd_1b: sanitizeNonNeg(req.body?.sec_80ccd_1b),
      sec_80ccd_2: sanitizeNonNeg(req.body?.sec_80ccd_2),
      sec_80d_self: sanitizeNonNeg(req.body?.sec_80d_self),
      sec_80d_parents: sanitizeNonNeg(req.body?.sec_80d_parents),
      parents_senior_citizen: req.body?.parents_senior_citizen ? 1 : 0,
      sec_80e: sanitizeNonNeg(req.body?.sec_80e),
      sec_80g: sanitizeNonNeg(req.body?.sec_80g),
      sec_80g_mode: sec80gMode,
      sec_24b: sanitizeNonNeg(req.body?.sec_24b),
      sec_80tta_ttb: sanitizeNonNeg(req.body?.sec_80tta_ttb),
      other_deductions: sanitizeNonNeg(req.body?.other_deductions),
    };

    db.prepare(`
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
    `).run(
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

    res.json({ ok: true, financial_year: fy, deductions: data });
  });

  // LIVE TAX CALCULATION & OPTIMISATION VIA PYTHON SERVICE
  app.get('/api/tax/summary', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const fyParam = typeof req.query.fy === 'string' ? req.query.fy : undefined;
      const { profile, income, deductions, fy } = getUserFinancialState(req.user!.userId, fyParam);
      const [calculation, optimization] = await Promise.all([
        callPythonTaxCalculate({ income, deductions, profile, financial_year: fy }),
        callPythonTaxOptimize({ income, deductions, profile, financial_year: fy }),
      ]);
      res.json({ financial_year: fy, profile, income, deductions, calculation, optimization });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Tax engine request failed' });
    }
  });

  app.post('/api/tax/calculate', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.userId;
      const state = getUserFinancialState(
        userId,
        typeof req.body?.financial_year === 'string' ? req.body.financial_year : undefined
      );
      const income = req.body?.income ? { ...state.income, ...req.body.income } : state.income;
      const deductions = req.body?.deductions ? { ...state.deductions, ...req.body.deductions } : state.deductions;
      const profile = req.body?.profile ? { ...state.profile, ...req.body.profile } : state.profile;

      const [calculation, optimization] = await Promise.all([
        callPythonTaxCalculate({ income, deductions, profile, financial_year: state.fy }),
        callPythonTaxOptimize({ income, deductions, profile, financial_year: state.fy }),
      ]);

      let savedCalculationId: number | null = null;
      if (req.body?.saveSnapshot) {
        const label = sanitizeStr(req.body?.label, 120) || `${calculation.fy_label} Snapshot`;
        const insertRes = db
          .prepare(`
            INSERT INTO tax_calculations (
              user_id, financial_year, label, gross_income, old_taxable_income,
              new_taxable_income, old_tax, new_tax, recommended_regime, estimated_savings, result_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .run(
            userId,
            state.fy,
            label,
            calculation.income_summary.gross_total_income,
            calculation.old_regime.taxable_income,
            calculation.new_regime.taxable_income,
            calculation.old_regime.final_tax_payable,
            calculation.new_regime.final_tax_payable,
            calculation.recommended_regime,
            calculation.estimated_savings,
            JSON.stringify({ calculation, optimization })
          );
        savedCalculationId = Number(insertRes.lastInsertRowid);
      }

      res.json({ calculation, optimization, savedCalculationId });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Calculation failed' });
    }
  });

  // HISTORY & REPORTS
  app.get('/api/calculations', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT id, financial_year, label, gross_income, old_taxable_income, new_taxable_income,
               old_tax, new_tax, recommended_regime, estimated_savings, result_json, created_at
        FROM tax_calculations
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 30
      `)
      .all(req.user!.userId) as Array<Record<string, any>>;

    res.json({
      calculations: rows.map((r) => ({
        ...r,
        result: JSON.parse(r.result_json),
      })),
    });
  });

  app.delete('/api/calculations/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid calculation ID' });
      return;
    }
    db.prepare('DELETE FROM tax_calculations WHERE id = ? AND user_id = ?').run(id, req.user!.userId);
    res.json({ ok: true });
  });

  app.get('/api/reports', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT id, calculation_id, financial_year, title, summary_json, created_at
        FROM tax_reports
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 30
      `)
      .all(req.user!.userId) as Array<Record<string, any>>;

    res.json({
      reports: rows.map((r) => ({
        ...r,
        summary: JSON.parse(r.summary_json),
      })),
    });
  });

  app.post('/api/reports', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.userId;
      const { profile, income, deductions, fy } = getUserFinancialState(
        userId,
        typeof req.body?.financial_year === 'string' ? req.body.financial_year : undefined
      );
      const [calculation, optimization] = await Promise.all([
        callPythonTaxCalculate({ income, deductions, profile, financial_year: fy }),
        callPythonTaxOptimize({ income, deductions, profile, financial_year: fy }),
      ]);

      const title =
        sanitizeStr(req.body?.title, 120) ||
        `Tax Plan Report — ${calculation.fy_label}`;

      const calcRes = db
        .prepare(`
          INSERT INTO tax_calculations (
            user_id, financial_year, label, gross_income, old_taxable_income,
            new_taxable_income, old_tax, new_tax, recommended_regime, estimated_savings, result_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          userId,
          fy,
          title,
          calculation.income_summary.gross_total_income,
          calculation.old_regime.taxable_income,
          calculation.new_regime.taxable_income,
          calculation.old_regime.final_tax_payable,
          calculation.new_regime.final_tax_payable,
          calculation.recommended_regime,
          calculation.estimated_savings,
          JSON.stringify({ calculation, optimization })
        );
      const calculationId = Number(calcRes.lastInsertRowid);

      const summary = {
        taxpayerName: req.user!.fullName,
        financialYear: fy,
        fyLabel: calculation.fy_label,
        calculation,
        optimization,
        income,
        deductions,
      };

      const repRes = db
        .prepare(`
          INSERT INTO tax_reports (user_id, calculation_id, financial_year, title, summary_json)
          VALUES (?, ?, ?, ?, ?)
        `)
        .run(userId, calculationId, fy, title, JSON.stringify(summary));

      res.status(201).json({
        report: {
          id: Number(repRes.lastInsertRowid),
          calculation_id: calculationId,
          financial_year: fy,
          title,
          summary,
          created_at: new Date().toISOString(),
        },
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate report' });
    }
  });

  // AI TAX ADVISOR & CHAT HISTORY
  app.get('/api/advisor/history', requireAuth, (req: AuthenticatedRequest, res) => {
    const messages = db
      .prepare(`
        SELECT id, role, content, source_type, verified_rules_json, created_at
        FROM chat_history
        WHERE user_id = ?
        ORDER BY id ASC
        LIMIT 60
      `)
      .all(req.user!.userId) as Array<Record<string, any>>;

    res.json({
      messages: messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        source_type: m.source_type,
        verified_rules: JSON.parse(m.verified_rules_json || '[]'),
        created_at: m.created_at,
      })),
    });
  });

  app.delete('/api/advisor/history', requireAuth, (req: AuthenticatedRequest, res) => {
    db.prepare('DELETE FROM chat_history WHERE user_id = ?').run(req.user!.userId);
    res.json({ ok: true });
  });

  app.post('/api/advisor/ask', requireAuth, rateLimit(25, 60_000, 'advisor'), async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.userId;
      const question = sanitizeStr(req.body?.question, 800);
      if (question.length < 2) {
        res.status(400).json({ error: 'Please enter a valid question.' });
        return;
      }

      const { profile, income, deductions, fy } = getUserFinancialState(userId);
      const consentGranted = Boolean(profile.ai_consent_granted);
      const preferredProvider = String(profile.ai_provider || 'gemini');

      const [calculation, optimization] = await Promise.all([
        callPythonTaxCalculate({ income, deductions, profile, financial_year: fy }),
        callPythonTaxOptimize({ income, deductions, profile, financial_year: fy }),
      ]);

      const recentHistory = db
        .prepare('SELECT role, content FROM chat_history WHERE user_id = ? ORDER BY id DESC LIMIT 6')
        .all(userId) as Array<{ role: string; content: string }>;

      db.prepare(
        'INSERT INTO chat_history (user_id, role, content, source_type, verified_rules_json) VALUES (?, ?, ?, ?, ?)'
      ).run(userId, 'user', question, 'user', '[]');

      const advisorReply = await askTaxAdvisor({
        question,
        taxContext: calculation,
        optimizationContext: optimization,
        consentGranted,
        preferredProvider,
        history: recentHistory.reverse(),
      });

      const formattedAssistantContent = [
        advisorReply.answer,
        advisorReply.action_steps.length
          ? `\nRecommended Next Steps:\n${advisorReply.action_steps.map((s) => `• ${s}`).join('\n')}`
          : '',
        `\nNote: ${advisorReply.disclaimer}`,
      ]
        .filter(Boolean)
        .join('\n');

      const insertAssistant = db
        .prepare(
          'INSERT INTO chat_history (user_id, role, content, source_type, verified_rules_json) VALUES (?, ?, ?, ?, ?)'
        )
        .run(
          userId,
          'assistant',
          formattedAssistantContent,
          advisorReply.source_type,
          JSON.stringify(advisorReply.verified_rules)
        );

      res.json({
        reply: {
          id: Number(insertAssistant.lastInsertRowid),
          role: 'assistant',
          content: formattedAssistantContent,
          source_type: advisorReply.source_type,
          verified_rules: advisorReply.verified_rules,
          created_at: new Date().toISOString(),
        },
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Advisor failed to respond' });
    }
  });

  // Frontend serving (Vite middleware in dev, dist/ in production)
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build files not found.');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tax Saving Assistant running at http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    stopPythonTaxEngine();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

createApp().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
