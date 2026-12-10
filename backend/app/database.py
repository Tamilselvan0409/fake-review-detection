"""SQLite database management and CRUD operations for ReviewShield AI."""

import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "reviewshield.db"


def get_db_path() -> Path:
    env_path = os.environ.get("REVIEWSHIELD_DB_PATH")
    if env_path:
        return Path(env_path)
    return DEFAULT_DB_PATH


@contextmanager
def get_connection(db_path: Optional[Path] = None):
    target_path = db_path or get_db_path()
    target_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target_path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: Optional[Path] = None) -> None:
    """Initialize SQLite tables if they do not exist."""
    with get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                review_text TEXT NOT NULL,
                product_category TEXT NOT NULL DEFAULT 'General',
                classification TEXT NOT NULL,
                confidence_score REAL NOT NULL,
                suspicious_probability REAL NOT NULL,
                sentiment_label TEXT NOT NULL,
                sentiment_score REAL NOT NULL,
                word_count INTEGER NOT NULL,
                char_count INTEGER NOT NULL,
                suspicious_keywords TEXT NOT NULL DEFAULT '[]',
                indicators TEXT NOT NULL DEFAULT '[]',
                top_ml_signals TEXT NOT NULL DEFAULT '[]',
                explanation TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS app_meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
            """
        )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_reviews_classification ON reviews(classification)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at)")


def is_seeded(db_path: Optional[Path] = None) -> bool:
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT value FROM app_meta WHERE key = 'initial_seeded'").fetchone()
        return row is not None and row["value"] == "1"


def mark_seeded(db_path: Optional[Path] = None) -> None:
    with get_connection(db_path) as conn:
        conn.execute(
            "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('initial_seeded', '1')"
        )


def save_review_analysis(record: Dict[str, Any], db_path: Optional[Path] = None) -> int:
    """Insert a review analysis record and return its ID."""
    with get_connection(db_path) as conn:
        cursor = conn.execute(
            """
            INSERT INTO reviews (
                review_text, product_category, classification, confidence_score,
                suspicious_probability, sentiment_label, sentiment_score,
                word_count, char_count, suspicious_keywords, indicators,
                top_ml_signals, explanation, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                record["review_text"],
                record.get("product_category", "General"),
                record["classification"],
                record["confidence_score"],
                record["suspicious_probability"],
                record["sentiment_label"],
                record["sentiment_score"],
                record["word_count"],
                record["char_count"],
                json.dumps(record.get("suspicious_keywords", [])),
                json.dumps(record.get("indicators", [])),
                json.dumps(record.get("top_ml_signals", [])),
                record["explanation"],
                record["created_at"],
            ),
        )
        return int(cursor.lastrowid)


def _row_to_dict(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "review_text": row["review_text"],
        "product_category": row["product_category"],
        "classification": row["classification"],
        "confidence_score": round(float(row["confidence_score"]), 1),
        "suspicious_probability": round(float(row["suspicious_probability"]), 1),
        "sentiment_label": row["sentiment_label"],
        "sentiment_score": round(float(row["sentiment_score"]), 3),
        "word_count": int(row["word_count"]),
        "char_count": int(row["char_count"]),
        "suspicious_keywords": json.loads(row["suspicious_keywords"] or "[]"),
        "indicators": json.loads(row["indicators"] or "[]"),
        "top_ml_signals": json.loads(row["top_ml_signals"] or "[]"),
        "explanation": row["explanation"],
        "created_at": row["created_at"],
    }


