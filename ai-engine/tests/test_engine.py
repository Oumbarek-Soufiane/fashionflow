"""
Tests for the FashionFlow AI recommendation engine.

The collaborative filter is tested on a small, known dataset, and the API is
tested with the database helpers replaced, so no PostgreSQL is needed.
"""

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

import main
from main import CollaborativeFilter


# Two taste groups: u1/u2 like dresses (d*), u3/u4 like sneakers (s*).
INTERACTIONS = pd.DataFrame(
    [
        ("u1", "d1", 5), ("u1", "d2", 4), ("u1", "d3", 5),
        ("u2", "d1", 4), ("u2", "d2", 5),
        ("u3", "s1", 5), ("u3", "s2", 4), ("u3", "s3", 5),
        ("u4", "s1", 4), ("u4", "s2", 5),
    ],
    columns=["user_id", "product_id", "score"],
)


@pytest.fixture
def trained():
    cf = CollaborativeFilter()
    cf.fit(INTERACTIONS)
    return cf


# ── Collaborative filter ─────────────────────────────────────
class TestCollaborativeFilter:
    def test_fit_maps_every_user_and_product(self, trained):
        assert set(trained.user_id_map) == {"u1", "u2", "u3", "u4"}
        assert set(trained.item_id_map) == {"d1", "d2", "d3", "s1", "s2", "s3"}
        assert trained.user_factors.shape[0] == 4
        assert trained.item_factors.shape[0] == 6

    def test_number_of_factors_adapts_to_small_catalogues(self, trained):
        # 6 products -> at most 5 latent factors, never the default 50
        assert trained.svd.n_components == 5

    def test_recommends_from_the_users_own_taste_group(self, trained):
        dresses, sneakers = {"d1", "d2", "d3"}, {"s1", "s2", "s3"}
        top_u2, _ = trained.recommend("u2", top_k=2)
        top_u3, _ = trained.recommend("u3", top_k=3)
        assert set(top_u2) <= dresses
        assert set(top_u3) == sneakers

    def test_excluded_products_are_never_recommended(self, trained):
        ids, _ = trained.recommend("u1", top_k=6, exclude_ids=["d1", "d2"])
        assert ids[-2:] == ["d2", "d1"] or set(ids[-2:]) == {"d1", "d2"}
        assert ids[0] not in {"d1", "d2"}

    def test_confidence_scores_are_normalised_between_0_and_1(self, trained):
        _, scores = trained.recommend("u3", top_k=4)
        assert max(scores) == pytest.approx(1.0)
        assert min(scores) == pytest.approx(0.0)
        assert scores == sorted(scores, reverse=True)

    def test_unknown_user_gets_nothing_so_the_api_can_fall_back(self, trained):
        assert trained.recommend("stranger") == ([], [])

    def test_top_k_limits_the_result(self, trained):
        ids, scores = trained.recommend("u1", top_k=2)
        assert len(ids) == len(scores) == 2

    def test_similar_items_excludes_the_product_itself(self, trained):
        ids, sims = trained.similar_items("s1", top_k=5)
        assert "s1" not in ids
        assert ids[0] in {"s2", "s3"}
        assert all(-1.0 <= s <= 1.0 + 1e-9 for s in sims)

    def test_similar_items_for_unknown_product_is_empty(self, trained):
        assert trained.similar_items("ghost") == ([], [])

    def test_a_single_product_catalogue_cannot_be_factorised(self):
        # TruncatedSVD needs at least 2 products; train_model() catches this (see below).
        cf = CollaborativeFilter()
        with pytest.raises(ValueError):
            cf.fit(pd.DataFrame([("u1", "p1", 3), ("u2", "p1", 1)], columns=["user_id", "product_id", "score"]))


