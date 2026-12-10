"""FastAPI entry point for ReviewShield AI – Fake Review Detection System."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db, seed_initial_reviews
from app.ml.detector import get_detector
from app.routers import analyze, history


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    detector = get_detector()
    seed_initial_reviews(detector.analyze)
    yield


app = FastAPI(
    title="ReviewShield AI API",
    description="AI/NLP-powered Fake Product Review Detection System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "https://fake-review-detection-frontend.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router)
app.include_router(history.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "ReviewShield AI"}
