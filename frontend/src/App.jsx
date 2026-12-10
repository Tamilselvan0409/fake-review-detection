import React, { useCallback, useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import DashboardOverview from "./components/DashboardOverview";
import ReviewAnalyzer from "./components/ReviewAnalyzer";
import AnalysisResult from "./components/AnalysisResult";
import ReviewHistory from "./components/ReviewHistory";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import AboutDetection from "./components/AboutDetection";
import { api } from "./api/client";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("reviewshield-theme");
    if (saved) return saved === "dark";
    return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false;
  });

  const [backendStatus, setBackendStatus] = useState("connecting");
  const [stats, setStats] = useState(null);
  const [historyData, setHistoryData] = useState({ items: [], total: 0, filtered_total: 0 });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [filters, setFilters] = useState({
    search: "",
    classification: "All",
    sentiment: "All",
    category: "All",
  });
  const [selectedResult, setSelectedResult] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [globalError, setGlobalError] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("reviewshield-theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("reviewshield-theme", "light");
    }
  }, [darkMode]);

  const fetchStatsAndModel = useCallback(async () => {
    try {
      await api.health();
      setBackendStatus("online");
      const [statsRes, infoRes] = await Promise.all([api.getStats(), api.getModelInfo()]);
      setStats(statsRes);
      setModelInfo(infoRes);
      setGlobalError("");
    } catch (err) {
      setBackendStatus("offline");
      setGlobalError("Cannot reach FastAPI backend on port 8000. Start the backend server and refresh.");
    }
  }, []);

  const fetchHistory = useCallback(async (activeFilters = filters) => {
    setHistoryLoading(true);
    try {
      const res = await api.getHistory(activeFilters);
      setHistoryData(res);
    } catch {
      // handled by global status
    } finally {
      setHistoryLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchStatsAndModel();
  }, [fetchStatsAndModel]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory(filters);
    }, 180);
    return () => clearTimeout(timer);
  }, [filters, fetchHistory]);

  const handleAnalyzeComplete = async (payload) => {
    const result = await api.analyzeReview(payload);
    setSelectedResult(result);
    setActiveTab("result");
    await Promise.all([fetchStatsAndModel(), fetchHistory(filters)]);
  };

  const handleDeleteHistoryItem = async (id) => {
    await api.deleteHistoryItem(id);
    if (selectedResult?.id === id) {
      setSelectedResult(null);
    }
    await Promise.all([fetchStatsAndModel(), fetchHistory(filters)]);
  };

  const handleClearHistory = async () => {
    await api.clearHistory();
    setSelectedResult(null);
    await Promise.all([fetchStatsAndModel(), fetchHistory(filters)]);
  };

  const handleInspectResult = (resultObj) => {
    setSelectedResult(resultObj);
    setActiveTab("result");
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        totalCount={stats?.total_analyzed ?? historyData.total ?? 0}
        suspiciousCount={stats?.suspicious_count ?? 0}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeTab={activeTab}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((prev) => !prev)}
          onOpenMobile={() => setMobileOpen(true)}
          onQuickAnalyze={() => setActiveTab("analyze")}
          backendStatus={backendStatus}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {globalError && (
            <div className="mb-5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
              <span>{globalError}</span>
              <button
                onClick={fetchStatsAndModel}
                className="rounded-lg bg-amber-600 text-white px-3 py-1 text-xs font-semibold hover:bg-amber-500 shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {activeTab === "dashboard" && (
            <DashboardOverview
              stats={stats}
              recentReviews={historyData.items}
              onAnalyzeComplete={handleAnalyzeComplete}
              onInspectResult={handleInspectResult}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === "analyze" && (
            <div className="max-w-4xl mx-auto space-y-6 animate-fade-slide-up">
              <ReviewAnalyzer onAnalysisComplete={handleAnalyzeComplete} />
            </div>
          )}

          {activeTab === "result" && (
            <AnalysisResult
              result={selectedResult}
              onAnalyzeAnother={() => setActiveTab("analyze")}
              onGoHistory={() => setActiveTab("history")}
            />
          )}

          {activeTab === "history" && (
            <ReviewHistory
              items={historyData.items}
              totalCount={historyData.total}
              loading={historyLoading}
              filters={filters}
              onFilterChange={setFilters}
              onDeleteItem={handleDeleteHistoryItem}
              onClearAll={handleClearHistory}
              onInspectResult={handleInspectResult}
              onRefresh={() => fetchHistory(filters)}
            />
          )}

          {activeTab === "analytics" && <AnalyticsDashboard stats={stats} />}

          {activeTab === "about" && <AboutDetection modelInfo={modelInfo} />}
        </main>
      </div>
    </div>
  );
}
