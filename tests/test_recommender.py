import json

import numpy as np

from backend.app.services.recommender import Occupation, diversity, recommend
from ml.occupations.build import build

# YALNIZCA TEST: gerçek meslek değerleri değildir
TOY = [Occupation(f"m{i}", f"Meslek {i}", "", np.array(v, dtype=float)) for i, v in enumerate([
    [0.9, 0.5, 0.1, 0.2, 0.3, 0.4], [0.85, 0.55, 0.15, 0.2, 0.3, 0.35], [0.8, 0.6, 0.1, 0.25, 0.3, 0.4],
    [0.2, 0.9, 0.3, 0.2, 0.1, 0.3], [0.1, 0.2, 0.9, 0.4, 0.3, 0.1], [0.2, 0.2, 0.4, 0.9, 0.5, 0.2],
    [0.2, 0.3, 0.2, 0.5, 0.9, 0.4], [0.3, 0.4, 0.1, 0.2, 0.4, 0.9]])]
CHILD = np.array([0.9, 0.6, 0.2, 0.2, 0.3, 0.4])


def test_pure_relevance_ranks_most_similar_first():
    recs = recommend(CHILD, TOY, k=3, lam=1.0)
    assert recs[0]["id"] in {"m0", "m1", "m2"}
    assert [r["relevance"] for r in recs] == sorted([r["relevance"] for r in recs], reverse=True)


def test_mmr_increases_diversity():
    assert diversity(recommend(CHILD, TOY, k=5, lam=0.3)) > diversity(recommend(CHILD, TOY, k=5, lam=1.0))


def test_reasons_point_to_child_strengths():
    rec = recommend(CHILD, TOY, k=1, lam=1.0)[0]
    assert rec["reason_dimensions"][0] == "R"
    assert "gerçekçi" in rec["reason_tr"]


def test_build_occupations(tmp_path):
    rows = ["O*NET-SOC Code\tElement ID\tElement Name\tScale ID\tData Value"]
    for name, v in zip(["Realistic", "Investigative", "Artistic", "Social", "Enterprising", "Conventional"], [7, 4, 1, 2, 3, 5]):
        rows.append(f"11-1111.00\tx\t{name}\tOI\t{v}")
        rows.append(f"11-1111.00\tx\t{name}\tIH\t1")
    (tmp_path / "Interests.txt").write_text("\n".join(rows), encoding="utf-8")
    (tmp_path / "map.csv").write_text("id,name_tr,onet_code\na,Test meslek,11-1111.00\nb,Yok,99-9999.00\n", encoding="utf-8")
    s = build(tmp_path / "Interests.txt", tmp_path / "map.csv", tmp_path / "o.json")
    out = json.loads((tmp_path / "o.json").read_text(encoding="utf-8"))
    assert s["written"] == 1 and len(s["missing"]) == 1
    assert out[0]["riasec"]["R"] == 1.0 and out[0]["riasec"]["A"] == 0.0
