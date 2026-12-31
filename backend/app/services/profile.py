"""Model A'yı yükler ve etkinlik yanıtlarından RIASEC profili üretir."""
from __future__ import annotations

from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from ml.riasec import config as cfg
from ml.riasec.features import ipsative

MODEL_PATH = cfg.MODELS_DIR / "model_a.joblib"
PERFORMANCE_WEIGHT = 0.2          # Yöntem: performans göstergelerinin kural tabanlı ağırlığı (w)


class ProfileService:
    def __init__(self, path: Path = MODEL_PATH):
        self.path = Path(path)
        self.bundle = joblib.load(self.path) if self.path.exists() else None

    @property
    def loaded(self) -> bool:
        return self.bundle is not None

    @property
    def items(self) -> list[str]:
        return self.bundle["items"] if self.bundle else []

    @property
    def version(self) -> str | None:
        return self.bundle["version"] if self.bundle else None

    def predict(self, answers: dict[str, int], performance: dict[str, float] | None = None,
                w: float = PERFORMANCE_WEIGHT) -> dict:
        missing = [i for i in self.items if i not in answers]
        if missing:
            raise ValueError(f"Eksik madde yanıtları: {', '.join(missing)}")
        bad = {k: v for k, v in answers.items() if k in self.items and not (cfg.LIKERT_MIN <= v <= cfg.LIKERT_MAX)}
        if bad:
            raise ValueError(f"Yanıtlar {cfg.LIKERT_MIN}-{cfg.LIKERT_MAX} aralığında olmalı: {bad}")
        X = pd.DataFrame([[answers[i] for i in self.items]], columns=self.items)
        scores = self.bundle["model"].predict(X)[0].astype(float)
        if performance:
            for d, v in performance.items():
                if d in cfg.DIMENSIONS:
                    j = cfg.DIMENSIONS.index(d)
                    scores[j] = (1 - w) * scores[j] + w * float(np.clip(v, 0, 1))
        z = ipsative(scores[None, :])[0]
        order = np.argsort(-scores, kind="stable")
        return {
            "scores": {d: round(float(s), 4) for d, s in zip(cfg.DIMENSIONS, scores)},
            "ipsative": {d: round(float(s), 4) for d, s in zip(cfg.DIMENSIONS, z)},
            "top_types": [cfg.DIMENSIONS[j] for j in order[:3]],
            "vector": scores,
        }
