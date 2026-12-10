"""Unit and integration tests for ReviewShield AI backend."""

import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_reviewshield.db"
    os.environ["REVIEWSHIELD_DB_PATH"] = str(db_file)

    from app.main import app

    with TestClient(app) as test_client:
        yield test_client

    os.environ.pop("REVIEWSHIELD_DB_PATH", None)


def test_health_and_model_info(client: TestClient):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

    info = client.get("/api/model-info")
    assert info.status_code == 200
    body = info.json()
    assert body["training_samples"] >= 100
    assert "accuracy" in body["cv_metrics"]
    assert len(body["limitations"]) >= 2


def test_analyze_genuine_and_suspicious_reviews(client: TestClient):
    genuine_payload = {
        "review_text": "Used this espresso tamper daily for three weeks. Machined steel base fits my 58mm portafilter snugly, though the wooden handle finish feels slightly dry out of the box.",
        "product_category": "Home & Kitchen",
        "save_to_history": True,
    }
    resp_gen = client.post("/api/analyze", json=genuine_payload)
    assert resp_gen.status_code == 200
    gen_data = resp_gen.json()
    assert gen_data["classification"] == "Likely Genuine"
    assert 50.0 <= gen_data["confidence_score"] <= 100.0
    assert gen_data["id"] is not None
    assert gen_data["explanation"]

    suspicious_payload = {
        "review_text": "BEST PRODUCT EVER!! 100% RECOMMENDED MUST BUY IMMEDIATELY!! AMAZING AMAZING AMAZING!! Click my profile link for 50% promo code!!",
        "product_category": "Electronics",
        "save_to_history": True,
    }
    resp_susp = client.post("/api/analyze", json=suspicious_payload)
    assert resp_susp.status_code == 200
    susp_data = resp_susp.json()
    assert susp_data["classification"] == "Suspicious"
    assert susp_data["confidence_score"] >= 70.0
    assert len(susp_data["suspicious_keywords"]) >= 2

    # Ensure genuine critical review with specific details isn't flagged just for negative sentiment
    genuine_negative_payload = {
        "review_text": "Disappointed with the battery degradation after four months. Initially lasted a full workday, now drops to 20 percent in under three hours of light browsing.",
        "product_category": "Electronics",
        "save_to_history": False,
    }
    resp_neg = client.post("/api/analyze", json=genuine_negative_payload)
    assert resp_neg.status_code == 200
    neg_data = resp_neg.json()
    assert neg_data["classification"] == "Likely Genuine"
    assert neg_data["sentiment"]["label"] == "Negative"


def test_validation_rejects_empty_and_short_reviews(client: TestClient):
    resp_empty = client.post("/api/analyze", json={"review_text": "   "})
    assert resp_empty.status_code == 422

    resp_short = client.post("/api/analyze", json={"review_text": "ok"})
    assert resp_short.status_code == 422


def test_history_filter_delete_and_clear(client: TestClient):
    # Initial seed exists
    hist = client.get("/api/history")
    assert hist.status_code == 200
    initial_total = hist.json()["total"]
    assert initial_total >= 4

    # Filter suspicious only
    susp_hist = client.get("/api/history", params={"classification": "Suspicious"})
    assert susp_hist.status_code == 200
    for item in susp_hist.json()["items"]:
        assert item["classification"] == "Suspicious"

    # Delete one item
    first_id = hist.json()["items"][0]["id"]
    del_resp = client.delete(f"/api/history/{first_id}")
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True

    # Stats reflect deletion
    stats = client.get("/api/stats")
    assert stats.status_code == 200
    assert stats.json()["total_analyzed"] == initial_total - 1

    # Clear all
    clear_resp = client.delete("/api/history")
    assert clear_resp.status_code == 200
    assert clear_resp.json()["cleared"] is True

    after_clear = client.get("/api/history")
    assert after_clear.json()["total"] == 0
