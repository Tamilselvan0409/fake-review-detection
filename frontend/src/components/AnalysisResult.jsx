import React, { useMemo } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Smile,
  Meh,
  Frown,
  AlertTriangle,
  ArrowLeft,
  Cpu,
  FileText,
  Layers,
  CheckCircle2,
  Info,
} from "lucide-react";
import { formatTimestamp } from "../utils/formatters";

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedReviewText({ text, keywords }) {
  const segments = useMemo(() => {
    if (!text || !keywords || keywords.length === 0) {
      return [{ text, match: null }];
    }

    const sortedPhrases = [...keywords]
      .filter((k) => k?.phrase && k.phrase.trim().length >= 2)
      .sort((a, b) => b.phrase.length - a.phrase.length);

    if (sortedPhrases.length === 0) {
      return [{ text, match: null }];
    }

    const pattern = new RegExp(
      `(${sortedPhrases.map((k) => escapeRegExp(k.phrase)).join("|")})`,
      "gi"
    );

    const parts = text.split(pattern);
    return parts
      .filter((p) => p !== "")
      .map((part) => {
        const lower = part.toLowerCase();
        const found = sortedPhrases.find((k) => k.phrase.toLowerCase() === lower);
        return { text: part, match: found || null };
      });
  }, [text, keywords]);

  return (
    <p className="text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
      {segments.map((seg, idx) =>
        seg.match ? (
          <mark
            key={idx}
            title={`${seg.match.category}: ${seg.match.reason}`}
            className={`inline-block rounded-md px-1.5 py-0.5 mx-0.5 font-medium cursor-help transition-colors ${
              seg.match.severity === "high"
                ? "bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 ring-1 ring-rose-300 dark:ring-rose-700/70"
                : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 ring-1 ring-amber-300 dark:ring-amber-700/60"
            }`}
          >
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={idx}>{seg.text}</React.Fragment>
        )
      )}
    </p>
  );
}

function ConfidenceRing({ value, isSuspicious }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center w-28 h-28 shrink-0">
      <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="8"
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={`transition-all duration-700 ease-out ${
            isSuspicious ? "stroke-rose-500" : "stroke-emerald-500"
          }`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {clamped.toFixed(0)}%
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Confidence
        </span>
      </div>
    </div>
  );
}

