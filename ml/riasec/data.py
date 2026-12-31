"""Açık RIASEC veri setinin yüklenmesi ve temizlenmesi."""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import pandas as pd

from . import config as cfg


def load_raw(path: Path | str = cfg.RIASEC_CSV) -> pd.DataFrame:
    """CSV/TSV dosyasını okur. Ayırıcı (sekme, virgül, noktalı virgül) otomatik bulunur."""
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(
            f"Veri dosyası bulunamadı: {path}\n"
            "README'deki 'Veriyi indirme' adımlarını izleyin."
        )
    df = pd.read_csv(path, sep=None, engine="python")
    missing = [c for c in cfg.ALL_ITEMS if c not in df.columns]
    if missing:
        raise ValueError(f"Beklenen madde sütunları eksik: {missing[:6]}...")
    return df


def _first_present(df: pd.DataFrame, candidates: list[str]) -> str | None:
    return next((c for c in candidates if c in df.columns), None)


def _longest_run(row: np.ndarray) -> int:
    best = cur = 1
    for a, b in zip(row[:-1], row[1:]):
        cur = cur + 1 if a == b else 1
        best = max(best, cur)
    return best


@dataclass
class CleaningReport:
    initial: int
    removed: dict[str, int] = field(default_factory=dict)
    final: int = 0
    notes: list[str] = field(default_factory=list)

    def as_markdown(self) -> str:
        lines = ["| Ölçüt | Çıkarılan kayıt |", "|---|---:|"]
        lines += [f"| {k} | {v:,} |".replace(",", ".") for k, v in self.removed.items()]
        lines.append(f"| **Başlangıç → kalan** | **{self.initial:,} → {self.final:,}** |".replace(",", "."))
        if self.notes:
            lines.append("")
            lines += [f"- {n}" for n in self.notes]
        return "\n".join(lines)


def clean(df: pd.DataFrame) -> tuple[pd.DataFrame, CleaningReport]:
    """Rapordaki (i)-(vi) temizleme ölçütlerini sırayla uygular ve her adımda çıkan sayıyı kaydeder."""
    rep = CleaningReport(initial=len(df))
    items = df[cfg.ALL_ITEMS]

    def drop(mask: pd.Series, label: str):
        nonlocal df, items
        rep.removed[label] = int(mask.sum())
        df = df.loc[~mask]
        items = df[cfg.ALL_ITEMS]

    # (i) en az bir madde yanıtsız (0 veya boş) ya da 1-5 dışında
    bad = items.isna().any(axis=1) | (items < cfg.LIKERT_MIN).any(axis=1) | (items > cfg.LIKERT_MAX).any(axis=1)
    drop(bad, "(i) Yanıtsız veya geçersiz madde")

    # (ii) 48 maddenin tamamına aynı yanıt
    drop(items.std(axis=1) == 0, "(ii) Tüm maddelere aynı yanıt")

    # (iii) aynı yanıtın art arda >= 20 kez tekrarı
    runs = np.apply_along_axis(_longest_run, 1, items.to_numpy())
    drop(pd.Series(runs >= cfg.MAX_SAME_ANSWER_RUN, index=df.index), f"(iii) Aynı yanıt art arda ≥ {cfg.MAX_SAME_ANSWER_RUN} madde")

    # (iv) çok kısa tamamlama süresi
    tcol = _first_present(df, cfg.TIME_COLUMN_CANDIDATES)
    if tcol:
        drop(pd.to_numeric(df[tcol], errors="coerce") < cfg.MIN_TOTAL_SECONDS,
             f"(iv) Tamamlama süresi < {cfg.MIN_TOTAL_SECONDS} sn")
    else:
        rep.notes.append("Süre sütunu bulunamadı; (iv) uygulanmadı.")

    # (v) geçersiz yaş
    acol = _first_present(df, cfg.AGE_COLUMN_CANDIDATES)
    if acol:
        age = pd.to_numeric(df[acol], errors="coerce")
        drop((age < cfg.AGE_MIN) | (age > cfg.AGE_MAX) | age.isna(), f"(v) Yaş {cfg.AGE_MIN}-{cfg.AGE_MAX} dışında")
    else:
        rep.notes.append("Yaş sütunu bulunamadı; (v) ve yaş ağırlıklandırması uygulanmadı.")

    # (vi) yinelenen kayıtlar (48 yanıt + varsa demografik sütunlar)
    demo = [c for c in ["age", "gender", "education", "country", "engnat", "hand"] if c in df.columns]
    drop(df.duplicated(subset=cfg.ALL_ITEMS + demo, keep="first"), "(vi) Yinelenen kayıt")

    rep.final = len(df)
    return df.reset_index(drop=True), rep
