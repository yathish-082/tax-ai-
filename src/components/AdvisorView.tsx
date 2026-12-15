import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, ShieldCheck, Trash2, Loader2, BookOpen, Lock } from 'lucide-react';
import type { ChatMessage, UserProfile } from '../types/tax';

interface AdvisorViewProps {
  messages: ChatMessage[];
  profile: UserProfile;
  onSend: (question: string) => Promise<void>;
  onClear: () => Promise<void>;
  onToggleConsent: (granted: boolean) => Promise<void>;
}

const SUGGESTED_PROMPTS = [
  'How can I save income tax?',
  'Which tax regime is better?',
  'Which deductions am I eligible for?',
  'How can I optimise my tax?',
  'Explain Section 80C',
  'How much tax should I pay?',
];

export function AdvisorView({
  messages,
  profile,
  onSend,
  onClear,
  onToggleConsent,
}: AdvisorViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setInput('');
    setSending(true);
    try {
      await onSend(trimmed);
    } finally {
      setSending(false);
    }
  }

  const consentGranted = Boolean(profile.ai_consent_granted);

  return (
    <div className="space-y-5 animate-rise">
      {/* Privacy & Provider Banner */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-cyan-400">
            <Bot className="w-4 h-4" />
            <span>AI Tax Advisor · Provider: {profile.ai_provider === 'rule-based' ? 'Local Rule-Based Engine' : 'Gemini + Rule-Based Fallback'}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            Every response separates verified Indian Income Tax rules from AI-generated explanations.
            {consentGranted
              ? ' Context sharing is ON: your anonymised tax summary is included for tailored guidance.'
              : ' Context sharing is OFF: no personal financial figures leave this server.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onToggleConsent(!consentGranted)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              consentGranted
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {consentGranted ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span>{consentGranted ? 'AI Context Sharing: Enabled' : 'Enable AI Context Sharing'}</span>
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear chat history"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:border-red-300 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Chat Container */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[560px]">
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-4">
              <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-400">
                <Bot className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Ask Anything About FY 2025-26 Indian Income Tax
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Select a suggested question below or type your own scenario.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {SUGGESTED_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => submitQuestion(q)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-3xl rounded-2xl px-5 py-4 space-y-3 ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-indigo-700 to-purple-700 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="flex items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="font-semibold text-indigo-700 dark:text-cyan-400">
                        {msg.source_type === 'rule_based'
                          ? 'Rule-Based Tax Engine'
                          : msg.source_type === 'gemini_contextual'
                          ? 'Gemini AI (Personalised Context)'
                          : 'Gemini AI (General Statutory Rules)'}
                      </span>
                      <span>Verified Rules + Explanation</span>
                    </div>
                  )}

                  <div className="text-sm leading-relaxed whitespace-pre-line">{msg.content}</div>

                  {msg.role === 'assistant' && msg.verified_rules && msg.verified_rules.length > 0 && (
                    <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        <span>Verified Statutory Tax Rules Cited</span>
                      </div>
                      <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                        {msg.verified_rules.map((rule) => (
                          <li key={rule}>• {rule}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-cyan-400" />
                <span>Evaluating statutory rules and preparing response...</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Suggested Quick Prompts Strip when chat active */}
        {messages.length > 0 && (
          <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto bg-slate-50/70 dark:bg-slate-950/60">
            {SUGGESTED_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submitQuestion(q)}
                disabled={sending}
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(input);
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about Section 80C, HRA, regime choice, or how to optimise tax..."
            className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-700 to-purple-700 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