export default function AnalysisResult({ result, onAnalyzeAnother, onGoHistory }) {
  if (!result) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
        <p className="text-slate-500 dark:text-slate-400">No review analysis selected yet.</p>
      </div>
    );
  }

  const isSuspicious = result.classification === "Suspicious";
  const sentiment = result.sentiment || { label: "Neutral", score: 0, polarity_percent: 50 };
  const structure = result.structure || {};
  const keywords = result.suspicious_keywords || [];
  const indicators = result.indicators || [];
  const mlSignals = result.top_ml_signals || [];

  const SentimentIcon =
    sentiment.label === "Positive"
      ? Smile
      : sentiment.label === "Negative"
      ? Frown
      : Meh;

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onAnalyzeAnother}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Analyze Another Review
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-300">
            {result.product_category || "General"}
          </span>
          {result.created_at && <span>{formatTimestamp(result.created_at)}</span>}
          {onGoHistory && (
            <button
              onClick={onGoHistory}
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium ml-1"
            >
              View History
            </button>
          )}
        </div>
      </div>

      {/* Verdict Banner */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-6 shadow-sm ${
          isSuspicious
            ? "bg-gradient-to-br from-rose-50 via-white to-amber-50/60 dark:from-rose-950/35 dark:via-slate-900 dark:to-slate-900 border-rose-200 dark:border-rose-900/60"
            : "bg-gradient-to-br from-emerald-50 via-white to-blue-50/60 dark:from-emerald-950/35 dark:via-slate-900 dark:to-slate-900 border-emerald-200 dark:border-emerald-900/60"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-md ${
                isSuspicious
                  ? "bg-rose-500 text-white shadow-rose-500/25"
                  : "bg-emerald-500 text-white shadow-emerald-500/25"
              }`}
            >
              {isSuspicious ? (
                <ShieldAlert className="h-7 w-7" />
              ) : (
                <ShieldCheck className="h-7 w-7" />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wider ${
                    isSuspicious
                      ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {result.classification}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {result.model_mode || "TF-IDF + Logistic Regression"}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {isSuspicious
                  ? "Deceptive or Promotional Patterns Detected"
                  : "Consistent with Authentic Customer Feedback"}
              </h2>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                {result.explanation}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5 self-start md:self-center">
            <ConfidenceRing value={result.confidence_score} isSuspicious={isSuspicious} />
          </div>
        </div>

        {/* Probability Split Bar */}
        <div className="mt-6 pt-4 border-t border-slate-200/70 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-emerald-600 dark:text-emerald-400">
              Genuine Likelihood: {Number(result.genuine_probability ?? 100 - result.suspicious_probability).toFixed(1)}%
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              Suspicious Risk: {Number(result.suspicious_probability).toFixed(1)}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-700"
              style={{ width: `${result.genuine_probability ?? 100 - result.suspicious_probability}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-700"
              style={{ width: `${result.suspicious_probability}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Highlighted Review + Suspicious Keywords */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Highlighted Review Inspection
                </h3>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {keywords.length} flagged token{keywords.length === 1 ? "" : "s"} highlighted
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5">
              <HighlightedReviewText text={result.review_text} keywords={keywords} />
            </div>

            {/* Suspicious Keywords Breakdown */}
            <div className="mt-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Detected Suspicious Indicators &amp; Keywords
              </h4>
              {keywords.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {keywords.map((kw, index) => (
                    <div
                      key={`${kw.phrase}-${index}`}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 ${
                        kw.severity === "high"
                          ? "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200/80 dark:border-rose-900/50"
                          : "bg-amber-50/70 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-900/50"
                      }`}
                    >
                      <AlertTriangle
                        className={`h-4 w-4 mt-0.5 shrink-0 ${
                          kw.severity === "high" ? "text-rose-500" : "text-amber-500"
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                            "{kw.phrase}"
                          </span>
                          <span className="rounded-md bg-white/80 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            {kw.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          {kw.reason}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 text-sm text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>No promotional spam phrases, affiliate links, or abnormal repetition triggers detected.</span>
                </div>
              )}
            </div>
          </div>

          {/* 6-Dimension Indicator Breakdown */}
          {indicators.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Layers className="h-4 w-4 text-emerald-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Multi-Signal Risk Breakdown
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {indicators.map((ind, idx) => {
                  const barColor =
                    ind.status === "warning"
                      ? "from-rose-500 to-orange-500"
                      : ind.status === "caution"
                      ? "from-amber-500 to-yellow-500"
                      : "from-emerald-500 to-teal-500";
                  const badgeColor =
                    ind.status === "warning"
                      ? "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50"
                      : ind.status === "caution"
                      ? "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50"
                      : "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50";

                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200/70 dark:border-slate-800 p-3.5 bg-slate-50/50 dark:bg-slate-950/40"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {ind.name}
                        </span>
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${badgeColor}`}>
                          {ind.score.toFixed(0)}/100
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mb-2">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-700`}
                          style={{ width: `${Math.max(4, Math.min(100, ind.score))}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        {ind.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Sentiment, ML Features, Structural Stats */}
        <div className="space-y-6">
          {/* Sentiment Card */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Sentiment Analysis
                </h3>
              </div>
              <SentimentIcon
                className={`h-5 w-5 ${
                  sentiment.label === "Positive"
                    ? "text-emerald-500"
                    : sentiment.label === "Negative"
                    ? "text-rose-500"
                    : "text-blue-500"
                }`}
              />
            </div>

            <div className="flex items-baseline justify-between mb-2">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {sentiment.label}
              </span>
              <span className="font-mono text-sm font-semibold text-slate-600 dark:text-slate-300">
                Score: {Number(sentiment.score) >= 0 ? "+" : ""}
                {Number(sentiment.score).toFixed(2)}
              </span>
            </div>

            {/* Polarity Meter (-1 to +1) */}
            <div className="mt-3">
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Negative (-1.0)</span>
                <span>Neutral</span>
                <span>Positive (+1.0)</span>
              </div>
              <div className="relative h-2.5 w-full rounded-full bg-gradient-to-r from-rose-500 via-slate-300 dark:via-slate-700 to-emerald-500">
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-white shadow"
                  style={{ left: `${Math.max(4, Math.min(96, sentiment.polarity_percent ?? 50))}%` }}
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Sentiment Extremity</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {Math.round((sentiment.extremity ?? Math.abs(sentiment.score)) * 100)}%
              </span>
            </div>
          </div>

          {/* Review Structure Card */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Info className="h-4 w-4 text-teal-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Structural Telemetry
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Word Count", value: structure.word_count ?? 0 },
                { label: "Characters", value: structure.char_count ?? 0 },
                { label: "Sentences", value: structure.sentence_count ?? 1 },
                { label: "Exclamations", value: structure.exclamation_count ?? 0 },
                {
                  label: "Lexical Diversity",
                  value: structure.lexical_diversity ? `${Math.round(structure.lexical_diversity * 100)}%` : "N/A",
                },
                {
                  label: "Specificity",
                  value: structure.specificity_score !== undefined ? `${Math.round(structure.specificity_score * 100)}%` : "N/A",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800 p-3"
                >
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{stat.label}</p>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5 font-mono">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Top ML TF-IDF Signals */}
          {mlSignals.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Cpu className="h-4 w-4 text-blue-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Top ML N-Gram Weights
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                Highest-impact tokens weighted by the trained Logistic Regression classifier:
              </p>
              <div className="space-y-2">
                {mlSignals.map((sig, i) => {
                  const isSuspCue = sig.includes("suspicious cue");
                  return (
                    <div
                      key={i}
                      className={`rounded-lg px-3 py-2 text-xs font-mono border ${
                        isSuspCue
                          ? "bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300"
                          : "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {sig}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
