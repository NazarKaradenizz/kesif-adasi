"""Hedef puanlar, madde seçimi, kişi içi standartlaştırma ve örnek ağırlıkları."""
from __future__ import annotations

import numpy as np
import pandas as pd

from . import config as cfg


def scale_scores(df: pd.DataFrame) -> pd.DataFrame:
    """Her boyut için 8 maddenin toplamını 0-1 aralığına ölçekler: (toplam - 8) / 32."""
    out = {}
    lo, hi = cfg.LIKERT_MIN * cfg.ITEMS_PER_DIMENSION, cfg.LIKERT_MAX * cfg.ITEMS_PER_DIMENSION
    for d in cfg.DIMENSIONS:
        cols = [f"{d}{i}" for i in range(1, cfg.ITEMS_PER_DIMENSION + 1)]
        out[d] = (df[cols].sum(axis=1) - lo) / (hi - lo)
    return pd.DataFrame(out, index=df.index)


def ipsative(scores: np.ndarray) -> np.ndarray:
    """Kişi içi standartlaştırma (z puanı): her satırı kendi ortalama ve sapmasına göre ölçekler.

    Mutlak düzey farklarını (ör. yaşa bağlı genel ilgi düzeyi) ortadan kaldırıp yalnızca
    boyutların kişi içindeki sırasını ve göreli farklarını bırakır.
    """
    s = np.asarray(scores, dtype=float)
    mu = s.mean(axis=1, keepdims=True)
    sd = s.std(axis=1, keepdims=True)
    sd[sd == 0] = 1.0
    return (s - mu) / sd


def dominant_type(scores: np.ndarray) -> np.ndarray:
    """En yüksek puanlı boyutun indeksi (eşitlikte R-I-A-S-E-C sırasındaki ilk boyut)."""
    return np.asarray(scores).argmax(axis=1)


def top_k_types(scores: np.ndarray, k: int = 2) -> np.ndarray:
    return np.argsort(-np.asarray(scores), axis=1, kind="stable")[:, :k]


def select_items(df: pd.DataFrame, per_dimension: int = cfg.SELECTED_PER_DIMENSION) -> list[str]:
    """Her boyuttan, kendi ölçeğinin geri kalanıyla en yüksek korelasyonu gösteren maddeleri seçer
    (düzeltilmiş madde-toplam korelasyonu). Yalnızca eğitim kümesinde çağrılmalıdır."""
    chosen = []
    for d in cfg.DIMENSIONS:
        cols = [f"{d}{i}" for i in range(1, cfg.ITEMS_PER_DIMENSION + 1)]
        total = df[cols].sum(axis=1)
        corr = {c: np.corrcoef(df[c], total - df[c])[0, 1] for c in cols}
        chosen += sorted(cols, key=lambda c: -corr[c])[:per_dimension]
    return chosen


def age_group_labels(age: pd.Series) -> pd.Series:
    labels = pd.Series("bilinmiyor", index=age.index, dtype=object)
    for name, lo, hi, _ in cfg.AGE_GROUPS:
        labels[(age >= lo) & (age <= hi)] = name
    return labels


def sample_weights(age: pd.Series | None, dom: np.ndarray) -> tuple[np.ndarray, dict]:
    """Yaş ağırlığı × sınıf ağırlığı. Sınıf ağırlığı yalnızca dengesizlik oranı 3'ü aşarsa uygulanır."""
    n = len(dom)
    w = np.ones(n)
    info: dict = {}
    if age is not None:
        a = age.to_numpy()
        for name, lo, hi, weight in cfg.AGE_GROUPS:
            w[(a >= lo) & (a <= hi)] = weight
        info["age_weights"] = {name: weight for name, _, _, weight in cfg.AGE_GROUPS}
    counts = np.bincount(dom, minlength=len(cfg.DIMENSIONS)).astype(float)
    nonzero = counts[counts > 0]
    ratio = float(nonzero.max() / nonzero.min()) if len(nonzero) else 1.0
    info["class_counts"] = {d: int(c) for d, c in zip(cfg.DIMENSIONS, counts)}
    info["imbalance_ratio"] = round(ratio, 2)
    info["class_weighting"] = ratio > cfg.IMBALANCE_RATIO_THRESHOLD
    if info["class_weighting"]:
        cw = np.where(counts > 0, n / (len(nonzero) * np.maximum(counts, 1)), 0)
        w = w * cw[dom]
    return w, info
