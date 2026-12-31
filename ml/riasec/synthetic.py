"""YALNIZCA TEST İÇİN sentetik veri üretici.

Gerçek veri setiyle aynı sütun düzeninde yapay kayıtlar üretir; böylece kod, gerçek veri
indirilmeden uçtan uca denenebilir. Bu veriyle elde edilen sonuçlar raporda KULLANILMAZ.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from . import config as cfg


def make_synthetic(n: int = 3000, seed: int = cfg.RANDOM_SEED, bad_fraction: float = 0.05) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    k = len(cfg.DIMENSIONS)
    # Gizli ilgi profili: komşu RIASEC boyutları birbiriyle daha ilişkili (altıgen yapı)
    cov = np.array([[1.0 if i == j else (0.4 if abs(i - j) in (1, k - 1) else 0.1) for j in range(k)] for i in range(k)])
    latent = rng.multivariate_normal(np.zeros(k), cov, size=n)
    level = rng.normal(0, 0.5, size=(n, 1))                # kişiye özgü genel yanıt düzeyi
    cols = {}
    for di, d in enumerate(cfg.DIMENSIONS):
        for i in range(1, cfg.ITEMS_PER_DIMENSION + 1):
            loading = rng.uniform(0.6, 1.0)
            raw = 3 + 1.1 * (loading * latent[:, di] + level[:, 0]) + rng.normal(0, 0.8, n)
            cols[f"{d}{i}"] = np.clip(np.rint(raw), 1, 5).astype(int)
    df = pd.DataFrame(cols)
    df["age"] = np.clip(rng.gamma(4, 6, n).astype(int) + 12, 12, 80)
    df["testelapse"] = rng.integers(150, 900, n)
    df["gender"] = rng.integers(1, 3, n)

    # Temizleme kurallarının denenmesi için bozuk kayıtlar
    m = int(n * bad_fraction)
    idx = rng.choice(n, size=m, replace=False)
    parts = np.array_split(idx, 5)
    df.loc[parts[0], "R1"] = 0                              # yanıtsız
    df.loc[parts[1], cfg.ALL_ITEMS] = 3                     # hepsi aynı
    df.loc[parts[2], "testelapse"] = 40                     # çok hızlı
    df.loc[parts[3], "age"] = 5                             # geçersiz yaş
    dup = df.loc[parts[4]].copy()
    return pd.concat([df, dup], ignore_index=True)
