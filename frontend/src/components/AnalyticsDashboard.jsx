import React from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from "recharts";
import { BarChart3, PieChart as PieIcon, TrendingUp, AlertOctagon } from "lucide-react";
import { formatShortDate } from "../utils/formatters";

const TOOLTIP_STYLE = {
  borderRadius: "12px",
  border: "1px solid rgba(148,163,184,0.25)",
  backgroundColor: "rgba(15, 23, 42, 0.94)",
  color: "#f8fafc",
  fontSize: "12px",
};

export default function AnalyticsDashboard({ stats }) {
  const verdictPieData = [
    { name: "Likely Genuine", value: stats?.genuine_count || 0, color: "#10b981" },
    { name: "Suspicious", value: stats?.suspicious_count || 0, color: "#f43f5e" },
  ].filter((d) => d.value > 0);

  const sentimentData = Object.entries(stats?.sentiment_distribution || {}).map(
    ([name, count]) => ({
      name,
      count,
    })
  );

  const trendData = (stats?.daily_trend || []).map((t) => ({
    ...t,
    label: formatShortDate(t.date),
  }));

  const categoryData = stats?.category_breakdown || [];
  const confidenceData = stats?.confidence_distribution || [];
  const topTriggers = stats?.top_triggers || [];

  const isEmpty = !stats || stats.total_analyzed === 0;

  if (isEmpty) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center animate-fade-slide-up">
        <BarChart3 className="h-10 w-10 mx-auto text-slate-400 mb-3" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
          No Analytics Data Yet
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Analyze a few product reviews to generate classification charts and telemetry.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Row 1: Trend + Verdict Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-blue-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Daily Detection Volume
            </h3>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="anGen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="anSusp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="genuine"
                  name="Likely Genuine"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#anGen)"
                />
                <Area
                  type="monotone"
                  dataKey="suspicious"
                  name="Suspicious"
                  stroke="#f43f5e"
                  strokeWidth={2.5}
                  fill="url(#anSusp)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <PieIcon className="h-4 w-4 text-emerald-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Authenticity Ratio
            </h3>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={verdictPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {verdictPieData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-center text-xs">
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-2.5">
              <p className="text-slate-500 dark:text-slate-400">Genuine</p>
              <p className="font-bold text-emerald-600 dark:text-emerald-400 text-base">
                {stats.genuine_percentage}%
              </p>
            </div>
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 p-2.5">
              <p className="text-slate-500 dark:text-slate-400">Suspicious</p>
              <p className="font-bold text-rose-600 dark:text-rose-400 text-base">
                {stats.suspicious_percentage}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Category Breakdown + Sentiment Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Risk by Product Category
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Comparison of genuine vs. flagged reviews per category
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="genuine" name="Genuine" stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                <Bar dataKey="suspicious" name="Suspicious" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Sentiment Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Polarity distribution across all inspected reviews
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sentimentData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Reviews" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Confidence Distribution + Top Flagged Trigger Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Confidence Score Distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            How decisively the classifier separates genuine and suspicious reviews
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={confidenceData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="range" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="genuine" name="Likely Genuine" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="suspicious" name="Suspicious" fill="#fb7185" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <AlertOctagon className="h-4 w-4 text-rose-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Most Frequent Suspicious Signals
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Top linguistic anomaly categories flagged across scanned reviews
          </p>

          {topTriggers.length > 0 ? (
            <div className="space-y-3.5">
              {topTriggers.map((trig) => {
                const maxVal = topTriggers[0]?.count || 1;
                const pct = Math.round((trig.count / maxVal) * 100);
                return (
                  <div key={trig.name}>
                    <div className="flex items-center justify-between text-xs font-medium mb-1">
                      <span className="text-slate-700 dark:text-slate-200">{trig.name}</span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                        {trig.count} hit{trig.count === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">
              No suspicious triggers recorded yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
