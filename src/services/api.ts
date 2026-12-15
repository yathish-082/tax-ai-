import type {
  User,
  UserProfile,
  IncomeDetails,
  DeductionsDetails,
  TaxCalculationResult,
  OptimizationResult,
  TaxCalculationSnapshot,
  TaxReportRecord,
  ChatMessage,
} from '../types/tax';

// In-memory Bearer token (never persisted in localStorage/sessionStorage)
let authToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function setUnauthorizedHandler(cb: () => void) {
  onUnauthorizedCallback = cb;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  previewTax(payload: {
    salary_income: number;
    sec_80c: number;
    hra_exemption: number;
    sec_80d_self: number;
    financial_year?: string;
  }) {
    return request<TaxCalculationResult>('/api/tax/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  register(payload: { email: string; fullName: string; password: string; loadSample?: boolean }) {
    return request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  getMe() {
    return request<{ user: User; profile: UserProfile }>('/api/auth/me');
  },

  updateProfile(payload: Partial<UserProfile> & { fullName?: string }) {
    return request<{ ok: boolean; profile: UserProfile }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  loadSampleData(financial_year?: string) {
    return request<{ ok: boolean; financial_year: string }>('/api/profile/load-sample', {
      method: 'POST',
      body: JSON.stringify({ financial_year }),
    });
  },

  getSummary(fy?: string) {
    const query = fy ? `?fy=${encodeURIComponent(fy)}` : '';
    return request<{
      financial_year: '2025-26' | '2024-25';
      profile: UserProfile;
      income: IncomeDetails;
      deductions: DeductionsDetails;
      calculation: TaxCalculationResult;
      optimization: OptimizationResult;
    }>(`/api/tax/summary${query}`);
  },

  saveIncome(payload: IncomeDetails & { financial_year: string }) {
    return request<{ ok: boolean; financial_year: string; income: IncomeDetails }>('/api/income', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  saveDeductions(payload: DeductionsDetails & { financial_year: string }) {
    return request<{ ok: boolean; financial_year: string; deductions: DeductionsDetails }>('/api/deductions', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  calculateAndSaveSnapshot(payload: {
    financial_year: string;
    label?: string;
    saveSnapshot?: boolean;
  }) {
    return request<{
      calculation: TaxCalculationResult;
      optimization: OptimizationResult;
      savedCalculationId: number | null;
    }>('/api/tax/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getCalculations() {
    return request<{ calculations: TaxCalculationSnapshot[] }>('/api/calculations');
  },

  deleteCalculation(id: number) {
    return request<{ ok: boolean }>(`/api/calculations/${id}`, { method: 'DELETE' });
  },

  getReports() {
    return request<{ reports: TaxReportRecord[] }>('/api/reports');
  },

  createReport(payload: { financial_year: string; title?: string }) {
    return request<{ report: TaxReportRecord }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAdvisorHistory() {
    return request<{ messages: ChatMessage[] }>('/api/advisor/history');
  },

  clearAdvisorHistory() {
    return request<{ ok: boolean }>('/api/advisor/history', { method: 'DELETE' });
  },

  askAdvisor(question: string) {
    return request<{ reply: ChatMessage }>('/api/advisor/ask', {
      method: 'POST',
      body: JSON.stringify({ question }),
    });
  },
};
