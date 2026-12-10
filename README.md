# ReviewShield AI – Fake Review Detection System

A full-stack AI/NLP web application that analyzes online product reviews and identifies whether feedback is **Likely Genuine** or **Suspicious**, complete with confidence scoring, sentiment analysis, highlighted deceptive phrases, AI-generated explanations, interactive Recharts analytics, and persistent SQLite audit history.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Recharts, Lucide Icons
- **Backend:** Python FastAPI, Uvicorn, Pydantic v2
- **AI / NLP:** Scikit-learn (Word & Character TF-IDF + Logistic Regression), NLTK (with offline lexicon fallback), custom linguistic & structural feature engineering
- **Database:** SQLite (`backend/data/reviewshield.db`)

## Project Structure

```text
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI application, CORS, startup seeding
│   │   ├── database.py          # SQLite schema, CRUD, search/filter, stats aggregation
│   │   ├── schemas.py           # Pydantic request/response contracts
│   │   ├── ml/
│   │   │   ├── dataset.py       # Curated baseline training corpus
│   │   │   ├── features.py      # Sentiment, repetition, promo/hype & specificity signals
│   │   │   ├── train.py         # Trains TF-IDF + LogisticRegression pipeline & CV metrics
│   │   │   └── detector.py      # Inference, indicator scoring & AI explanations
│   │   └── routers/
│   │       ├── analyze.py       # POST /api/analyze, GET /api/model-info
│   │       └── history.py       # GET/DELETE /api/history, GET /api/stats
│   ├── tests/
│   │   └── test_api.py          # Pytest integration suite
│   ├── requirements.txt
│   └── run.py
├── frontend/
│   ├── src/
│   │   ├── api/client.js        # REST API client
│   │   ├── components/          # Sidebar, Header, Dashboard, Analyzer, Result, History, Analytics, About
│   │   ├── utils/formatters.js
│   │   ├── App.jsx
│   │   └── index.css
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── start.ps1                    # Launches both FastAPI and Vite dev servers on Windows
└── README.md
```

## Quick Start (Windows / PowerShell)

### 1. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Optional: download NLTK VADER lexicon (built-in lexicon fallback works offline too)
python -c "import nltk; nltk.download('vader_lexicon')"

# Train the ML model (also runs automatically on first API startup if missing)
python -m app.ml.train

# Start FastAPI server on http://127.0.0.1:8000
python run.py
```

### 2. Frontend Setup
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to FastAPI at `http://127.0.0.1:8000`.

### Or Launch Both With One Script
From the project root:
```powershell
.\start.ps1
```

## API Endpoints

- `GET /api/health` — Service health check
- `POST /api/analyze` — Analyze a review (`review_text`, `product_category`, `save_to_history`)
- `GET /api/history` — Retrieve history with `search`, `classification`, `sentiment`, and `category` filters
- `GET /api/history/{id}` — Retrieve a single stored analysis
- `DELETE /api/history/{id}` — Delete a single record
- `DELETE /api/history` — Clear all review history
- `GET /api/stats` — Aggregated dashboard metrics and chart datasets
- `GET /api/model-info` — Model architecture, 5-fold CV metrics, and baseline limitations

## Running Backend Tests

```powershell
cd backend
.\.venv\Scripts\pytest -v
```

## Baseline Model Limitations

This application ships with a **baseline NLP/ML classifier** trained on a curated benchmark corpus of e-commerce-style genuine and deceptive reviews:
- It evaluates **text-only linguistic and statistical cues** (TF-IDF n-grams, sentiment extremity, repetition, promotional CTAs, formatting anomalies, and concrete product specificity).
- It does not have access to marketplace metadata such as verified-purchase badges, reviewer account age, IP/device telemetry, or review velocity bursts.
- Very short reviews (< 15 words) provide limited structural context and yield more conservative confidence scores.

## 🌐 Live Deployment

**Live Website:** https://fake-review-detection-frontend.vercel.app/

### Deployment Architecture
- **Frontend Hosting:** Vercel
- **Backend Hosting:** Render
- **Backend Framework:** FastAPI
- **Database:** SQLite

### Try the Application
1. Open the live website.
2. Enter an online product review.
3. Select the product category.
4. Click Analyze.
5. View the classification, confidence score, sentiment analysis, and detailed risk breakdown.
6. Explore review history and analytics.

**Note:** This project uses a baseline NLP/ML classifier. Its predictions are indicators of suspicious patterns, not definitive proof of fake reviews.
