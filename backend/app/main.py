"""Keşif Adası API'si.

Çalıştırma (kesif-adasi klasöründen):
    uvicorn backend.app.main:app --reload
Belgeler: http://127.0.0.1:8000/docs
"""
from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ml.riasec import config as cfg

from .services.profile import ProfileService
from .services.recommender import diversity, load_occupations, recommend

app = FastAPI(title="Keşif Adası API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
                   allow_methods=["*"], allow_headers=["*"])

profile_service = ProfileService()
occupations = load_occupations()


class ProfileRequest(BaseModel):
    answers: dict[str, int] = Field(..., description="Madde kodu → 1-5 yanıt (ör. {'R6': 4, ...})")
    performance: dict[str, float] | None = Field(None, description="Boyut → 0-1 performans göstergesi (isteğe bağlı)")


class RecommendRequest(ProfileRequest):
    k: int = Field(5, ge=1, le=10)
    lam: float = Field(0.7, ge=0.0, le=1.0, description="MMR λ: 1 = yalnızca ilgililik, 0 = yalnızca çeşitlilik")


def _require_model():
    if not profile_service.loaded:
        raise HTTPException(503, "Model A bulunamadı. Önce 'python -m ml.riasec.train' komutunu çalıştırın.")


def _profile(req: ProfileRequest) -> dict:
    _require_model()
    try:
        return profile_service.predict(req.answers, req.performance)
    except ValueError as e:
        raise HTTPException(422, str(e))


@app.get("/api/health")
def health():
    return {"status": "ok", "model_loaded": profile_service.loaded, "model_version": profile_service.version,
            "occupations": len(occupations)}


@app.get("/api/model/items")
def model_items():
    _require_model()
    return {"items": profile_service.items, "dimensions": cfg.DIMENSION_NAMES_TR,
            "scale": {"min": cfg.LIKERT_MIN, "max": cfg.LIKERT_MAX}}


@app.post("/api/profile")
def profile(req: ProfileRequest):
    p = _profile(req)
    p.pop("vector")
    return p


@app.post("/api/recommend")
def recommend_endpoint(req: RecommendRequest):
    p = _profile(req)
    if not occupations:
        raise HTTPException(503, "Meslek verisi yok. Önce 'python -m ml.occupations.build' komutunu çalıştırın.")
    recs = recommend(p.pop("vector"), occupations, k=req.k, lam=req.lam)
    return {"profile": p, "recommendations": recs, "diversity": diversity(recs)}
