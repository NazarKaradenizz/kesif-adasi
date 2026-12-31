"""Öneri motoru: kişi içi standartlaştırılmış profiller arasında kosinüs benzerliği + MMR ile çeşitlilik.

MMR (Carbonell ve Goldstein, 1998): her adımda
    λ · cos(p, m) - (1 - λ) · max_{s ∈ seçilenler} cos(m, s)
ifadesini en büyük yapan meslek seçilir.
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from ml.riasec import config as cfg
from ml.riasec.features import ipsative

OCCUPATIONS_JSON = cfg.ROOT / "data" / "occupations.json"


@dataclass
class Occupation:
    id: str
    name_tr: str
    onet_code: str
    riasec: np.ndarray            # 0-1 ölçekli, R-I-A-S-E-C sırasıyla

    @property
    def dominant(self) -> str:
        return cfg.DIMENSIONS[int(np.argmax(self.riasec))]


def load_occupations(path: Path = OCCUPATIONS_JSON) -> list[Occupation]:
    if not Path(path).exists():
        return []
    raw = json.loads(Path(path).read_text(encoding="utf-8"))
    return [Occupation(o["id"], o["name_tr"], o.get("onet_code", ""),
                       np.array([o["riasec"][d] for d in cfg.DIMENSIONS], dtype=float)) for o in raw]


def _cos(a: np.ndarray, b: np.ndarray) -> float:
    na, nb = np.linalg.norm(a), np.linalg.norm(b)
    return float(a @ b / (na * nb)) if na and nb else 0.0


def recommend(profile: np.ndarray, occupations: list[Occupation], k: int = 5, lam: float = 0.7) -> list[dict]:
    """profile: R-I-A-S-E-C sırasıyla 0-1 puanlar. Dönen her öneri ilgililik ve gerekçe boyutlarını içerir."""
    if not occupations:
        return []
    p = ipsative(np.asarray(profile, dtype=float)[None, :])[0]
    Z = ipsative(np.stack([o.riasec for o in occupations]))
    relevance = np.array([_cos(p, z) for z in Z])
    chosen: list[int] = []
    remaining = list(range(len(occupations)))
    while remaining and len(chosen) < k:
        def mmr(i):
            redundancy = max((_cos(Z[i], Z[j]) for j in chosen), default=0.0)
            return lam * relevance[i] - (1 - lam) * redundancy
        best = max(remaining, key=mmr)
        chosen.append(best)
        remaining.remove(best)

    out = []
    for i in chosen:
        contrib = p * Z[i]                       # boyut başına benzerliğe katkı
        order = [j for j in np.argsort(-contrib) if contrib[j] > 0 and p[j] > 0][:2]
        out.append({
            "id": occupations[i].id,
            "name_tr": occupations[i].name_tr,
            "onet_code": occupations[i].onet_code,
            "dominant_type": occupations[i].dominant,
            "relevance": round(float(relevance[i]), 4),
            "reason_dimensions": [cfg.DIMENSIONS[j] for j in order],
            "reason_tr": reason_text([cfg.DIMENSIONS[j] for j in order]),
        })
    return out


def reason_text(dims: list[str]) -> str:
    """Gerekçe şablonu (yetişkin dili). İP4'te Model B bunu çocuk diline çevirecek."""
    names = [cfg.DIMENSION_NAMES_TR[d].lower() for d in dims]
    if not names:
        return "Bu meslek, henüz keşfetmediğin farklı bir alanı tanıman için önerildi."
    if len(names) == 1:
        return f"Bu meslek, etkinliklerde öne çıkan {names[0]} ilgilerinle örtüşüyor."
    return f"Bu meslek, etkinliklerde öne çıkan {names[0]} ve {names[1]} ilgilerinle örtüşüyor."


def diversity(recs: list[dict]) -> int:
    """Listedeki farklı baskın RIASEC tipi sayısı (İP6 çeşitlilik ölçütü)."""
    return len({r["dominant_type"] for r in recs})
