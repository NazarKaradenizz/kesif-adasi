"""Model A: kısa madde dizisinden tam ölçek RIASEC profilini tahmin eden Random Forest.

Kullanım (kesif-adasi klasöründen):
    python -m ml.riasec.train                       # gerçek veriyle
    python -m ml.riasec.train --cv-sample 30000     # ızgara aramasını 30.000 kayıtlık alt örneklemle hızlandır
    python -m ml.riasec.train --synthetic 3000      # YALNIZCA TEST: sentetik veriyle
"""
from __future__ import annotations

import argparse
import json
import time
from datetime import datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from scipy.stats import binomtest, pearsonr
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import GridSearchCV, KFold, train_test_split

from . import config as cfg
from .data import clean, load_raw
from .features import (age_group_labels, dominant_type, sample_weights, scale_scores,
                       select_items, top_k_types)
from .synthetic import make_synthetic


# ---------------------------------------------------------------- yardımcılar
def rule_based(X: pd.DataFrame, items: list[str]) -> np.ndarray:
    """Karşılaştırma tabanı: her boyutun seçili maddelerinin ortalaması, 0-1 aralığına ölçekli."""
    out = []
    for d in cfg.DIMENSIONS:
        cols = [c for c in items if c.startswith(d)]
        out.append((X[cols].mean(axis=1) - cfg.LIKERT_MIN) / (cfg.LIKERT_MAX - cfg.LIKERT_MIN))
    return np.column_stack(out)


def break_ties(scores: np.ndarray, seed: int = cfg.RANDOM_SEED) -> np.ndarray:
    """Kural tabanlı puanlarda eşitlikler sık görülür; sıralamayı yanlı yapmamak için çok küçük rastgele gürültü."""
    return scores + np.random.default_rng(seed).uniform(0, 1e-6, scores.shape)


def evaluate(y_true: np.ndarray, y_pred: np.ndarray, age_groups: pd.Series | None) -> dict:
    true_dom = dominant_type(y_true)
    pred_top2 = top_k_types(y_pred, 2)
    top1 = pred_top2[:, 0] == true_dom
    top2 = (pred_top2 == true_dom[:, None]).any(axis=1)
    per_dim = {}
    for j, d in enumerate(cfg.DIMENSIONS):
        r = pearsonr(y_true[:, j], y_pred[:, j]).statistic if np.std(y_pred[:, j]) > 0 else float("nan")
        per_dim[d] = {"pearson_r": float(r), "mae": float(np.mean(np.abs(y_true[:, j] - y_pred[:, j])))}
    recalls = [top1[true_dom == k].mean() for k in range(len(cfg.DIMENSIONS)) if (true_dom == k).any()]
    res = {
        "n": int(len(y_true)),
        "top1_accuracy": float(top1.mean()),
        "top2_accuracy": float(top2.mean()),
        "balanced_accuracy": float(np.mean(recalls)),
        "per_type_accuracy": {cfg.DIMENSIONS[k]: float(top1[true_dom == k].mean())
                              for k in range(len(cfg.DIMENSIONS)) if (true_dom == k).any()},
        "mean_pearson_r": float(np.nanmean([v["pearson_r"] for v in per_dim.values()])),
        "mean_mae": float(np.mean([v["mae"] for v in per_dim.values()])),
        "per_dimension": per_dim,
        "_top1_vector": top1,
    }
    if age_groups is not None:
        res["by_age_group"] = {
            g: {"n": int(m.sum()), "top1_accuracy": float(top1[m].mean()), "top2_accuracy": float(top2[m].mean())}
            for g in age_groups.unique() if (m := (age_groups == g).to_numpy()).sum() > 0
        }
    return res


def mcnemar_exact(a_correct: np.ndarray, b_correct: np.ndarray) -> dict:
    b = int((a_correct & ~b_correct).sum())     # yalnız A doğru
    c = int((~a_correct & b_correct).sum())     # yalnız B doğru
    p = binomtest(min(b, c), b + c, 0.5).pvalue if b + c > 0 else 1.0
    return {"only_model_correct": b, "only_rule_correct": c, "p_value": float(p)}


def strip(d: dict) -> dict:
    return {k: v for k, v in d.items() if not k.startswith("_")}


