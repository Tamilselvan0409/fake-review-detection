import React from "react";
import { Menu, Sun, Moon, PlusCircle, CheckCircle2, AlertCircle } from "lucide-react";

const PAGE_TITLES = {
  dashboard: {
    title: "Trust Intelligence Dashboard",
    subtitle: "Monitor review authenticity metrics, flagged spam signals, and recent scans.",
  },
  analyze: {
    title: "AI Review Analyzer",
    subtitle: "Inspect any product review using NLP sentiment, lexical diversity, and ML classification.",
  },
  result: {
    title: "Verification Result",
    subtitle: "Detailed forensic breakdown of classification confidence, highlights, and AI reasoning.",
  },
  history: {
    title: "Review Audit History",
    subtitle: "Search, filter, inspect, and manage previously analyzed reviews in SQLite.",
  },
  analytics: {
    title: "Detection Analytics",
    subtitle: "Visual trends across sentiment polarity, product categories, and confidence distribution.",
  },
  about: {
    title: "About AI Detection",
    subtitle: "Model architecture, cross-validation benchmarks, and transparent system limitations.",
  },
};

export default function Header({
  activeTab,
  darkMode,
  onToggleDark,
  onOpenMobile,
  onQuickAnalyze,
  backendStatus,
}) {
  const meta = PAGE_TITLES[activeTab] || PAGE_TITLES.dashboard;

  return (
    <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
      <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-3.5 gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobile}
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {meta.title}
            </h1>
            <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* API Connection Pill */}
          <div
            className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
              backendStatus === "online"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60"
                : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60"
            }`}
          >
            {backendStatus === "online" ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
            )}
            <span>{backendStatus === "online" ? "FastAPI Connected" : "Connecting API..."}</span>
          </div>

          {activeTab !== "analyze" && (
            <button
              onClick={onQuickAnalyze}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all active:scale-[0.98]"
            >
              <PlusCircle className="h-4 w-4" />
              <span className="hidden sm:inline">New Scan</span>
            </button>
          )}

          <button
            onClick={onToggleDark}
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
