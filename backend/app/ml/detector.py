"""Fake review inference, indicator scoring, and human-readable explanation engine."""

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from app.ml.features import NLTK_AVAILABLE, extract_review_signals
from app.ml.train import (
    METADATA_PATH,
    MODEL_PATH,
    PurePythonFakeReviewModel,
    train_and_save_model,
)


class FakeReviewDetector:
    """Loads the trained pure-Python NLP classifier and produces explainable predictions."""

    def __init__(self, model_path: Path = MODEL_PATH, metadata_path: Path = METADATA_PATH):
        self.model_path = model_path
        self.metadata_path = metadata_path
        self.model: Optional[PurePythonFakeReviewModel] = None
        self.metadata: Dict[str, Any] = {}
        self._load_or_train()

    def _load_or_train(self) -> None:
        if not self.model_path.exists() or not self.metadata_path.exists():
            self.metadata = train_and_save_model(self.model_path, self.metadata_path)
        else:
            self.metadata = json.loads(self.metadata_path.read_text(encoding="utf-8"))

        raw_model = json.loads(self.model_path.read_text(encoding="utf-8"))
        self.model = PurePythonFakeReviewModel.from_dict(raw_model)

    def get_model_info(self) -> Dict[str, Any]:
        info = dict(self.metadata)
        info["nltk_available"] = NLTK_AVAILABLE
        return info

    def _extract_top_ml_signals(self, text: str, top_k: int = 5) -> List[str]:
        """Inspect active word TF-IDF n-grams weighted by LogisticRegression coefficients."""
        try:
            contributions = self.model.explain_word_contributions(text, top_k=top_k)
            formatted = []
            for term, score in contributions:
                direction = "suspicious cue" if score > 0 else "authentic cue"
                formatted.append(f'"{term}" ({direction}, {score:+.2f})')
            return formatted
        except Exception:
            return []

    def _build_indicators(self, signals: Dict[str, Any], ml_prob_pct: float) -> List[Dict[str, Any]]:
        """Build 6 normalized (0-100 risk) diagnostic indicator metrics."""
        struct = signals["structure"]
        sent = signals["sentiment"]

        promo_risk = min(100.0, (signals["promo_count"] * 38.0) + (signals["hype_count"] * 28.0))
        rep_risk = min(
            100.0,
            (signals["repetition_score"] * 100.0)
            + max(0.0, (0.55 - struct["lexical_diversity"]) * 80.0),
        )

        extremity_risk = sent["extremity"] * 100.0
        if signals["nuance_hits"] >= 1 or sent["has_mixed_signals"]:
            extremity_risk *= 0.5

        format_risk = min(
            100.0,
            (struct["uppercase_ratio"] * 170.0) + (min(struct["exclamation_count"], 6) * 14.0),
        )
        specificity_deficit = max(0.0, min(100.0, (1.0 - struct["specificity_score"]) * 90.0))

        def to_status(val: float) -> str:
            if val >= 62.0:
                return "warning"
            if val >= 35.0:
                return "caution"
            return "normal"

        return [
            {
                "name": "ML Lexical Pattern",
                "score": round(ml_prob_pct, 1),
                "status": to_status(ml_prob_pct),
                "detail": f"TF-IDF + Logistic Regression estimates {ml_prob_pct:.1f}% deceptive pattern alignment.",
            },
            {
                "name": "Promotional & Hype Language",
                "score": round(promo_risk, 1),
                "status": to_status(promo_risk),
                "detail": (
                    f"Detected {signals['promo_count']} promotional/incentivized and {signals['hype_count']} hyperbolic cues."
                    if (signals["promo_count"] + signals["hype_count"]) > 0
                    else "No aggressive promotional CTAs or exaggerated hype patterns found."
                ),
            },
            {
                "name": "Repetition & Diversity",
                "score": round(rep_risk, 1),
                "status": to_status(rep_risk),
                "detail": f"Lexical diversity is {struct['lexical_diversity']:.2f} with repetition index {signals['repetition_score']:.2f}.",
            },
            {
                "name": "Formatting & Punctuation",
                "score": round(format_risk, 1),
                "status": to_status(format_risk),
                "detail": f"{struct['exclamation_count']} exclamation mark(s) and {struct['uppercase_ratio'] * 100:.1f}% uppercase letters.",
            },
            {
                "name": "Sentiment Extremity",
                "score": round(extremity_risk, 1),
                "status": to_status(extremity_risk),
                "detail": f"Sentiment is {sent['label']} ({sent['score']:+.2f}); extremity index {sent['extremity']:.2f}.",
            },
            {
                "name": "Specificity & Nuance Deficit",
                "score": round(specificity_deficit, 1),
                "status": to_status(specificity_deficit),
                "detail": (
                    f"Contains {signals['specificity_hits']} concrete detail cue(s) and {signals['nuance_hits']} balanced contrast marker(s)."
                ),
            },
        ]

    def _build_explanation(
        self,
        classification: str,
        confidence: float,
        signals: Dict[str, Any],
        ml_prob_pct: float,
    ) -> str:
        struct = signals["structure"]
        sent = signals["sentiment"]
        kw_list = signals["suspicious_keywords"]

        reasons: List[str] = []
        if classification == "Suspicious":
            if signals["promo_count"] > 0 or signals["hype_count"] > 0:
                sample_phrases = ", ".join(f'"{k["phrase"]}"' for k in kw_list[:3])
                reasons.append(f"promotional or hyperbolic phrasing ({sample_phrases})")
            if signals["repetition_score"] >= 0.25 or struct["lexical_diversity"] < 0.55:
                reasons.append(
                    f"repetitive wording (lexical diversity {struct['lexical_diversity']:.2f})"
                )
            if struct["exclamation_count"] >= 3 or struct["uppercase_ratio"] >= 0.18:
                reasons.append(
                    f"anomalous formatting ({struct['exclamation_count']} exclamation marks, {struct['uppercase_ratio']*100:.0f}% uppercase)"
                )
            if struct["specificity_score"] < 0.25:
                reasons.append("lack of concrete product usage specifics or balanced tradeoffs")
            if not reasons:
                reasons.append(
                    f"n-gram phrasing closely resembling deceptive review templates (ML score {ml_prob_pct:.1f}%)"
                )

            joined = "; ".join(reasons)
            return (
                f"Flagged as Suspicious with {confidence:.1f}% confidence. Key drivers include {joined}. "
                f"Overall sentiment is {sent['label'].lower()} ({sent['score']:+.2f}) across {struct['word_count']} words."
            )

        strengths: List[str] = []
        if struct["specificity_score"] >= 0.25:
            strengths.append("concrete usage context and product-specific details")
        if signals["nuance_hits"] >= 1 or sent["has_mixed_signals"]:
            strengths.append("balanced perspective with natural contrast or minor tradeoffs")
        if struct["lexical_diversity"] >= 0.6 and signals["repetition_score"] < 0.2:
            strengths.append(f"natural vocabulary diversity ({struct['lexical_diversity']:.2f})")
        if signals["promo_count"] == 0 and signals["hype_count"] == 0:
            strengths.append("absence of promotional CTAs or exaggerated spam patterns")

        if not strengths:
            strengths.append(
                f"linguistic structure consistent with organic feedback (ML risk {ml_prob_pct:.1f}%)"
            )

        joined = ", ".join(strengths)
        caveat = ""
        if struct["word_count"] < 15:
            caveat = " Note: the review is brief, so fewer structural signals are available."

        return (
            f"Classified as Likely Genuine with {confidence:.1f}% confidence based on {joined}. "
            f"Detected {sent['label'].lower()} sentiment ({sent['score']:+.2f}) across {struct['word_count']} words.{caveat}"
        )

    def analyze(self, review_text: str, product_category: str = "General") -> Dict[str, Any]:
        """Run full pure-Python NLP + ML inference on a review string."""
        cleaned = review_text.strip()
        signals = extract_review_signals(cleaned)

        raw_prob = float(self.model.predict_suspicious_prob(cleaned))
        ml_prob_pct = round(max(1.0, min(99.5, raw_prob * 100.0)), 1)

        kw_high = sum(1 for k in signals["suspicious_keywords"] if k["severity"] == "high")
        adjusted_prob = ml_prob_pct
        if kw_high >= 2 and adjusted_prob < 72.0:
            adjusted_prob = min(98.5, adjusted_prob * 0.55 + 42.0)
        elif (
            signals["structure"]["specificity_score"] >= 0.55
            and kw_high == 0
            and adjusted_prob > 45.0
        ):
            adjusted_prob = max(8.0, adjusted_prob * 0.72)

        suspicious_prob = round(max(1.0, min(99.5, adjusted_prob)), 1)
        genuine_prob = round(100.0 - suspicious_prob, 1)

        classification = "Suspicious" if suspicious_prob >= 50.0 else "Likely Genuine"
        confidence_score = suspicious_prob if classification == "Suspicious" else genuine_prob

        indicators = self._build_indicators(signals, ml_prob_pct)
        top_ml_signals = self._extract_top_ml_signals(cleaned)
        explanation = self._build_explanation(classification, confidence_score, signals, ml_prob_pct)

        return {
            "review_text": cleaned,
            "product_category": product_category or "General",
            "classification": classification,
            "confidence_score": confidence_score,
            "suspicious_probability": suspicious_prob,
            "genuine_probability": genuine_prob,
            "sentiment": {
                "label": signals["sentiment"]["label"],
                "score": signals["sentiment"]["score"],
                "polarity_percent": signals["sentiment"]["polarity_percent"],
                "extremity": signals["sentiment"]["extremity"],
            },
            "structure": signals["structure"],
            "suspicious_keywords": signals["suspicious_keywords"],
            "indicators": indicators,
            "top_ml_signals": top_ml_signals,
            "explanation": explanation,
            "model_mode": "Baseline TF-IDF + Logistic Regression (Pure-Python NLP)",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }


_detector_instance: Optional[FakeReviewDetector] = None


def get_detector() -> FakeReviewDetector:
    global _detector_instance
    if _detector_instance is None:
        _detector_instance = FakeReviewDetector()
    return _detector_instance