# ── API ───────────────────────────────────────────────────────
@pytest.fixture
def client(monkeypatch, trained):
    monkeypatch.setattr(main, "model", trained)
    monkeypatch.setattr(main, "get_user_purchased", lambda user_id: [])
    monkeypatch.setattr(main, "get_trending_products", lambda top_k=10: ["t1", "t2", "t3"][:top_k])
    return TestClient(main.app)  # no `with`: skips start-up, so no database or model file is touched


def test_health_reports_model_loaded(client):
    assert client.get("/health").json() == {"status": "ok", "model_loaded": True}


def test_recommend_personalised_for_a_known_user(client):
    body = client.get("/recommend/u1", params={"top_k": 3}).json()
    assert body["type"] == "PERSONALIZED"
    assert body["user_id"] == "u1"
    assert len(body["product_ids"]) == len(body["confidence"]) == 3


def test_recommend_hides_products_the_user_already_bought(client, monkeypatch):
    monkeypatch.setattr(main, "get_user_purchased", lambda user_id: ["d1", "d2", "d3"])
    body = client.get("/recommend/u1", params={"top_k": 3}).json()
    assert not set(body["product_ids"]) & {"d1", "d2", "d3"}


def test_recommend_cold_start_falls_back_to_trending(client):
    body = client.get("/recommend/new-user", params={"top_k": 2}).json()
    assert body["product_ids"] == ["t1", "t2"]
    assert body["confidence"] == [1.0, 1.0]


def test_trending_is_public(client):
    body = client.get("/trending").json()
    assert body == {"user_id": None, "product_ids": ["t1", "t2", "t3"], "confidence": [1.0, 1.0, 1.0], "type": "TRENDING"}


def test_similar_products(client):
    body = client.get("/similar/d1", params={"top_k": 2}).json()
    assert body["type"] == "SIMILAR"
    assert "d1" not in body["product_ids"]


def test_similar_unknown_product_falls_back_to_trending(client):
    body = client.get("/similar/ghost", params={"top_k": 3}).json()
    assert body["product_ids"] == ["t1", "t2", "t3"]


def test_returns_503_while_the_model_is_not_ready(client, monkeypatch):
    monkeypatch.setattr(main, "model", None)
    assert client.get("/recommend/u1").status_code == 503
    assert client.get("/similar/d1").status_code == 503


def test_training_with_too_little_data_keeps_an_empty_model(monkeypatch, tmp_path):
    monkeypatch.setattr(main, "MODEL_PATH", str(tmp_path / "model.pkl"))
    monkeypatch.setattr(main, "get_interactions", lambda: INTERACTIONS.head(2))
    cf = main.train_model()
    assert cf.user_id_map == {}
    assert not (tmp_path / "model.pkl").exists()


def test_training_saves_the_model_to_disk(monkeypatch, tmp_path):
    path = tmp_path / "model.pkl"
    monkeypatch.setattr(main, "MODEL_PATH", str(path))
    monkeypatch.setattr(main, "get_interactions", lambda: INTERACTIONS)
    cf = main.train_model()
    assert path.exists()
    assert len(cf.user_id_map) == 4


def test_training_with_one_product_does_not_crash_the_service(monkeypatch, tmp_path):
    one_product = pd.DataFrame([(f"u{i}", "p1", 1) for i in range(5)], columns=["user_id", "product_id", "score"])
    monkeypatch.setattr(main, "MODEL_PATH", str(tmp_path / "model.pkl"))
    monkeypatch.setattr(main, "get_interactions", lambda: one_product)
    cf = main.train_model()
    assert cf.recommend("u1") == ([], [])  # empty model -> API falls back to trending


def test_training_survives_a_database_outage(monkeypatch, tmp_path):
    def broken():
        raise ConnectionError("database unreachable")

    monkeypatch.setattr(main, "MODEL_PATH", str(tmp_path / "model.pkl"))
    monkeypatch.setattr(main, "get_interactions", broken)
    cf = main.train_model()
    assert isinstance(cf, CollaborativeFilter)
    assert cf.recommend("u1") == ([], [])
