# Tax Saving Assistant — AI-Powered Indian Tax Planning & Optimisation System

A full-stack Indian Income Tax planning, Old vs New Regime comparison, deduction validation, and AI advisory platform tailored for **FY 2025-26 (AY 2026-27)** and **FY 2024-25 (AY 2025-26)**.

## Architecture Overview

- **Frontend (`/src`)**: React 19 + TypeScript + Tailwind CSS v4 + Chart.js (`react-chartjs-2`) + `jsPDF` (`jspdf-autotable`) for downloadable PDF tax reports.
- **Backend (`/server.ts`, `/server/*`)**: Node.js + Express.js handling scrypt-salted authentication, HMAC-SHA256 Bearer sessions, rate limiting, SQLite persistence (`node:sqlite`), and configurable Gemini / rule-based AI advisory.
- **Python Tax Engine (`/python_tax_engine/*`)**: Dedicated Python REST microservice (Flask with stdlib HTTP fallback) encapsulating all deterministic Indian tax slab, deduction, HRA, Capital Gains, Section 87A rebate, marginal relief, surcharge, and 4% cess calculations.
- **Database (`data/tax_assistant.db`)**: SQLite database with tables for `users`, `user_profiles`, `income_details`, `deductions`, `tax_calculations`, `tax_reports`, and `chat_history`.

## Tax Accuracy Highlights (FY 2025-26 / AY 2026-27)

- **New Tax Regime (Section 115BAC)**: Revised 0–₹4L (0%), ₹4L–₹8L (5%), ₹8L–₹12L (10%), ₹12L–₹16L (15%), ₹16L–₹20L (20%), ₹20L–₹24L (25%), >₹24L (30%) slabs; ₹75,000 Standard Deduction; Section 87A rebate up to ₹60,000 for resident normal taxable income ≤ ₹12,00,000 with marginal relief; 14% Employer NPS u/s 80CCD(2).
- **Old Tax Regime**: Age-dependent slabs (`<60`, `60–79` Senior, `80+` Super Senior), ₹50,000 Standard Deduction, HRA u/s 10(13A) formula, 80C (₹1.5L), 80CCD(1B) (₹50k), 80D (Self & Parents), 80E, 80G, 24(b) (₹2L), 80TTA/80TTB.
- **Capital Gains, Surcharge & Cess**: STCG 111A (20%), LTCG 112A (12.5% above ₹1.25L exemption, excluded from 87A rebate), surcharge marginal relief at ₹50L/₹1Cr/₹2Cr/₹5Cr, and 4% Health & Education Cess.

## Local Installation & Running

1. **Install Node.js dependencies**:
   ```bash
   npm install
   ```
2. **(Optional) Install Python Flask dependencies**:
   ```bash
   pip install -r python_tax_engine/requirements.txt
   ```
   *(If Flask is not installed, `python_tax_engine/app.py` automatically runs using Python 3.11's built-in `ThreadingHTTPServer`.)*
3. **Configure environment variables**:
   Copy `.env.example` to `.env` and set `GEMINI_API_KEY` if you want Gemini-powered explanations (otherwise the built-in rule-based advisor runs automatically).
4. **Run the Python Tax Engine unit tests**:
   ```bash
   python3 -m unittest discover -s python_tax_engine -p "test_*.py" -v
   ```
5. **Start the full-stack application** (Express automatically spawns and health-checks the Python Tax Engine):
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.
6. **Production build**:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Deploying to Vercel (via GitHub)

This repository includes `vercel.json` and `api/index.ts` so all `/api/*` endpoints run as Vercel Serverless Functions alongside the static `dist/` frontend:
- **`vercel.json`** routes `/api/(.*)` to `/api/index` and SPA routes to `/index.html`.
- **`api/index.ts`** serves the Express backend without calling `app.listen()`.
- **`server/db.ts`** writes SQLite/storage into `/tmp/tax_assistant_data` on Vercel (since Vercel's project root is read-only). Note: `/tmp` on serverless containers is ephemeral across cold starts; for durable multi-region cloud persistence, connect an external database or run on a persistent Node server.
- **`server/pythonClient.ts`** automatically uses `PYTHON_TAX_ENGINE_URL` if you host `python_tax_engine/app.py` separately, or falls back seamlessly to `server/taxEngineFallback.ts` inside Vercel Node.js functions.

### Push to GitHub & Configure Vercel
1. Add your GitHub repository remote and push:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. In **Vercel → Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` (your Gemini API key, optional — falls back to rule-based advisor if omitted)
   - `SESSION_SECRET` (any long random string for signing session tokens across serverless instances)
3. Redeploy on Vercel. All `/api/*` routes (login, register, tax calculation, optimisation, reports, advisor) will work immediately.

## Demo Account

Use **Explore Instant Demo Account** in the Sign-In modal (`arjun.mehta@taxsaathi.in` / `Demo@2026`) or register a new account with sample data preloaded.

