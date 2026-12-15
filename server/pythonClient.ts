import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';

const PYTHON_PORT = Number(process.env.PYTHON_TAX_PORT || 5001);
const BASE_URL = (process.env.PYTHON_TAX_ENGINE_URL || `http://127.0.0.1:${PYTHON_PORT}`).replace(/\/$/, '');

let pythonProcess: ChildProcess | null = null;
let readyPromise: Promise<void> | null = null;

async function pingHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${BASE_URL}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export async function ensurePythonTaxEngine(): Promise<void> {
  if (await pingHealth()) return;
  if (readyPromise) return readyPromise;

  readyPromise = new Promise<void>((resolve, reject) => {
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
    pythonProcess.on('exit', (code) => {
      console.warn(`[PythonTaxEngine] exited with code ${code}`);
      pythonProcess = null;
      readyPromise = null;
    });

    let attempts = 0;
    const interval = setInterval(async () => {
      attempts += 1;
      if (await pingHealth()) {
        clearInterval(interval);
        resolve();
      } else if (attempts > 30) {
        clearInterval(interval);
        reject(new Error('Python Tax Engine failed to start in time'));
      }
    }, 200);
  });

  return readyPromise;
}

export async function callPythonTaxCalculate(payload: {
  income: Record<string, unknown>;
  deductions: Record<string, unknown>;
  profile: Record<string, unknown>;
  financial_year: string;
}) {
  await ensurePythonTaxEngine();
  const res = await fetch(`${BASE_URL}/api/tax/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Python Tax Engine error (${res.status})`);
  }
  return res.json();
}

export async function callPythonTaxOptimize(payload: {
  income: Record<string, unknown>;
  deductions: Record<string, unknown>;
  profile: Record<string, unknown>;
  financial_year: string;
}) {
  await ensurePythonTaxEngine();
  const res = await fetch(`${BASE_URL}/api/tax/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Python Tax Engine error (${res.status})`);
  }
  return res.json();
}

export async function callPythonTaxRules(fy = '2025-26') {
  await ensurePythonTaxEngine();
  const res = await fetch(`${BASE_URL}/api/tax/rules?fy=${encodeURIComponent(fy)}`);
  if (!res.ok) {
    throw new Error(`Python Tax Engine rules error (${res.status})`);
  }
  return res.json();
}

export function stopPythonTaxEngine(): void {
  if (pythonProcess && !pythonProcess.killed) {
    pythonProcess.kill('SIGTERM');
    pythonProcess = null;
  }
}
