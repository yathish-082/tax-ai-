import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Bot,
  Calculator,
  CheckCircle2,
  ChevronDown,
  FileText,
  IndianRupee,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Scale,
  Settings,
  Sun,
  TrendingDown,
  X,
  Loader2,
} from 'lucide-react';
import { api, setAuthToken, setUnauthorizedHandler } from './services/api';
import type {
  ChatMessage,
  DeductionsDetails,
  IncomeDetails,
  OptimizationResult,
  TaxCalculationResult,
  TaxCalculationSnapshot,
  TaxReportRecord,
  User,
  UserProfile,
} from './types/tax';
import { formatINR } from './types/tax';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { DashboardView } from './components/DashboardView';
import { IncomeView } from './components/IncomeView';
import { DeductionsView } from './components/DeductionsView';
import { TaxCalculatorView } from './components/TaxCalculatorView';
import { ComparisonView } from './components/ComparisonView';
import { OptimizationView } from './components/OptimizationView';
import { AdvisorView } from './components/AdvisorView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';

type ActiveTab =
  | 'dashboard'
  | 'income'
  | 'deductions'
  | 'calculator'
  | 'comparison'
  | 'optimization'
  | 'advisor'
  | 'reports'
  | 'settings';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'income', label: 'Income Details', icon: IndianRupee },
  { id: 'deductions', label: 'Deductions', icon: Layers },
  { id: 'calculator', label: 'Tax Calculator', icon: Calculator },
  { id: 'comparison', label: 'Old vs New Regime', icon: Scale },
  { id: 'optimization', label: 'Optimisation Engine', icon: TrendingDown },
  { id: 'advisor', label: 'AI Tax Advisor', icon: Bot },
  { id: 'reports', label: 'Reports & History', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [income, setIncome] = useState<IncomeDetails | null>(null);
  const [deductions, setDeductions] = useState<DeductionsDetails | null>(null);
  const [calculation, setCalculation] = useState<TaxCalculationResult | null>(null);
  const [optimization, setOptimization] = useState<OptimizationResult | null>(null);
  const [history, setHistory] = useState<TaxCalculationSnapshot[]>([]);
  const [reports, setReports] = useState<TaxReportRecord[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthToken(null);
      setUser(null);
      showToast('error', 'Your session has expired. Please sign in again.');
    });
  }, [showToast]);

  const loadWorkspaceData = useCallback(
    async (fyOverride?: string) => {
      setLoadingData(true);
      try {
        const [meRes, summaryRes, calcRes, repRes, chatRes] = await Promise.all([
          api.getMe(),
          api.getSummary(fyOverride),
          api.getCalculations(),
          api.getReports(),
          api.getAdvisorHistory(),
        ]);
        setUser(meRes.user);
        setProfile(summaryRes.profile);
        setIncome(summaryRes.income);
        setDeductions(summaryRes.deductions);
        setCalculation(summaryRes.calculation);
        setOptimization(summaryRes.optimization);
        setHistory(calcRes.calculations);
        setReports(repRes.reports);
        setMessages(chatRes.messages);
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : 'Failed to load workspace');
      } finally {
        setLoadingData(false);
      }
    },
    [showToast]
  );

  async function handleAuthSuccess(loggedInUser: User) {
    setUser(loggedInUser);
    setAuthModalMode(null);
    setActiveTab('dashboard');
    await loadWorkspaceData();
    showToast('success', `Welcome back, ${loggedInUser.fullName}`);
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // ignore network error during logout
    }
    setAuthToken(null);
    setUser(null);
    setProfile(null);
    setCalculation(null);
    setProfileMenuOpen(false);
  }

  async function handleSaveIncome(updatedIncome: IncomeDetails) {
    if (!profile) return;
    try {
      await api.saveIncome({ ...updatedIncome, financial_year: profile.financial_year });
      await loadWorkspaceData(profile.financial_year);
      showToast('success', 'Income details saved and taxes recalculated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save income');
    }
  }

  async function handleSaveDeductions(updatedDeductions: DeductionsDetails) {
    if (!profile) return;
    try {
      await api.saveDeductions({ ...updatedDeductions, financial_year: profile.financial_year });
      await loadWorkspaceData(profile.financial_year);
      showToast('success', 'Deductions updated and regimes recalculated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save deductions');
    }
  }

  async function handleSaveSnapshot(label: string) {
    if (!profile) return;
    try {
      await api.calculateAndSaveSnapshot({
        financial_year: profile.financial_year,
        label,
        saveSnapshot: true,
      });
      const calcRes = await api.getCalculations();
      setHistory(calcRes.calculations);
      showToast('success', 'Calculation snapshot saved to history.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save snapshot');
    }
  }

  async function handleGenerateReport(title: string) {
    if (!profile) return;
    try {
      await api.createReport({ financial_year: profile.financial_year, title });
      const [repRes, calcRes] = await Promise.all([api.getReports(), api.getCalculations()]);
      setReports(repRes.reports);
      setHistory(calcRes.calculations);
      showToast('success', 'Tax report generated and saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to generate report');
    }
  }

  async function handleDeleteCalculation(id: number) {
    try {
      await api.deleteCalculation(id);
      setHistory((prev) => prev.filter((c) => c.id !== id));
      showToast('success', 'Snapshot removed.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete snapshot');
    }
  }

  async function handleSendAdvisorMessage(question: string) {
    const tempUserMsg: ChatMessage = {
      id: Date.now(),
      role: 'user',
      content: question,
      source_type: 'user',
      verified_rules: [],
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    try {
      const res = await api.askAdvisor(question);
      setMessages((prev) => [...prev, res.reply]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Advisor request failed');
    }
  }

  async function handleClearAdvisor() {
    try {
      await api.clearAdvisorHistory();
      setMessages([]);
      showToast('success', 'Conversation cleared.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to clear chat');
    }
  }

  async function handleToggleConsent(granted: boolean) {
    if (!profile) return;
    try {
      const res = await api.updateProfile({ ...profile, ai_consent_granted: granted });
      setProfile(res.profile);
      showToast(
        'success',
        granted
          ? 'AI Context Sharing enabled for personalised advice.'
          : 'AI Context Sharing disabled. Personal numbers remain strictly local.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update consent');
    }
  }

  async function handleSaveProfile(payload: Partial<UserProfile> & { fullName?: string }) {
    try {
      const res = await api.updateProfile(payload);
      setProfile(res.profile);
      await loadWorkspaceData(res.profile.financial_year);
      showToast('success', 'Profile and tax settings updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save settings');
    }
  }

  async function handleLoadSample() {
    try {
      await api.loadSampleData(profile?.financial_year);
      await loadWorkspaceData(profile?.financial_year);
      showToast('success', 'Sample Indian taxpayer profile loaded.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load sample data');
    }
  }

  // Unauthenticated Landing Page
  if (!user) {
    return (
      <>
        <LandingPage onOpenAuth={(mode) => setAuthModalMode(mode)} />
        {authModalMode && (
          <AuthModal
            initialMode={authModalMode}
            onClose={() => setAuthModalMode(null)}
            onSuccess={handleAuthSuccess}
          />
        )}
      </>
    );
  }

  const activeNavTitle = NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Dashboard';

  // Real actionable notifications derived from user tax state
  const alerts: Array<{ title: string; detail: string; target: ActiveTab }> = [];
  if (optimization && optimization.total_potential_additional_savings > 0) {
    alerts.push({
      title: `${formatINR(optimization.total_potential_additional_savings)} Additional Tax Saving Opportunity`,
      detail: `${optimization.opportunities.length} eligible deduction section(s) have unused headroom.`,
      target: 'optimization',
    });
  }
  if (calculation && calculation.estimated_savings > 0) {
    alerts.push({
      title: `${calculation.recommended_regime === 'old' ? 'Old Regime' : 'New Regime'} Recommended`,
      detail: `Saves ${formatINR(calculation.estimated_savings)} for ${calculation.fy_label}.`,
      target: 'comparison',
    });
  }
  if (profile && !profile.ai_consent_granted) {
    alerts.push({
      title: 'AI Context Sharing Is Off',
      detail: 'Enable consent in AI Tax Advisor if you want personalised Gemini analysis.',
      target: 'advisor',
    });
  }

  const SidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0B1221] via-[#17153B] to-[#261447] text-white">
      <div className="px-6 py-5 border-b border-white/10">
        <div className="font-display text-lg font-bold tracking-tight text-white">
          Tax Saving Assistant
        </div>
        <div className="text-[11px] text-cyan-300 mt-0.5">
          {calculation?.fy_label || 'FY 2025-26 (AY 2026-27)'}
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-slate-400" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] h-full z-10 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-300 hover:text-white z-20"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {activeNavTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Dark/Light Mode Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle color theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((o) => !o);
                  setProfileMenuOpen(false);
                }}
                aria-label="Tax alerts and notifications"
                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {alerts.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-4 space-y-3 z-50">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">Tax Insights & Alerts</div>
                  {alerts.length === 0 ? (
                    <p className="text-xs text-slate-500">All tax planning checks are up to date.</p>
                  ) : (
                    <div className="space-y-2">
                      {alerts.map((a) => (
                        <button
                          key={a.title}
                          type="button"
                          onClick={() => {
                            setActiveTab(a.target);
                            setNotificationsOpen(false);
                          }}
                          className="w-full text-left p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">{a.title}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{a.detail}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((o) => !o);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-600 to-purple-700 text-white text-xs font-bold flex items-center justify-center">
                  {user.fullName.charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[130px] truncate">
                  {user.fullName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50 text-xs">
                  <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">{user.fullName}</div>
                    <div className="text-slate-500 truncate">{user.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('settings');
                      setProfileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Profile & Settings
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {loadingData || !calculation || !optimization || !income || !deductions || !profile ? (
            <div className="h-80 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-600 dark:text-cyan-400" />
              <span className="text-xs font-medium">Calculating Indian Income Tax projections...</span>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  calculation={calculation}
                  optimization={optimization}
                  history={history}
                  darkMode={darkMode}
                  onNavigate={(tab) => setActiveTab(tab as ActiveTab)}
                  onLoadSample={handleLoadSample}
                />
              )}
              {activeTab === 'income' && (
                <IncomeView
                  income={income}
                  financialYear={profile.financial_year}
                  onSave={handleSaveIncome}
                />
              )}
              {activeTab === 'deductions' && (
                <DeductionsView
                  deductions={deductions}
                  calculation={calculation}
                  financialYear={profile.financial_year}
                  age={profile.age}
                  onSave={handleSaveDeductions}
                />
              )}
              {activeTab === 'calculator' && (
                <TaxCalculatorView
                  calculation={calculation}
                  onSaveSnapshot={handleSaveSnapshot}
                />
              )}
              {activeTab === 'comparison' && (
                <ComparisonView calculation={calculation} darkMode={darkMode} />
              )}
              {activeTab === 'optimization' && (
                <OptimizationView
                  optimization={optimization}
                  darkMode={darkMode}
                  onGoToDeductions={() => setActiveTab('deductions')}
                />
              )}
              {activeTab === 'advisor' && (
                <AdvisorView
                  messages={messages}
                  profile={profile}
                  onSend={handleSendAdvisorMessage}
                  onClear={handleClearAdvisor}
                  onToggleConsent={handleToggleConsent}
                />
              )}
              {activeTab === 'reports' && (
                <ReportsView
                  reports={reports}
                  calculations={history}
                  financialYear={profile.financial_year}
                  onGenerateReport={handleGenerateReport}
                  onDeleteCalculation={handleDeleteCalculation}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsView
                  user={user}
                  profile={profile}
                  onSaveProfile={handleSaveProfile}
                  onLoadSample={handleLoadSample}
                  onLogout={handleLogout}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold animate-rise ${
            toast.type === 'success'
              ? 'bg-slate-900 text-white border border-emerald-500/40'
              : 'bg-red-700 text-white'
          }`}
        >
          {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
