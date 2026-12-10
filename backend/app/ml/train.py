"""Pure-Python NLP training pipeline (Word/Char TF-IDF + Linguistic Features + Logistic Regression)."""

import json
import math
import random
import re
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Tuple

from app.ml.dataset import TRAINING_SAMPLES
from app.ml.features import NLTK_AVAILABLE, extract_review_signals

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
MODEL_PATH = DATA_DIR / "model.json"
METADATA_PATH = DATA_DIR / "model_metadata.json"

WORD_WEIGHT = 1.0
CHAR_WEIGHT = 0.65
LING_WEIGHT = 0.90


def _tokenize_for_tfidf(text: str) -> List[str]:
    return re.findall(r"[a-z0-9']{2,}", text.lower())


def _extract_word_ngrams(text: str) -> Counter:
    tokens = _tokenize_for_tfidf(text)
    counts: Counter = Counter(tokens)
    for i in range(len(tokens) - 1):
        counts[f"{tokens[i]} {tokens[i + 1]}"] += 1
    return counts


def _extract_char_ngrams(text: str) -> Counter:
    counts: Counter = Counter()
    for raw_word in re.findall(r"\S+", text.lower()):
        padded = f" {raw_word} "
        length = len(padded)
        for n in (3, 4, 5):
            if length >= n:
                for i in range(length - n + 1):
                    counts[padded[i : i + n]] += 1
    return counts


def _l2_normalize_sparse(vec: Dict[str, float]) -> Dict[str, float]:
    norm = math.sqrt(sum(v * v for v in vec.values()))
    if norm <= 1e-12:
        return vec
    return {k: v / norm for k, v in vec.items()}


def _sigmoid(z: float) -> float:
    if z >= 0:
        ez = math.exp(-min(z, 35.0))
        return 1.0 / (1.0 + ez)
    ez = math.exp(max(z, -35.0))
    return ez / (1.0 + ez)


