"""API routes for review history retrieval, filtering, deletion, and dashboard stats."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.database import (
    clear_all_reviews,
    compute_dashboard_stats,
    delete_review_by_id,
    get_review_by_id,
    list_reviews,
)
from app.schemas import DashboardStatsResponse, HistoryListResponse, ReviewHistoryItem

router = APIRouter(prefix="/api", tags=["History & Stats"])


@router.get("/history", response_model=HistoryListResponse)
def get_history(
    search: Optional[str] = Query(default=None),
    classification: Optional[str] = Query(default=None),
    sentiment: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> HistoryListResponse:
    """List analyzed reviews with optional search and multi-field filters."""
    data = list_reviews(
        search=search,
        classification=classification,
        sentiment=sentiment,
        category=category,
        limit=limit,
        offset=offset,
    )
    return HistoryListResponse(**data)


@router.get("/history/{review_id}", response_model=ReviewHistoryItem)
def get_history_item(review_id: int) -> ReviewHistoryItem:
    item = get_review_by_id(review_id)
    if not item:
        raise HTTPException(status_code=404, detail="Review record not found.")
    return ReviewHistoryItem(**item)


@router.delete("/history/{review_id}")
def delete_history_item(review_id: int):
    deleted = delete_review_by_id(review_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Review record not found.")
    return {"deleted": True, "id": review_id}


@router.delete("/history")
def clear_history():
    deleted_count = clear_all_reviews()
    return {"cleared": True, "deleted_count": deleted_count}


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats() -> DashboardStatsResponse:
    """Return aggregated metrics and chart datasets from SQLite."""
    stats = compute_dashboard_stats()
    return DashboardStatsResponse(**stats)