# ---------------------------------------------------------------- ana akış
def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", type=Path, default=cfg.RIASEC_CSV)
    ap.add_argument("--synthetic", type=int, default=0, help="YALNIZCA TEST: n kayıtlık sentetik veri kullan")
    ap.add_argument("--cv-sample", type=int, default=0, help="Izgara aramasında kullanılacak en fazla kayıt (0 = tümü)")
    ap.add_argument("--per-dimension", type=int, default=cfg.SELECTED_PER_DIMENSION)
    ap.add_argument("--out-model", type=Path, default=cfg.MODELS_DIR / "model_a.joblib")
    ap.add_argument("--out-dir", type=Path, default=cfg.REPORTS_DIR)
    args = ap.parse_args(argv)
    t0 = time.time()

    raw = make_synthetic(args.synthetic) if args.synthetic else load_raw(args.data)
    source = f"SENTETİK ({args.synthetic} kayıt) - sonuçlar raporda kullanılamaz" if args.synthetic else str(args.data)
    df, crep = clean(raw)
    print(f"[1/5] Temizleme: {crep.initial} → {crep.final} kayıt")

    y = scale_scores(df).to_numpy()
    dom = dominant_type(y)
    has_age = "age" in df.columns
    idx = np.arange(len(df))
    tr, tmp = train_test_split(idx, test_size=cfg.SPLIT["val"] + cfg.SPLIT["test"], stratify=dom, random_state=cfg.RANDOM_SEED)
    va, te = train_test_split(tmp, test_size=cfg.SPLIT["test"] / (cfg.SPLIT["val"] + cfg.SPLIT["test"]),
                              stratify=dom[tmp], random_state=cfg.RANDOM_SEED)
    print(f"[2/5] Bölme: eğitim {len(tr)}, doğrulama {len(va)}, test {len(te)}")

    items = select_items(df.iloc[tr], args.per_dimension)
    X = df[items]
    age = df["age"] if has_age else None
    w_tr, winfo = sample_weights(age.iloc[tr] if has_age else None, dom[tr])
    print(f"[3/5] Seçilen maddeler: {', '.join(items)} | dengesizlik oranı {winfo['imbalance_ratio']}")

    cv_idx = tr
    if args.cv_sample and len(tr) > args.cv_sample:
        cv_idx = np.random.default_rng(cfg.RANDOM_SEED).choice(tr, args.cv_sample, replace=False)
    w_cv = sample_weights(age.iloc[cv_idx] if has_age else None, dom[cv_idx])[0]
    grid = GridSearchCV(RandomForestRegressor(random_state=cfg.RANDOM_SEED, n_jobs=-1), cfg.RF_PARAM_GRID,
                        cv=KFold(cfg.CV_FOLDS, shuffle=True, random_state=cfg.RANDOM_SEED),
                        scoring="neg_mean_absolute_error", n_jobs=1)
    grid.fit(X.iloc[cv_idx], y[cv_idx], sample_weight=w_cv)
    model = RandomForestRegressor(random_state=cfg.RANDOM_SEED, n_jobs=-1, **grid.best_params_)
    model.fit(X.iloc[tr], y[tr], sample_weight=w_tr)
    linear = LinearRegression().fit(X.iloc[tr], y[tr], sample_weight=w_tr)   # B planındaki daha basit model
    print(f"[4/5] En iyi parametreler: {grid.best_params_}")

    groups = age_group_labels(age) if has_age else None
    results = {}
    for name, part in [("val", va), ("test", te)]:
        g = groups.iloc[part].reset_index(drop=True) if has_age else None
        rf = evaluate(y[part], model.predict(X.iloc[part]), g)
        rb = evaluate(y[part], break_ties(rule_based(X.iloc[part], items)), g)
        lr = evaluate(y[part], linear.predict(X.iloc[part]), g)
        results[name] = {"random_forest": rf, "rule_based": rb, "linear_regression": lr,
                         "mcnemar_top1": mcnemar_exact(rf["_top1_vector"], rb["_top1_vector"])}

    t = results["test"]
    rf, rb = t["random_forest"], t["rule_based"]
    gain_pp = 100 * (rf["top1_accuracy"] - rb["top1_accuracy"])
    checks = {
        "top2_accuracy >= %.2f" % cfg.TARGETS["top2_accuracy"]: rf["top2_accuracy"] >= cfg.TARGETS["top2_accuracy"],
        "mean_pearson_r >= %.2f" % cfg.TARGETS["mean_pearson_r"]: rf["mean_pearson_r"] >= cfg.TARGETS["mean_pearson_r"],
        "mean_mae <= %.2f" % cfg.TARGETS["mean_mae"]: rf["mean_mae"] <= cfg.TARGETS["mean_mae"],
        "kural tabanlıya göre >= %.0f yp (top1)" % cfg.TARGETS["min_gain_over_rule_pp"]: gain_pp >= cfg.TARGETS["min_gain_over_rule_pp"],
        "McNemar p < 0.05": t["mcnemar_top1"]["p_value"] < 0.05,
    }
    if has_age and "18 yaş altı" in rf.get("by_age_group", {}):
        gap = 100 * (rf["top1_accuracy"] - rf["by_age_group"]["18 yaş altı"]["top1_accuracy"])
        checks[f"18 yaş altı farkı <= {cfg.UNDER18_MAX_GAP_PP:.0f} yp"] = gap <= cfg.UNDER18_MAX_GAP_PP

    importances = dict(sorted(zip(items, model.feature_importances_.round(4).tolist()), key=lambda kv: -kv[1]))
    meta = {
        "version": "model_a-" + datetime.now().strftime("%Y%m%d-%H%M"),
        "source": source,
        "items": items,
        "dimensions": cfg.DIMENSIONS,
        "best_params": grid.best_params_,
        "weights": winfo,
        "cleaning": {"initial": crep.initial, "removed": crep.removed, "final": crep.final, "notes": crep.notes},
        "split_sizes": {"train": len(tr), "val": len(va), "test": len(te)},
    }
    args.out_model.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, **meta}, args.out_model, compress=3)

    args.out_dir.mkdir(parents=True, exist_ok=True)
    out_json = {**meta, "feature_importances": importances, "checks": checks,
                "results": {k: {m: (strip(v) if isinstance(v, dict) and "n" in v else v) for m, v in r.items()}
                            for k, r in results.items()}}
    (args.out_dir / "model_a_metrics.json").write_text(json.dumps(out_json, ensure_ascii=False, indent=2), encoding="utf-8")
    (args.out_dir / "model_a_report.md").write_text(render_report(meta, crep, results, checks, gain_pp, importances), encoding="utf-8")
    print(f"[5/5] Test: top1 {rf['top1_accuracy']:.3f} (kural {rb['top1_accuracy']:.3f}), top2 {rf['top2_accuracy']:.3f}, "
          f"r {rf['mean_pearson_r']:.3f}, MAE {rf['mean_mae']:.3f} | {time.time() - t0:.0f} sn")
    for k, ok in checks.items():
        print(f"      {'✔' if ok else '✘'} {k}")
    print(f"Model: {args.out_model}\nRapor: {args.out_dir / 'model_a_report.md'}")
    return out_json


