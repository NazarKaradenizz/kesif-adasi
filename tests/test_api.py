import numpy as np
from fastapi.testclient import TestClient

import backend.app.main as main
from backend.app.services.profile import ProfileService
from ml.riasec.train import main as train_main
from tests.test_recommender import TOY


def test_end_to_end(tmp_path):
    model = tmp_path / "model_a.joblib"
    out = train_main(["--synthetic", "1500", "--out-model", str(model), "--out-dir", str(tmp_path)])
    assert (tmp_path / "model_a_report.md").exists()
    assert "random_forest" in out["results"]["test"]

    main.profile_service = ProfileService(model)
    main.occupations = TOY
    c = TestClient(main.app)
    assert c.get("/api/health").json()["model_loaded"] is True
    items = c.get("/api/model/items").json()["items"]
    answers = {i: (5 if i.startswith("R") else 2) for i in items}
    p = c.post("/api/profile", json={"answers": answers}).json()
    assert p["top_types"][0] == "R"
    r = c.post("/api/recommend", json={"answers": answers, "k": 4}).json()
    assert len(r["recommendations"]) == 4 and r["diversity"] >= 1
    assert c.post("/api/profile", json={"answers": {}}).status_code == 422
    bad = dict(answers); bad[items[0]] = 9
    assert c.post("/api/profile", json={"answers": bad}).status_code == 422


def test_performance_adjustment_moves_score(tmp_path):
    model = tmp_path / "m.joblib"
    train_main(["--synthetic", "800", "--out-model", str(model), "--out-dir", str(tmp_path)])
    svc = ProfileService(model)
    answers = {i: 3 for i in svc.items}
    base = svc.predict(answers)["scores"]["I"]
    up = svc.predict(answers, {"I": 1.0})["scores"]["I"]
    assert up > base and np.isclose(up, 0.8 * base + 0.2, atol=1e-3)
