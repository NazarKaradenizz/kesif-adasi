"""data/occupations_tr.csv listesindeki meslekler için O*NET'ten RIASEC profillerini alır.

Girdi : data/raw/onet/Interests.txt veya Interests.csv   (O*NET veritabanının Text ya da CSV sürümünden)
        data/occupations_tr.csv       (Türkçe meslek adı ↔ O*NET-SOC kodu)
Çıktı : data/occupations.json

Kullanım (kesif-adasi klasöründen):
    python -m ml.occupations.build
"""
from __future__ import annotations

import argparse
import json
from collections import Counter
from pathlib import Path

import pandas as pd

from ml.riasec import config as cfg

ONET_DIR = cfg.DATA_RAW / "onet"
INTERESTS = next((ONET_DIR / n for n in ("Interests.txt", "Interests.csv") if (ONET_DIR / n).exists()),
                 ONET_DIR / "Interests.txt")
MAPPING = cfg.ROOT / "data" / "occupations_tr.csv"
OUT = cfg.ROOT / "data" / "occupations.json"
ELEMENTS = {"Realistic": "R", "Investigative": "I", "Artistic": "A", "Social": "S", "Enterprising": "E", "Conventional": "C"}


def build(interests: Path = INTERESTS, mapping: Path = MAPPING, out: Path = OUT) -> dict:
    if not interests.exists():
        raise FileNotFoundError(f"{interests} bulunamadı. README'deki 'Veriyi indirme' adımına bakın.")
    df = pd.read_csv(interests, sep=None, engine="python")      # sekme veya virgül: otomatik
    df.columns = [c.strip() for c in df.columns]
    df = df[(df["Scale ID"] == "OI") & (df["Element Name"].isin(ELEMENTS))]
    table = df.pivot_table(index="O*NET-SOC Code", columns="Element Name", values="Data Value")
    occ = pd.read_csv(mapping, dtype=str)

    records, missing = [], []
    for _, row in occ.iterrows():
        if row["onet_code"] not in table.index:
            missing.append(f"{row['name_tr']} ({row['onet_code']})")
            continue
        vals = table.loc[row["onet_code"]]
        riasec = {ELEMENTS[e]: round((float(vals[e]) - 1) / 6, 4) for e in ELEMENTS}   # 1-7 → 0-1
        records.append({"id": row["id"], "name_tr": row["name_tr"], "onet_code": row["onet_code"], "riasec": riasec})

    out.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    dom = Counter(max(r["riasec"], key=r["riasec"].get) for r in records)
    summary = {"written": len(records), "missing": missing,
               "dominant_type_counts": {d: dom.get(d, 0) for d in cfg.DIMENSIONS}}
    print(f"{len(records)} meslek yazıldı → {out}")
    if missing:
        print("UYARI - O*NET'te bulunamayan kodlar (occupations_tr.csv'de düzeltin):\n  " + "\n  ".join(missing))
    print("Baskın tip dağılımı:", summary["dominant_type_counts"])
    weak = [d for d, n in summary["dominant_type_counts"].items() if n < 3]
    if weak:
        print(f"UYARI - Hedef 1: her boyuttan en az 3 meslek olmalı; eksik: {', '.join(weak)}")
    return summary


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--interests", type=Path, default=INTERESTS)
    ap.add_argument("--mapping", type=Path, default=MAPPING)
    ap.add_argument("--out", type=Path, default=OUT)
    a = ap.parse_args()
    build(a.interests, a.mapping, a.out)
