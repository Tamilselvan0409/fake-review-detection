import React, { useState } from "react";
import {
  ScanSearch,
  Sparkles,
  Loader2,
  AlertCircle,
  Wand2,
  Trash2,
  BookmarkCheck,
} from "lucide-react";
import { PRODUCT_CATEGORIES, SAMPLE_REVIEWS } from "../utils/formatters";

export default function ReviewAnalyzer({ onAnalysisComplete, compact = false }) {
  const [reviewText, setReviewText] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [saveToHistory, setSaveToHistory] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const charCount = reviewText.length;
  const wordCount = reviewText.trim() ? reviewText.trim().split(/\s+/).length : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmed = reviewText.trim();
    if (!trimmed) {
      setError("Please enter a product review before running AI analysis.");
      return;
    }
    if (trimmed.length < 10) {
      setError("Please enter at least 10 characters so the NLP model has enough context.");
      return;
    }

    setLoading(true);
    try {
      await onAnalysisComplete({
        reviewText: trimmed,
        productCategory: category,
        saveToHistory,
      });
    } catch (err) {
      setError(err.message || "Failed to analyze review. Make sure the FastAPI server is running.");
    } finally {
      setLoading(false);
    }
  };

  const applySample = (sample) => {
    setReviewText(sample.text);
    setCategory(sample.category);
    setError("");
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-blue-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <ScanSearch className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {compact ? "Quick Review Scanner" : "Analyze Product Review"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste customer feedback to evaluate authenticity, sentiment, and deceptive cues.
            </p>
          </div>
        </div>

        {/* Category Selector */}
        <div className="flex items-center gap-2">
          <label
            htmlFor="category-select"
            className="text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Category:
          </label>
          <select
            id="category-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sample Presets */}
      <div className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Wand2 className="h-3 w-3" />
            Try Sample:
          </span>
          {SAMPLE_REVIEWS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => applySample(sample)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-emerald-50 dark:bg-slate-800/80 dark:hover:bg-emerald-950/40 hover:border-emerald-300 dark:hover:border-emerald-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <textarea
            value={reviewText}
            onChange={(e) => {
              setReviewText(e.target.value);
              if (error) setError("");
            }}
            rows={compact ? 5 : 7}
            maxLength={10000}
            placeholder="Paste an e-commerce product review here (e.g., 'I bought this coffee maker three weeks ago...')"
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/70 p-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all resize-y"
          />

          {/* Shimmer overlay during analysis */}
          {loading && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl border-2 border-emerald-500/50 bg-emerald-500/5">
              <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent animate-shimmer" />
            </div>
          )}
        </div>

        {/* Character & Word Count Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3 font-mono">
            <span>{charCount} / 10,000 chars</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span>{wordCount} words</span>
          </div>

          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={saveToHistory}
                onChange={(e) => setSaveToHistory(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <BookmarkCheck className="h-3.5 w-3.5 text-emerald-500" />
                Save to SQLite History
              </span>
            </label>

            {reviewText && (
              <button
                type="button"
                onClick={() => {
                  setReviewText("");
                  setError("");
                }}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-500 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex items-center justify-end pt-1">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-500 hover:via-teal-500 hover:to-blue-500 disabled:opacity-60 disabled:cursor-not-allowed px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition-all active:scale-[0.98]"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running NLP &amp; ML Scan...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analyse Review
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
