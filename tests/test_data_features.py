import numpy as np

from ml.riasec import config as cfg
from ml.riasec.data import _longest_run, clean
from ml.riasec.features import ipsative, sample_weights, scale_scores, select_items
from ml.riasec.synthetic import make_synthetic


def test_longest_run():
    assert _longest_run(np.array([1, 2, 2, 2, 3])) == 3
    assert _longest_run(np.array([4])) == 1


def test_clean_removes_each_kind_of_bad_record():
    df, rep = clean(make_synthetic(1000, bad_fraction=0.1))
    for key in ["(i)", "(ii)", "(iv)", "(v)", "(vi)"]:
        assert next(v for k, v in rep.removed.items() if k.startswith(key)) > 0, key
    assert rep.final == len(df) == rep.initial - sum(rep.removed.values())
    items = df[cfg.ALL_ITEMS]
    assert items.min().min() >= 1 and items.max().max() <= 5
    assert not df.duplicated(subset=cfg.ALL_ITEMS + ["age", "gender"]).any()


def test_scale_scores_range():
    df, _ = clean(make_synthetic(300))
    s = scale_scores(df)
    assert list(s.columns) == cfg.DIMENSIONS
    assert s.min().min() >= 0 and s.max().max() <= 1


def test_ipsative_rows_centered():
    z = ipsative(np.array([[0.1, 0.5, 0.9, 0.3, 0.3, 0.2], [0.5] * 6]))
    assert np.allclose(z.mean(axis=1), 0)
    assert np.allclose(z[1], 0)          # düz profilde sıfıra bölme yok


def test_select_items_three_per_dimension():
    df, _ = clean(make_synthetic(500))
    items = select_items(df, 3)
    assert len(items) == 18
    assert all(sum(i.startswith(d) for i in items) == 3 for d in cfg.DIMENSIONS)


def test_class_weighting_only_when_imbalanced():
    balanced = np.repeat(np.arange(6), 10)
    _, info = sample_weights(None, balanced)
    assert not info["class_weighting"]
    imbalanced = np.array([0] * 40 + [1] * 10 + [2, 3, 4, 5] * 3)
    w, info = sample_weights(None, imbalanced)
    assert info["class_weighting"] and w[imbalanced == 2].mean() > w[imbalanced == 0].mean()
