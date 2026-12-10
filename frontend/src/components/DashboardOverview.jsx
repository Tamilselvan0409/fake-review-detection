import React from "react";
import {
  FileCheck2,
  ShieldCheck,
  ShieldAlert,
  Gauge,
  ArrowUpRight,
  Clock,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import ReviewAnalyzer from "./ReviewAnalyzer";
import { formatShortDate, formatTimestamp, normalizeHistoryToAnalysis } from "../utils/formatters";

export default function DashboardOverview({
  stats,
  recentReviews,
  onAnalyzeComplete,
  onInspectResult,
  onNavigate,
}) {
  const kpis = [
    {
      label: "Total Analysed Reviews",
      value: stats?.total_analyzed ?? 0,
      subtext: "Stored in SQLite ledger",
      icon: FileCheck2,
      accent: "from-blue-500 to-indigo-600",
      badgeClass: "bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400",
    },
    {
      label: "Likely Genuine",
      value: stats?.genuine_count ?? 0,
      subtext: `${stats?.genuine_percentage ?? 0}% of total scans`,
      icon: ShieldCheck,
      accent: "from-emerald-500 to-teal-600",
      badgeClass: "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Suspicious Flagged",
      value: stats?.suspicious_count ?? 0,
      subtext: `${stats?.suspicious_percentage ?? 0}% risk detection rate`,
      icon: ShieldAlert,
      accent: "from-rose-500 to-amber-500",
      badgeClass: "bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400",
    },
    {
      label: "Avg Model Confidence",
      value: `${stats?.avg_confidence ?? 0}%`,
      subtext: "Hybrid NLP certainty",
      icon: Gauge,
      accent: "from-teal-500 to-blue-600",
      badgeClass: "bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400",
    },
  ];

  const trendData = (stats?.daily_trend || []).map((item) => ({
    ...item,
    label: formatShortDate(item.date),
  }));

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${kpi.accent}`} />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {kpi.label}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {kpi.subtext}
                  </p>
                </div>
                <div className={`rounded-xl p-2.5 ${kpi.badgeClass}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Quick Analyzer + Trend Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-3">
          <ReviewAnalyzer compact onAnalysisComplete={onAnalyzeComplete} />
        </div>

        <div className="xl:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Detection Velocity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Genuine vs. Suspicious scans over time
              </p>
            </div>
            <button
              onClick={() => onNavigate("analytics")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Full Analytics
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 min-h-[240px]">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashGenuine" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="dashSusp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.18} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid rgba(148,163,184,0.25)",
                      backgroundColor: "rgba(15, 23, 42, 0.92)",
                      color: "#f8fafc",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="genuine"
                    name="Genuine"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#dashGenuine)"
                  />
                  <Area
                    type="monotone"
                    dataKey="suspicious"
                    name="Suspicious"
                    stroke="#f43f5e"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#dashSusp)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Analyze reviews to populate trend telemetry.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Verification Feed */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Verification Feed
            </h3>
          </div>
          <button
            onClick={() => onNavigate("history")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            Manage All History
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentReviews && recentReviews.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentReviews.slice(0, 5).map((item) => {
              const isSusp = item.classification === "Suspicious";
              return (
                <div
                  key={item.id}
                  onClick={() => onInspectResult(normalizeHistoryToAnalysis(item))}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40 -mx-3 px-3 rounded-xl transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isSusp
                            ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                            : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {item.classification}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {item.product_category}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatTimestamp(item.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-200 line-clamp-1">
                      {item.review_text}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                        {item.confidence_score}%
                      </p>
                      <p className="text-[10px] text-slate-400">Confidence</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            No analyzed reviews yet. Submit one above to get started.
          </p>
        )}
      </div>
    </div>
  );
}
