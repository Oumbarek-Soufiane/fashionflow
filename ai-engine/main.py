"""
FashionFlow AI Recommendation Engine
FastAPI + Collaborative Filtering (SVD) + Content-Based hybrid

Run:
  pip install -r requirements.txt
  uvicorn main:app --host 0.0.0.0 --port 8001 --reload
"""

import os
import logging
import asyncio
from contextlib import asynccontextmanager
from typing import Optional

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from scipy.sparse import csr_matrix
from sklearn.decomposition import TruncatedSVD
from sklearn.metrics.pairwise import cosine_similarity
import psycopg2
from psycopg2.extras import RealDictCursor

# ── Logging ───────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
log = logging.getLogger("fashionflow.ai")

# ── DB config ─────────────────────────────────────────────
DB_URL = os.getenv("DATABASE_URL", "postgresql://fashionflow:fashionflow_secret@localhost:5432/fashionflow")
MODEL_PATH = os.getenv("MODEL_PATH", "model.pkl")


# ─── Data Models ──────────────────────────────────────────
class RecommendationResponse(BaseModel):
    user_id:     Optional[str]
    product_ids: list[str]
    confidence:  list[float]
    type:        str


class RetrainResponse(BaseModel):
    status:          str
    interactions:    int
    training_time_s: float


# ─── Collaborative Filter ─────────────────────────────────
class CollaborativeFilter:

    def __init__(self, n_factors: int = 50):
        self.svd          = TruncatedSVD(n_components=n_factors, random_state=42)
        self.user_factors  = None
        self.item_factors  = None
        self.user_id_map: dict[str, int] = {}
        self.item_id_map:  dict[str, int] = {}
        self.item_ids:     list[str] = []

    def fit(self, interactions: pd.DataFrame) -> None:
        """
        interactions columns: user_id, product_id, score
        """
        users    = interactions["user_id"].unique()
        products = interactions["product_id"].unique()
        dynamic_factors = min(50, len(products) - 1)
        if dynamic_factors < 1: dynamic_factors = 1
        self.svd = TruncatedSVD(n_components=dynamic_factors, random_state=42)

        self.user_id_map = {u: i for i, u in enumerate(users)}
        self.item_id_map = {p: i for i, p in enumerate(products)}
        self.item_ids    = list(products)

        rows    = interactions["user_id"].map(self.user_id_map)
        cols    = interactions["product_id"].map(self.item_id_map)
        data    = interactions["score"]

        matrix = csr_matrix((data, (rows, cols)),
                             shape=(len(users), len(products)))

        self.user_factors = self.svd.fit_transform(matrix)
        self.item_factors = self.svd.components_.T
        log.info("Model trained: %d users × %d products", len(users), len(products))

    def recommend(self, user_id: str, top_k: int = 10,
                  exclude_ids: list[str] | None = None) -> tuple[list[str], list[float]]:

        if user_id not in self.user_id_map:
            return [], []

        user_idx = self.user_id_map[user_id]
        scores   = np.dot(self.user_factors[user_idx], self.item_factors.T)

        if exclude_ids:
            for pid in exclude_ids:
                if pid in self.item_id_map:
                    scores[self.item_id_map[pid]] = -np.inf

        top_indices = np.argsort(scores)[::-1][:top_k]
        top_ids     = [self.item_ids[i] for i in top_indices]
        top_scores  = [float(scores[i]) for i in top_indices]

        # Normalise to [0, 1]
        if top_scores:
            mn, mx = min(top_scores), max(top_scores)
            rng = mx - mn or 1.0
            top_scores = [(s - mn) / rng for s in top_scores]

        return top_ids, top_scores

    def similar_items(self, product_id: str, top_k: int = 6) -> tuple[list[str], list[float]]:
        if product_id not in self.item_id_map:
            return [], []

        item_idx   = self.item_id_map[product_id]
        item_vec   = self.item_factors[item_idx].reshape(1, -1)
        sims       = cosine_similarity(item_vec, self.item_factors)[0]
        sims[item_idx] = -1  # exclude self

        top_indices = np.argsort(sims)[::-1][:top_k]
        return ([self.item_ids[i] for i in top_indices],
                [float(sims[i]) for i in top_indices])


