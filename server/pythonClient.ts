import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import {
  compareRegimesFallback,
  optimizeTaxPlanFallback,
  getRulesFallback,
} from './taxEngineFallback.ts';

const PYTHON_PORT = Number(process.env.PYTHON_TAX_PORT || 5001);
const EXTERNAL_URL = process.env.PYTHON_TAX_ENGINE_URL
  ? process.env.PYTHON_TAX_ENGINE_URL.replace(/\/$/, '')
  : '';
const LOCAL_URL = `http://127.0.0.1:${PYTHON_PORT}`;
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

let pythonProcess: ChildProcess | null = null;
let readyPromise: Promise<boolean> | null = null;

async function pingHealth(baseUrl: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${baseUrl}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export async function ensurePythonTaxEngine(): Promise<boolean> {
  // If an external Python Flask service URL is configured (e.g. Render/Railway), check it
  if (EXTERNAL_URL) {
    return pingHealth(EXTERNAL_URL);
  }

  // On Vercel/serverless without an external Python URL, use deterministic TS mirror directly
  if (IS_SERVERLESS) {
    return false;
  }

  if (await pingHealth(LOCAL_URL)) return true;
  if (readyPromise) return readyPromise;

  readyPromise = new Promise<boolean>((resolve) => {
    try {
      const scriptPath = path.resolve(process.cwd(), 'python_tax_engine', 'app.py');
      pythonProcess = spawn('python3', [scriptPath], {
        env: { ...process.env, PYTHON_TAX_PORT: String(PYTHON_PORT) },
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      pythonProcess.stdout?.on('data', (chunk) => {
        console.log(`[PythonTaxEngine] ${chunk.toString().trim()}`);
      });
      pythonProcess.stderr?.on('data', (chunk) => {
        console.error(`[PythonTaxEngine] ${chunk.toString().trim()}`);
      });
      pythonProcess.on('error', () => {
        pythonProcess = null;
        readyPromise = null;
        resolve(false);
      });
      pythonProcess.on('exit', () => {
        pythonProcess = null;
        readyPromise = null;
      });

      let attempts = 0;
      const interval = setInterval(async () => {
        attempts += 1;
        if (await pingHealth(LOCAL_URL)) {
          clearInterval(interval);
          resolve(true);
        } else if (attempts > 25) {
          clearInterval(interval);
          resolve(false);
        }
      }, 200);
    } catch {
      resolve(false);
    }
  });

  return readyPromise;
}

export async function callPythonTaxCalculate(payload: {
  income: Record<string, unknown>;
  deductions: Record<string, unknown>;
  profile: Record<string, unknown>;
  financial_year: string;
}) {
  const baseUrl = EXTERNAL_URL || LOCAL_URL;
  const pythonUp = await ensurePythonTaxEngine();
  if (pythonUp) {
    try {
      const res = await fetch(`${baseUrl}/api/tax/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return res.json();
    } catch {
      // fall through to deterministic TypeScript mirror
    }
  }
  return compareRegimesFallback(payload);
}

export async function callPythonTaxOptimize(payload: {
  income: Record<string, unknown>;
  deductions: Record<string, unknown>;
  profile: Record<string, unknown>;
  financial_year: string;
}) {
  const baseUrl = EXTERNAL_URL || LOCAL_URL;
  const pythonUp = await ensurePythonTaxEngine();
  if (pythonUp) {
    try {
      const res = await fetch(`${baseUrl}/api/tax/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return res.json();
    } catch {
      // fall through
    }
  }
  return optimizeTaxPlanFallback(payload);
}

export async function callPythonTaxRules(fy = '2025-26') {
  const baseUrl = EXTERNAL_URL || LOCAL_URL;
  const pythonUp = await ensurePythonTaxEngine();
  if (pythonUp) {
    try {
      const res = await fetch(`${baseUrl}/api/tax/rules?fy=${encodeURIComponent(fy)}`);
      if (res.ok) return res.json();
    } catch {
      // fall through
    }
  }
  return getRulesFallback(fy);
}

export function stopPythonTaxEngine(): void {
  if (pythonProcess && !pythonProcess.killed) {
    pythonProcess.kill('SIGTERM');
    pythonProcess = null;
  }
}
