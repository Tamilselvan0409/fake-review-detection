import React, { useState } from "react";
import {
  Search,
  Trash2,
  Eye,
  Filter,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Inbox,
  RefreshCw,
} from "lucide-react";
import {
  PRODUCT_CATEGORIES,
  formatTimestamp,
  normalizeHistoryToAnalysis,
} from "../utils/formatters";

export default function ReviewHistory({
  items,
  totalCount,
  loading,
  filters,
  onFilterChange,
  onDeleteItem,
  onClearAll,
  onInspectResult,
  onRefresh,
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    setDeletingId(id);
    try {
      await onDeleteItem(id);
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearConfirm = async () => {
    await onClearAll();
    setConfirmClear(false);
  };

  return (
    <div className="space-y-5 animate-fade-slide-up">
      {/* Filter & Search Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
              placeholder="Search review text, category, or AI explanation..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Filter className="h-3.5 w-3.5" />
              Filters:
            </div>

            <select
              value={filters.classification}
              onChange={(e) => onFilterChange({ ...filters, classification: e.target.value })}
              aria-label="Filter by classification"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="All">All Verdicts</option>
              <option value="Likely Genuine">Likely Genuine</option>
              <option value="Suspicious">Suspicious</option>
            </select>

            <select
              value={filters.sentiment}
              onChange={(e) => onFilterChange({ ...filters, sentiment: e.target.value })}
              aria-label="Filter by sentiment"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="All">All Sentiments</option>
              <option value="Positive">Positive</option>
              <option value="Neutral">Neutral</option>
              <option value="Mixed">Mixed</option>
              <option value="Negative">Negative</option>
            </select>

            <select
              value={filters.category}
              onChange={(e) => onFilterChange({ ...filters, category: e.target.value })}
              aria-label="Filter by category"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="All">All Categories</option>
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              onClick={onRefresh}
              className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              title="Refresh history"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Summary & Clear History Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing <span className="font-semibold text-slate-800 dark:text-slate-200">{items.length}</span> of{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{totalCount}</span> stored reviews
          </p>

          {totalCount > 0 && (
            <div>
              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Delete all {totalCount} records?
                  </span>
                  <button
                    onClick={handleClearConfirm}
                    className="rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Confirm Clear
                  </button>
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear History
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* History List */}
      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item) => {
            const isSusp = item.classification === "Suspicious";
            return (
              <div
                key={item.id}
                onClick={() => onInspectResult(normalizeHistoryToAnalysis(item))}
                className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm hover:shadow-md hover:border-emerald-400/50 dark:hover:border-emerald-600/50 transition-all cursor-pointer"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          isSusp
                            ? "bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300"
                            : "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {isSusp ? (
                          <ShieldAlert className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                        {item.classification}
                      </span>

                      <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                        {item.product_category}
                      </span>

                      <span className="rounded-lg bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">
                        Sentiment: {item.sentiment_label}
                      </span>

                      <span className="text-xs text-slate-400">
                        {formatTimestamp(item.created_at)}
                      </span>
                    </div>

                    <p className="text-sm text-slate-800 dark:text-slate-200 line-clamp-2 leading-relaxed">
                      {item.review_text}
                    </p>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {item.explanation}
                    </p>
                  </div>

                  <div className="flex md:flex-col items-center md:items-end justify-between gap-3 shrink-0">
                    <div className="text-left md:text-right">
                      <span className="text-lg font-extrabold font-mono text-slate-900 dark:text-white">
                        {item.confidence_score}%
                      </span>
                      <p className="text-[11px] text-slate-400">Confidence</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectResult(normalizeHistoryToAnalysis(item));
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5 text-blue-500" />
                        Inspect
                      </button>

                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={(e) => handleDelete(e, item.id)}
                        className="inline-flex items-center justify-center h-8 w-8 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        title="Delete review record"
                        aria-label="Delete review record"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <Inbox className="h-10 w-10 mx-auto text-slate-400 mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No matching reviews found
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {totalCount === 0
              ? "Your SQLite review history is empty. Analyze a review to record it here."
              : "Try clearing or adjusting your search query and filter dropdowns."}
          </p>
        </div>
      )}
    </div>
  );
}
