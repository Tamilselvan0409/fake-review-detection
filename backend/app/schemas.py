"""Pydantic schemas for ReviewShield AI API requests and responses."""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


class AnalyzeReviewRequest(BaseModel):
    review_text: str = Field(..., min_length=1, max_length=10000, description="Product review text to analyze")
    product_category: Optional[str] = Field(default="General", max_length=80)
    save_to_history: bool = Field(default=True)

    @field_validator("review_text")
    @classmethod
    def validate_review_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Review text cannot be empty or whitespace only.")
        if len(cleaned) < 10:
            raise ValueError("Review text must be at least 10 characters long for reliable NLP analysis.")
        return cleaned

    @field_validator("product_category")
    @classmethod
    def validate_category(cls, value: Optional[str]) -> str:
        if not value or not value.strip():
            return "General"
        return value.strip()[:80]


class SuspiciousKeyword(BaseModel):
    phrase: str
    category: str
    reason: str
    severity: Literal["low", "medium", "high"]
    occurrences: int = 1


class IndicatorMetric(BaseModel):
    name: str
    score: float = Field(..., ge=0.0, le=100.0)
    status: Literal["normal", "caution", "warning"]
    detail: str


class SentimentDetails(BaseModel):
    label: Literal["Positive", "Neutral", "Negative", "Mixed"]
    score: float = Field(..., ge=-1.0, le=1.0)
    polarity_percent: float = Field(..., ge=0.0, le=100.0)
    extremity: float = Field(..., ge=0.0, le=1.0)


class StructureMetrics(BaseModel):
    word_count: int
    char_count: int
    sentence_count: int
    avg_word_length: float
    lexical_diversity: float
    exclamation_count: int
    uppercase_ratio: float
    specificity_score: float


class AnalysisResponse(BaseModel):
    id: Optional[int] = None
    review_text: str
    product_category: str
    classification: Literal["Likely Genuine", "Suspicious"]
    confidence_score: float = Field(..., ge=0.0, le=100.0)
    suspicious_probability: float = Field(..., ge=0.0, le=100.0)
    genuine_probability: float = Field(..., ge=0.0, le=100.0)
    sentiment: SentimentDetails
    structure: StructureMetrics
    suspicious_keywords: List[SuspiciousKeyword]
    indicators: List[IndicatorMetric]
    top_ml_signals: List[str]
    explanation: str
    model_mode: str
    created_at: str


class ReviewHistoryItem(BaseModel):
    id: int
    review_text: str
    product_category: str
    classification: Literal["Likely Genuine", "Suspicious"]
    confidence_score: float
    suspicious_probability: float
    sentiment_label: str
    sentiment_score: float
    word_count: int
    char_count: int
    suspicious_keywords: List[SuspiciousKeyword]
    indicators: List[IndicatorMetric]
    top_ml_signals: List[str]
    explanation: str
    created_at: str


class HistoryListResponse(BaseModel):
    items: List[ReviewHistoryItem]
    total: int
    filtered_total: int


class CategoryBreakdown(BaseModel):
    category: str
    total: int
    genuine: int
    suspicious: int


class TrendPoint(BaseModel):
    date: str
    genuine: int
    suspicious: int
    total: int


class ConfidenceBucket(BaseModel):
    range: str
    genuine: int
    suspicious: int


class DashboardStatsResponse(BaseModel):
    total_analyzed: int
    genuine_count: int
    suspicious_count: int
    genuine_percentage: float
    suspicious_percentage: float
    avg_confidence: float
    avg_suspicious_probability: float
    sentiment_distribution: dict
    category_breakdown: List[CategoryBreakdown]
    daily_trend: List[TrendPoint]
    confidence_distribution: List[ConfidenceBucket]
    top_triggers: List[dict]


class ModelInfoResponse(BaseModel):
    model_name: str
    algorithm: str
    feature_engineering: List[str]
    training_samples: int
    cv_metrics: dict
    limitations: List[str]
    is_baseline_model: bool
    nltk_available: bool
    trained_at: str