def list_reviews(
    search: Optional[str] = None,
    classification: Optional[str] = None,
    sentiment: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Query stored reviews with search and filtering."""
    with get_connection(db_path) as conn:
        total_row = conn.execute("SELECT COUNT(*) AS cnt FROM reviews").fetchone()
        total_count = int(total_row["cnt"]) if total_row else 0

        conditions = []
        params: List[Any] = []

        if search and search.strip():
            term = f"%{search.strip()}%"
            conditions.append("(review_text LIKE ? OR explanation LIKE ? OR product_category LIKE ?)")
            params.extend([term, term, term])

        if classification and classification not in ("All", "all", ""):
            conditions.append("classification = ?")
            params.append(classification)

        if sentiment and sentiment not in ("All", "all", ""):
            conditions.append("sentiment_label = ?")
            params.append(sentiment)

        if category and category not in ("All", "all", ""):
            conditions.append("product_category = ?")
            params.append(category)

        where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""

        filtered_row = conn.execute(
            f"SELECT COUNT(*) AS cnt FROM reviews {where_clause}", params
        ).fetchone()
        filtered_total = int(filtered_row["cnt"]) if filtered_row else 0

        rows = conn.execute(
            f"""
            SELECT * FROM reviews
            {where_clause}
            ORDER BY datetime(created_at) DESC, id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()

        return {
            "items": [_row_to_dict(r) for r in rows],
            "total": total_count,
            "filtered_total": filtered_total,
        }


def get_review_by_id(review_id: int, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM reviews WHERE id = ?", (review_id,)).fetchone()
        return _row_to_dict(row) if row else None


def delete_review_by_id(review_id: int, db_path: Optional[Path] = None) -> bool:
    with get_connection(db_path) as conn:
        cursor = conn.execute("DELETE FROM reviews WHERE id = ?", (review_id,))
        return cursor.rowcount > 0


def clear_all_reviews(db_path: Optional[Path] = None) -> int:
    with get_connection(db_path) as conn:
        cursor = conn.execute("DELETE FROM reviews")
        return cursor.rowcount


def compute_dashboard_stats(db_path: Optional[Path] = None) -> Dict[str, Any]:
    """Aggregate analytics and statistics from stored reviews."""
    with get_connection(db_path) as conn:
        rows = conn.execute("SELECT * FROM reviews ORDER BY datetime(created_at) ASC").fetchall()

    items = [_row_to_dict(r) for r in rows]
    total = len(items)

    if total == 0:
        return {
            "total_analyzed": 0,
            "genuine_count": 0,
            "suspicious_count": 0,
            "genuine_percentage": 0.0,
            "suspicious_percentage": 0.0,
            "avg_confidence": 0.0,
            "avg_suspicious_probability": 0.0,
            "sentiment_distribution": {"Positive": 0, "Neutral": 0, "Negative": 0, "Mixed": 0},
            "category_breakdown": [],
            "daily_trend": [],
            "confidence_distribution": [
                {"range": "50-65%", "genuine": 0, "suspicious": 0},
                {"range": "65-80%", "genuine": 0, "suspicious": 0},
                {"range": "80-90%", "genuine": 0, "suspicious": 0},
                {"range": "90-100%", "genuine": 0, "suspicious": 0},
            ],
            "top_triggers": [],
        }

    genuine_count = sum(1 for i in items if i["classification"] == "Likely Genuine")
    suspicious_count = total - genuine_count
    avg_confidence = round(sum(i["confidence_score"] for i in items) / total, 1)
    avg_susp_prob = round(sum(i["suspicious_probability"] for i in items) / total, 1)

    sentiment_dist = {"Positive": 0, "Neutral": 0, "Negative": 0, "Mixed": 0}
    cat_map: Dict[str, Dict[str, int]] = {}
    trend_map: Dict[str, Dict[str, int]] = {}
    conf_buckets = {
        "50-65%": {"genuine": 0, "suspicious": 0},
        "65-80%": {"genuine": 0, "suspicious": 0},
        "80-90%": {"genuine": 0, "suspicious": 0},
        "90-100%": {"genuine": 0, "suspicious": 0},
    }
    trigger_counts: Dict[str, int] = {}

    for item in items:
        s_label = item["sentiment_label"]
        sentiment_dist[s_label] = sentiment_dist.get(s_label, 0) + 1

        cat = item["product_category"] or "General"
        if cat not in cat_map:
            cat_map[cat] = {"total": 0, "genuine": 0, "suspicious": 0}
        cat_map[cat]["total"] += 1
        if item["classification"] == "Likely Genuine":
            cat_map[cat]["genuine"] += 1
        else:
            cat_map[cat]["suspicious"] += 1

        date_key = item["created_at"][:10]
        if date_key not in trend_map:
            trend_map[date_key] = {"genuine": 0, "suspicious": 0, "total": 0}
        trend_map[date_key]["total"] += 1
        if item["classification"] == "Likely Genuine":
            trend_map[date_key]["genuine"] += 1
        else:
            trend_map[date_key]["suspicious"] += 1

        conf = item["confidence_score"]
        bucket_key = (
            "50-65%" if conf < 65
            else "65-80%" if conf < 80
            else "80-90%" if conf < 90
            else "90-100%"
        )
        key_type = "genuine" if item["classification"] == "Likely Genuine" else "suspicious"
        conf_buckets[bucket_key][key_type] += 1

        for kw in item.get("suspicious_keywords", []):
            cat_name = kw.get("category", "Other")
            trigger_counts[cat_name] = trigger_counts.get(cat_name, 0) + 1

    category_breakdown = [
        {"category": k, **v}
        for k, v in sorted(cat_map.items(), key=lambda pair: pair[1]["total"], reverse=True)
    ]

    daily_trend = [
        {"date": k, **v} for k, v in sorted(trend_map.items(), key=lambda pair: pair[0])
    ][-14:]

    confidence_distribution = [
        {"range": k, **v} for k, v in conf_buckets.items()
    ]

    top_triggers = [
        {"name": k, "count": v}
        for k, v in sorted(trigger_counts.items(), key=lambda pair: pair[1], reverse=True)[:6]
    ]

    return {
        "total_analyzed": total,
        "genuine_count": genuine_count,
        "suspicious_count": suspicious_count,
        "genuine_percentage": round((genuine_count / total) * 100, 1),
        "suspicious_percentage": round((suspicious_count / total) * 100, 1),
        "avg_confidence": avg_confidence,
        "avg_suspicious_probability": avg_susp_prob,
        "sentiment_distribution": sentiment_dist,
        "category_breakdown": category_breakdown,
        "daily_trend": daily_trend,
        "confidence_distribution": confidence_distribution,
        "top_triggers": top_triggers,
    }


def seed_initial_reviews(analyze_fn, db_path: Optional[Path] = None) -> None:
    """Seed realistic sample reviews once on first run so the dashboard is immediately informative."""
    if is_seeded(db_path):
        return

    with get_connection(db_path) as conn:
        count = conn.execute("SELECT COUNT(*) AS cnt FROM reviews").fetchone()["cnt"]
        if count > 0:
            mark_seeded(db_path)
            return

    samples = [
        (
            "Electronics",
            "I bought these wireless headphones three weeks ago for commuting and office calls. Sound clarity is crisp and active noise cancellation handles train noise well, though the ear cushions feel slightly warm after two hours. Battery averages 24 hours with ANC on.",
            5,
        ),
        (
            "Electronics",
            "BEST HEADPHONES EVER!! 100% RECOMMENDED MUST BUY IMMEDIATELY!! AMAZING QUALITY AMAZING SOUND AMAZING DEAL!! Click my profile link for 50% discount code now!!",
            4,
        ),
        (
            "Home & Kitchen",
            "The stainless steel kettle boils 1.5L of water in under four minutes and shuts off reliably. The lid hinge feels a bit light compared to my previous unit, and the exterior gets warm, so use the handle. Overall solid value for daily tea.",
            3,
        ),
        (
            "Beauty & Care",
            "OMG LIFE CHANGING MIRACLE SERUM!! Best product in the entire universe 10/10 flawless skin overnight guaranteed!! Buy five bottles right now before it sells out!!",
            2,
        ),
        (
            "Apparel",
            "Ordered a medium based on the sizing chart and the sleeve length fits right at the wrist. Fabric is mid-weight cotton that did not shrink after a cold wash, though the chest pocket stitching had one loose thread I trimmed.",
            1,
        ),
        (
            "Software & Gadgets",
            "Great great great product!! Super fantastic awesome item I received free in exchange for honest feedback. Five stars definitely buy from this wonderful seller today!!",
            0,
        ),
    ]

    now = datetime.now(timezone.utc)
    for category, text, days_ago in samples:
        result = analyze_fn(text, category)
        created_at = (now - timedelta(days=days_ago)).isoformat()
        save_review_analysis(
            {
                "review_text": result["review_text"],
                "product_category": category,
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
                "created_at": created_at,
            },
            db_path=db_path,
        )

    mark_seeded(db_path)