def pct(x): return f"%{100 * x:.1f}".replace(".", ",")
def num(x, d=3): return f"{x:.{d}f}".replace(".", ",")


def render_report(meta, crep, results, checks, gain_pp, importances) -> str:
    t = results["test"]; rf = t["random_forest"]; rb = t["rule_based"]; lr = t["linear_regression"]
    L = [f"# Model A değerlendirme raporu", "", f"- Sürüm: `{meta['version']}`", f"- Veri: {meta['source']}",
         f"- Seçilen maddeler ({len(meta['items'])}): {', '.join(meta['items'])}",
         f"- En iyi parametreler: `{meta['best_params']}`",
         f"- Bölme: eğitim {meta['split_sizes']['train']}, doğrulama {meta['split_sizes']['val']}, test {meta['split_sizes']['test']}",
         f"- Dengesizlik oranı: {meta['weights']['imbalance_ratio']} (sınıf ağırlıklandırma: {'evet' if meta['weights']['class_weighting'] else 'hayır'})",
         "", "## Veri temizleme", "", crep.as_markdown(), "",
         "## Test kümesi sonuçları", "", "| Ölçüt | Random Forest | Kural tabanlı | Doğrusal regresyon |", "|---|---:|---:|---:|",
         f"| Baskın tip doğruluğu (ilk 1) | {pct(rf['top1_accuracy'])} | {pct(rb['top1_accuracy'])} | {pct(lr['top1_accuracy'])} |",
         f"| Baskın tip ilk iki tahminde | {pct(rf['top2_accuracy'])} | {pct(rb['top2_accuracy'])} | {pct(lr['top2_accuracy'])} |",
         f"| Dengeli doğruluk | {pct(rf['balanced_accuracy'])} | {pct(rb['balanced_accuracy'])} | {pct(lr['balanced_accuracy'])} |",
         f"| Ortalama Pearson r | {num(rf['mean_pearson_r'])} | {num(rb['mean_pearson_r'])} | {num(lr['mean_pearson_r'])} |",
         f"| Ortalama mutlak hata (0-1) | {num(rf['mean_mae'])} | {num(rb['mean_mae'])} | {num(lr['mean_mae'])} |", "",
         f"McNemar (ilk 1 doğruluğu): yalnız model doğru {t['mcnemar_top1']['only_model_correct']}, "
         f"yalnız kural doğru {t['mcnemar_top1']['only_rule_correct']}, p = {t['mcnemar_top1']['p_value']:.4g}. "
         f"Fark: {num(gain_pp, 1)} yüzde puan.", "", "### Boyut bazında", "", "| Boyut | r | MAE |", "|---|---:|---:|"]
    L += [f"| {cfg.DIMENSION_NAMES_TR[d]} ({d}) | {num(v['pearson_r'])} | {num(v['mae'])} |" for d, v in rf["per_dimension"].items()]
    if "by_age_group" in rf:
        L += ["", "### Yaş gruplarına göre", "", "| Yaş grubu | n | İlk 1 | İlk 2 |", "|---|---:|---:|---:|"]
        L += [f"| {g} | {v['n']} | {pct(v['top1_accuracy'])} | {pct(v['top2_accuracy'])} |" for g, v in rf["by_age_group"].items()]
    L += ["", "## Hedeflere göre durum", ""] + [f"- {'✔' if ok else '✘'} {k}" for k, ok in checks.items()]
    L += ["", "## Madde önemleri", "", "| Madde | Önem |", "|---|---:|"] + [f"| {k} | {num(v, 4)} |" for k, v in importances.items()]
    return "\n".join(L) + "\n"


if __name__ == "__main__":
    main()
