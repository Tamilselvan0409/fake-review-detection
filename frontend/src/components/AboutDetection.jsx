import React from "react";
import {
  BrainCircuit,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Database,
  Layers,
  Shield,
} from "lucide-react";

export default function AboutDetection({ modelInfo }) {
  const cv = modelInfo?.cv_metrics || {};

  const metrics = [
    { label: "5-Fold CV Accuracy", value: cv.accuracy ? `${cv.accuracy}%` : "N/A" },
    { label: "Precision", value: cv.precision ? `${cv.precision}%` : "N/A" },
    { label: "Recall", value: cv.recall ? `${cv.recall}%` : "N/A" },
    { label: "F1 Score", value: cv.f1_score ? `${cv.f1_score}%` : "N/A" },
    { label: "ROC-AUC", value: cv.roc_auc ? `${cv.roc_auc}%` : "N/A" },
    { label: "Training Corpus", value: modelInfo?.training_samples ? `${modelInfo.training_samples} reviews` : "N/A" },
  ];

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Hero Banner */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300 mb-3">
              <BrainCircuit className="h-3.5 w-3.5" />
              {modelInfo?.model_name || "ReviewShield Hybrid NLP Classifier"}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              How ReviewShield AI Evaluates Authenticity
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              ReviewShield combines Scikit-learn statistical text modeling (word &amp; character TF-IDF n-grams with Logistic Regression) and custom linguistic telemetry—analyzing sentiment extremity, lexical diversity, repetition anomalies, promotional CTAs, and concrete product specificity.
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/10 p-4 shrink-0 min-w-[240px]">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Pipeline Architecture
            </p>
            <p className="text-xs font-mono text-emerald-300 leading-relaxed">
              {modelInfo?.algorithm || "TF-IDF + Linguistic Features + Logistic Regression"}
            </p>
            <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
              <span>Sentiment Engine</span>
              <span className="font-semibold text-blue-300">
                {modelInfo?.nltk_available ? "NLTK VADER" : "Built-in Lexicon"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Evaluated Cross-Validation Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm"
          >
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{m.label}</p>
            <p className="mt-1.5 text-xl font-extrabold font-mono text-slate-900 dark:text-white">
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Pipeline Details & Transparent Limitations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="h-4 w-4 text-emerald-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Extracted NLP &amp; ML Features
            </h3>
          </div>
          <ul className="space-y-3">
            {(modelInfo?.feature_engineering || []).map((feat, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3.5 border border-slate-200/60 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                <Cpu className="h-3.5 w-3.5 text-blue-500" />
                No Hardcoded-Only Rules
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Genuine critical/negative reviews are explicitly represented in training so complaints aren't misclassified as spam.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3.5 border border-slate-200/60 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                <Database className="h-3.5 w-3.5 text-teal-500" />
                SQLite Audit Trail
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Every verification stores classification, confidence, sentiment, and JSON trigger breakdowns locally.
              </p>
            </div>
          </div>
        </div>

        {/* Baseline Model Limitations */}
        <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/15 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Baseline Model Scope &amp; Limitations
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
            In line with responsible AI transparency, this baseline classifier evaluates text-only signals from a curated benchmark corpus. Production marketplace moderation typically pairs NLP with behavioral signals:
          </p>
          <ul className="space-y-3">
            {(modelInfo?.limitations || []).map((lim, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-amber-200/60 dark:border-amber-900/40 p-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
              >
                <Shield className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                <span>{lim}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