class PurePythonFakeReviewModel:
    """Zero-SciPy TF-IDF + Linguistic Signal + L2 Logistic Regression classifier."""

    def __init__(
        self,
        word_idf: Dict[str, float],
        char_idf: Dict[str, float],
        ling_mean: List[float],
        ling_std: List[float],
        weights: Dict[str, float],
        bias: float,
    ):
        self.word_idf = word_idf
        self.char_idf = char_idf
        self.ling_mean = ling_mean
        self.ling_std = ling_std
        self.weights = weights
        self.bias = bias

    @classmethod
    def fit(cls, texts: List[str], labels: List[int]) -> "PurePythonFakeReviewModel":
        n_docs = len(texts)
        word_dfs: Counter = Counter()
        char_dfs: Counter = Counter()
        doc_word_counts: List[Counter] = []
        doc_char_counts: List[Counter] = []
        doc_ling_vecs: List[List[float]] = []

        for text in texts:
            wc = _extract_word_ngrams(text)
            cc = _extract_char_ngrams(text)
            doc_word_counts.append(wc)
            doc_char_counts.append(cc)
            for k in wc:
                word_dfs[k] += 1
            for k in cc:
                char_dfs[k] += 1
            doc_ling_vecs.append(extract_review_signals(text)["feature_vector"])

        # Keep top features by document frequency (bounded like max_features)
        top_words = [k for k, _ in word_dfs.most_common(3500)]
        top_chars = [k for k, _ in char_dfs.most_common(2500)]

        word_idf = {
            k: math.log((1.0 + n_docs) / (1.0 + word_dfs[k])) + 1.0 for k in top_words
        }
        char_idf = {
            k: math.log((1.0 + n_docs) / (1.0 + char_dfs[k])) + 1.0 for k in top_chars
        }

        n_ling = len(doc_ling_vecs[0]) if doc_ling_vecs else 14
        ling_mean = [
            sum(row[j] for row in doc_ling_vecs) / max(n_docs, 1) for j in range(n_ling)
        ]
        ling_std = []
        for j in range(n_ling):
            var = sum((row[j] - ling_mean[j]) ** 2 for row in doc_ling_vecs) / max(n_docs, 1)
            std = math.sqrt(var)
            ling_std.append(std if std > 1e-8 else 1.0)

        # Build sparse feature dicts per training sample
        feature_rows: List[Dict[str, float]] = []
        for wc, cc, lv in zip(doc_word_counts, doc_char_counts, doc_ling_vecs):
            row = cls._featurize_from_parts(wc, cc, lv, word_idf, char_idf, ling_mean, ling_std)
            feature_rows.append(row)

        # Balanced class weights
        pos_count = sum(labels)
        neg_count = n_docs - pos_count
        pos_weight = n_docs / (2.0 * max(pos_count, 1))
        neg_weight = n_docs / (2.0 * max(neg_count, 1))

        weights: Dict[str, float] = {}
        bias = 0.0
        lr = 0.45
        l2_reg = 0.008  # Equivalent to moderate C regularization

        # Full-batch gradient descent on convex logistic loss
        for _epoch in range(320):
            grad_w: Dict[str, float] = {}
            grad_b = 0.0

            for x_row, y in zip(feature_rows, labels):
                z = bias + sum(weights.get(k, 0.0) * v for k, v in x_row.items())
                p = _sigmoid(z)
                sample_w = pos_weight if y == 1 else neg_weight
                err = (p - float(y)) * sample_w
                grad_b += err
                for k, v in x_row.items():
                    grad_w[k] = grad_w.get(k, 0.0) + err * v

            inv_n = 1.0 / max(n_docs, 1)
            bias -= lr * (grad_b * inv_n)
            for k in set(weights.keys()) | set(grad_w.keys()):
                w_val = weights.get(k, 0.0)
                g_val = grad_w.get(k, 0.0) * inv_n + l2_reg * w_val
                new_val = w_val - lr * g_val
                if abs(new_val) > 1e-9:
                    weights[k] = new_val

        return cls(word_idf, char_idf, ling_mean, ling_std, weights, bias)

    @staticmethod
    def _featurize_from_parts(
        wc: Counter,
        cc: Counter,
        lv: List[float],
        word_idf: Dict[str, float],
        char_idf: Dict[str, float],
        ling_mean: List[float],
        ling_std: List[float],
    ) -> Dict[str, float]:
        w_vec = _l2_normalize_sparse(
            {
                k: (1.0 + math.log(cnt)) * word_idf[k]
                for k, cnt in wc.items()
                if k in word_idf
            }
        )
        c_vec = _l2_normalize_sparse(
            {
                k: (1.0 + math.log(cnt)) * char_idf[k]
                for k, cnt in cc.items()
                if k in char_idf
            }
        )

        combined: Dict[str, float] = {}
        for k, v in w_vec.items():
            combined[f"w:{k}"] = v * WORD_WEIGHT
        for k, v in c_vec.items():
            combined[f"c:{k}"] = v * CHAR_WEIGHT
        for j, val in enumerate(lv):
            scaled = (val - ling_mean[j]) / ling_std[j]
            combined[f"l:{j}"] = scaled * LING_WEIGHT
        return combined

    def featurize(self, text: str) -> Dict[str, float]:
        wc = _extract_word_ngrams(text)
        cc = _extract_char_ngrams(text)
        lv = extract_review_signals(text)["feature_vector"]
        return self._featurize_from_parts(
            wc, cc, lv, self.word_idf, self.char_idf, self.ling_mean, self.ling_std
        )

    def predict_suspicious_prob(self, text: str) -> float:
        feats = self.featurize(text)
        z = self.bias + sum(self.weights.get(k, 0.0) * v for k, v in feats.items())
        return _sigmoid(z)

    def explain_word_contributions(self, text: str, top_k: int = 5) -> List[Tuple[str, float]]:
        wc = _extract_word_ngrams(text)
        w_vec = _l2_normalize_sparse(
            {
                k: (1.0 + math.log(cnt)) * self.word_idf[k]
                for k, cnt in wc.items()
                if k in self.word_idf
            }
        )
        contributions = []
        for term, tfidf_val in w_vec.items():
            weight = self.weights.get(f"w:{term}", 0.0)
            score = tfidf_val * WORD_WEIGHT * weight
            if abs(score) > 1e-6:
                contributions.append((term, score))
        contributions.sort(key=lambda item: abs(item[1]), reverse=True)
        return contributions[:top_k]

    def to_dict(self) -> Dict[str, Any]:
        return {
            "word_idf": self.word_idf,
            "char_idf": self.char_idf,
            "ling_mean": self.ling_mean,
            "ling_std": self.ling_std,
            "weights": self.weights,
            "bias": self.bias,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "PurePythonFakeReviewModel":
        return cls(
            word_idf=data["word_idf"],
            char_idf=data["char_idf"],
            ling_mean=data["ling_mean"],
            ling_std=data["ling_std"],
            weights=data["weights"],
            bias=float(data["bias"]),
        )


def _compute_roc_auc(y_true: List[int], y_scores: List[float]) -> float:
    pos_scores = [s for y, s in zip(y_true, y_scores) if y == 1]
    neg_scores = [s for y, s in zip(y_true, y_scores) if y == 0]
    if not pos_scores or not neg_scores:
        return 1.0
    wins = 0.0
    for ps in pos_scores:
        for ns in neg_scores:
            if ps > ns:
                wins += 1.0
            elif ps == ns:
                wins += 0.5
    return wins / (len(pos_scores) * len(neg_scores))


def _evaluate_stratified_cv(texts: List[str], labels: List[int], k_folds: int = 5) -> Dict[str, float]:
    rng = random.Random(42)
    pos_idx = [i for i, y in enumerate(labels) if y == 1]
    neg_idx = [i for i, y in enumerate(labels) if y == 0]
    rng.shuffle(pos_idx)
    rng.shuffle(neg_idx)

    folds: List[List[int]] = [[] for _ in range(k_folds)]
    for i, idx in enumerate(pos_idx):
        folds[i % k_folds].append(idx)
    for i, idx in enumerate(neg_idx):
        folds[i % k_folds].append(idx)

    accs, precs, recs, f1s, aucs = [], [], [], [], []
    for f in range(k_folds):
        val_set = set(folds[f])
        train_texts = [texts[i] for i in range(len(texts)) if i not in val_set]
        train_labels = [labels[i] for i in range(len(labels)) if i not in val_set]
        val_texts = [texts[i] for i in folds[f]]
        val_labels = [labels[i] for i in folds[f]]

        fold_model = PurePythonFakeReviewModel.fit(train_texts, train_labels)
        probs = [fold_model.predict_suspicious_prob(t) for t in val_texts]
        preds = [1 if p >= 0.5 else 0 for p in probs]

        tp = sum(1 for y, yp in zip(val_labels, preds) if y == 1 and yp == 1)
        fp = sum(1 for y, yp in zip(val_labels, preds) if y == 0 and yp == 1)
        fn = sum(1 for y, yp in zip(val_labels, preds) if y == 1 and yp == 0)
        tn = sum(1 for y, yp in zip(val_labels, preds) if y == 0 and yp == 0)

        acc = (tp + tn) / max(len(val_labels), 1)
        prec = tp / max(tp + fp, 1) if (tp + fp) > 0 else 1.0
        rec = tp / max(tp + fn, 1) if (tp + fn) > 0 else 1.0
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
        auc = _compute_roc_auc(val_labels, probs)

        accs.append(acc)
        precs.append(prec)
        recs.append(rec)
        f1s.append(f1)
        aucs.append(auc)

    return {
        "accuracy": round((sum(accs) / k_folds) * 100, 1),
        "precision": round((sum(precs) / k_folds) * 100, 1),
        "recall": round((sum(recs) / k_folds) * 100, 1),
        "f1_score": round((sum(f1s) / k_folds) * 100, 1),
        "roc_auc": round((sum(aucs) / k_folds) * 100, 1),
    }


def train_and_save_model(
    model_path: Path = MODEL_PATH,
    metadata_path: Path = METADATA_PATH,
) -> Dict[str, Any]:
    """Train, cross-validate, and persist the pure-Python NLP classification model."""
    texts = [t for t, _ in TRAINING_SAMPLES]
    labels = [y for _, y in TRAINING_SAMPLES]

    cv_metrics = _evaluate_stratified_cv(texts, labels, k_folds=5)
    model = PurePythonFakeReviewModel.fit(texts, labels)

    model_path.parent.mkdir(parents=True, exist_ok=True)
    model_path.write_text(json.dumps(model.to_dict()), encoding="utf-8")

    pos_count = sum(labels)
    metadata: Dict[str, Any] = {
        "model_name": "ReviewShield Hybrid NLP Classifier v1.1 (Pure Python)",
        "algorithm": "L2 Logistic Regression + Word/Char TF-IDF + Linguistic Signal Fusion",
        "feature_engineering": [
            "Word Unigrams & Bigrams (TF-IDF, sublinear TF)",
            "Character 3-5 N-grams (captures punctuation, caps & spam patterns)",
            "Sentiment Polarity & Extremity (VADER / Lexical Scoring)",
            "Lexical Diversity & Abnormal Word Repetition",
            "Promotional, Incentivized & Hyperbolic Cue Detection",
            "Product Specificity & Nuanced Contrast Indicators",
        ],
        "training_samples": len(texts),
        "genuine_samples": len(texts) - pos_count,
        "suspicious_samples": pos_count,
        "cv_metrics": cv_metrics,
        "is_baseline_model": True,
        "nltk_available": NLTK_AVAILABLE,
        "limitations": [
            "Trained on a curated baseline corpus of e-commerce style reviews rather than live marketplace purchase graphs.",
            "Does not have access to reviewer account age, verified-purchase badges, IP/device telemetry, or review velocity spikes.",
            "Very short reviews (under 15 words) carry lower linguistic signal density and produce more conservative confidence scores.",
            "Sophisticated human-written deceptive reviews that mimic balanced product details may require behavioral metadata to detect reliably.",
        ],
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }

    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata


if __name__ == "__main__":
    meta = train_and_save_model()
    print("Model trained successfully:")
    print(json.dumps(meta, indent=2))
