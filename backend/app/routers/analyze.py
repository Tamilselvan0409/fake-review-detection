"""API routes for review analysis and model metadata."""

from fastapi import APIRouter, HTTPException

from app.database import save_review_analysis
from app.ml.detector import get_detector
from app.schemas import AnalysisResponse, AnalyzeReviewRequest, ModelInfoResponse

router = APIRouter(prefix="/api", tags=["Analysis"])


@router.post("/analyze", response_model=AnalysisResponse)
def analyze_review(payload: AnalyzeReviewRequest) -> AnalysisResponse:
    """Analyze a product review for deceptive/fake signals and optionally persist to SQLite."""
    detector = get_detector()
    try:
        result = detector.analyze(payload.review_text, payload.product_category or "General")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {exc}") from exc

    saved_id = None
    if payload.save_to_history:
        saved_id = save_review_analysis(
            {
                "review_text": result["review_text"],
                "product_category": result["product_category"],
                "classification": result["classification"],
                "confidence_score": result["confidence_score"],
                "suspicious_probability": result["suspicious_probability"],
                "sentiment_label": result["sentiment"]["label"],
                "sentiment_score": result["sentiment"]["score"],
                "word_count": result["structure"]["word_count"],
                "char_count": result["structure"]["char_count"],
                "suspicious_keywords": result["suspicious_keywords"],
                "indicators": result["indicators"],
                "top_ml_signals": result["top_ml_signals"],
                "explanation": result["explanation"],
                "created_at": result["created_at"],
            }
        )

    result["id"] = saved_id
    return AnalysisResponse(**result)


@router.get("/model-info", response_model=ModelInfoResponse)
def get_model_info() -> ModelInfoResponse:
    """Return metadata, cross-validation metrics, and transparent limitations of the AI model."""
    detector = get_detector()
    return ModelInfoResponse(**detector.get_model_info())