# ─── DB helpers ───────────────────────────────────────────
def get_interactions() -> pd.DataFrame:
    with psycopg2.connect(DB_URL) as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
                SELECT user_id::text, product_id::text, SUM(score) as score
                FROM user_behavior
                GROUP BY user_id, product_id
            """)
            rows = cur.fetchall()
    return pd.DataFrame(rows, columns=["user_id", "product_id", "score"])


def get_trending_products(top_k: int = 10) -> list[str]:
    with psycopg2.connect(DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id::text FROM products
                ORDER BY view_count DESC, average_rating DESC
                LIMIT %s
            """, (top_k,))
            return [r[0] for r in cur.fetchall()]


def get_user_purchased(user_id: str) -> list[str]:
    with psycopg2.connect(DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT DISTINCT product_id::text FROM user_behavior
                WHERE user_id = %s AND action = 'PURCHASE'
            """, (user_id,))
            return [r[0] for r in cur.fetchall()]


# ─── App lifecycle ────────────────────────────────────────
model: CollaborativeFilter | None = None


def load_or_train_model() -> CollaborativeFilter:
    global model
    if os.path.exists(MODEL_PATH):
        log.info("Loading model from %s", MODEL_PATH)
        model = joblib.load(MODEL_PATH)
    else:
        log.info("No saved model found — training fresh model")
        model = train_model()
    return model


def train_model() -> CollaborativeFilter:
    import time
    t0 = time.time()
    try:
        df = get_interactions()
        cf = CollaborativeFilter(n_factors=50)
        if len(df) >= 4:
            cf.fit(df)
            joblib.dump(cf, MODEL_PATH)
            log.info("Model saved to %s (%.2fs, %d rows)", MODEL_PATH, time.time() - t0, len(df))
        else:
            log.warning("Not enough interactions to train (%d rows)", len(df))
    except Exception as e:
        log.error("Training failed: %s", e)
        cf = CollaborativeFilter()
    return cf


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model
    model = load_or_train_model()
    yield
    log.info("Shutting down AI service")


# ─── FastAPI app ──────────────────────────────────────────
app = FastAPI(
    title="FashionFlow AI Recommendations",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Routes ───────────────────────────────────────────────
@app.get("/health")
async def health():
    return {"status": "ok", "model_loaded": model is not None}


@app.get("/recommend/{user_id}", response_model=RecommendationResponse)
async def recommend(user_id: str, top_k: int = 10):
    """
    Personalised recommendations for an authenticated user.
    Falls back to trending if user has no history.
    """
    if model is None:
        raise HTTPException(503, "Model not ready")

    exclude = get_user_purchased(user_id)
    product_ids, confidence = model.recommend(user_id, top_k, exclude_ids=exclude)

    if not product_ids:
        # Cold-start fallback
        product_ids = get_trending_products(top_k)
        confidence  = [1.0] * len(product_ids)

    return RecommendationResponse(
        user_id=user_id,
        product_ids=product_ids,
        confidence=confidence,
        type="PERSONALIZED" if len(model.user_id_map) > 0 else "TRENDING"
    )


@app.get("/trending", response_model=RecommendationResponse)
async def trending(top_k: int = 10):
    """Globally trending products — public endpoint for guests."""
    product_ids = get_trending_products(top_k)
    return RecommendationResponse(
        user_id=None,
        product_ids=product_ids,
        confidence=[1.0] * len(product_ids),
        type="TRENDING"
    )


@app.get("/similar/{product_id}", response_model=RecommendationResponse)
async def similar(product_id: str, top_k: int = 6):
    """Items similar to a given product."""
    if model is None:
        raise HTTPException(503, "Model not ready")
    product_ids, confidence = model.similar_items(product_id, top_k)
    if not product_ids:
        product_ids = get_trending_products(top_k)
        confidence  = [1.0] * len(product_ids)
    return RecommendationResponse(
        user_id=None,
        product_ids=product_ids,
        confidence=confidence,
        type="SIMILAR"
    )


@app.post("/retrain", response_model=RetrainResponse)
async def retrain(background_tasks: BackgroundTasks):
    """Admin-triggered async model retraining."""
    import time
    t0 = time.time()
    df = get_interactions()

    def do_retrain():
        global model
        model = train_model()
        log.info("Retrain complete")

    background_tasks.add_task(do_retrain)
    return RetrainResponse(
        status="retraining_initiated",
        interactions=len(df),
        training_time_s=round(time.time() - t0, 3)
    )

# --- Add this at the very bottom of the file ---
if __name__ == "__main__":
    import uvicorn
    # Make sure "main" matches the name of your python file (without the .py)
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
