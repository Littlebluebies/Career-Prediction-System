"""Phase 6 training pipeline on synthetic postings (no real data in tests).
Needs requirements-train.txt.  Run from services/ai:  python -m unittest discover -s tests -t ."""

import csv
import json
import random
import tempfile
import unittest
from pathlib import Path

import numpy as np

from training.train import FAMILIES, CosineBaseline, iterative_split, load, train


def synthetic(path: Path, n=450, seed=0, families=FAMILIES):
    """Each family has 6 signature skills; postings take 3-5 of them plus noise;
    1 in 5 postings has a second family."""
    rng = random.Random(seed)
    sig = {f: [f"{f}-skill{k}" for k in range(6)] for f in FAMILIES}
    noise = [f"common{k}" for k in range(20)]
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["posting_ref", "skills", "labels"])
        for i in range(n):
            fams = [families[i % len(families)]] + ([rng.choice(families)] if rng.random() < 0.2 else [])
            fams = sorted(set(fams))
            skills = {s for fam in fams for s in rng.sample(sig[fam], rng.randint(3, 5))}
            skills |= set(rng.sample(noise, 3))
            w.writerow([f"JP-{i:04d}", "|".join(sorted(skills)), "|".join(fams)])


class Split(unittest.TestCase):
    def test_every_family_keeps_about_20_percent_in_test(self):
        rng = np.random.default_rng(1)
        Y = (rng.random((500, 15)) < 0.12).astype(int)
        Y[np.arange(500), rng.integers(0, 15, 500)] = 1
        tr, te = iterative_split(Y, 0.2, seed=7)
        self.assertEqual(len(set(tr) | set(te)), 500)
        self.assertFalse(set(tr) & set(te))
        self.assertAlmostEqual(len(te) / 500, 0.2, delta=0.02)
        share = Y[te].sum(axis=0) / Y.sum(axis=0)
        self.assertTrue(np.all(np.abs(share - 0.2) < 0.05), share)

    def test_same_seed_same_split(self):
        Y = (np.random.default_rng(2).random((100, 15)) < 0.2).astype(int)
        a, b = iterative_split(Y, 0.2, 3), iterative_split(Y, 0.2, 3)
        self.assertTrue(np.array_equal(a[1], b[1]))


class Cosine(unittest.TestCase):
    def test_predicts_the_closest_family(self):
        X = np.array([[1, 0], [1, 0], [0, 1]])
        Y = np.array([[1, 0], [1, 0], [0, 1]])
        self.assertEqual(CosineBaseline().fit(X, Y).predict(np.array([[0, 1]])).tolist(), [[0, 1]])


class EndToEnd(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp())
        synthetic(cls.tmp / "train.csv")
        cls.result = train(cls.tmp / "train.csv", cls.tmp / "out", seed=42)

    def test_compares_all_models_and_the_baseline(self):
        names = {r["model"] for r in self.result["results"]}
        self.assertIn("Cosine Similarity (baseline)", names)
        self.assertGreaterEqual(len(names), 8)  # 7 + baseline without xgboost, 9 with it
        for r in self.result["results"]:
            for k, v in r.items():
                if k != "model":
                    self.assertTrue(0 <= v <= 1, (r["model"], k, v))

    def test_best_model_learns_the_easy_synthetic_task(self):
        self.assertGreater(self.result["best"]["macro_f1"], 0.8)

    def test_artifacts(self):
        out = self.tmp / "out"
        for name in ("model.joblib", "skill_vocab.json", "cf_skill_profile.json",
                     "metadata.json", "model_comparison.csv"):
            self.assertTrue((out / name).is_file(), name)
        profile = json.loads((out / "cf_skill_profile.json").read_text(encoding="utf-8"))
        self.assertEqual(set(profile), set(FAMILIES))
        cf10 = {s["skill"] for s in profile["CF10"]["skills"]}
        self.assertTrue({f"CF10-skill{k}" for k in range(6)} <= cf10)
        meta = json.loads((out / "metadata.json").read_text(encoding="utf-8"))
        self.assertEqual(meta["train"] + meta["test"], meta["postings"])

    def test_rejects_unknown_labels(self):
        bad = self.tmp / "bad.csv"
        bad.write_text("posting_ref,skills,labels\nJP-1,a|b,CF99\n", encoding="utf-8")
        with self.assertRaises(SystemExit):
            load(bad)


class RareFamilies(unittest.TestCase):
    """Families with too few postings are left out of training instead of crashing it."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp())
        data = cls.tmp / "train.csv"
        synthetic(data, n=300, families=FAMILIES[:10])  # CF11-CF15 have no postings
        with data.open("a", encoding="utf-8", newline="") as f:
            csv.writer(f).writerow(["JP-9999", "CF15-skill0|CF15-skill1", "CF15"])  # 1 posting only
        cls.result = train(data, cls.tmp / "out", seed=42)
        cls.meta = json.loads((cls.tmp / "out" / "metadata.json").read_text(encoding="utf-8"))

    def test_trains_only_families_with_enough_postings(self):
        self.assertEqual(self.meta["families"], FAMILIES[:10])
        self.assertEqual(self.meta["untrained_families"], FAMILIES[10:])

    def test_deployed_model_scores_untrained_families_zero(self):
        from app.matching.careers import TrainedModel

        scores = TrainedModel(self.tmp / "out").scores({"CF01-skill0", "CF01-skill1", "CF01-skill2"})
        self.assertEqual(set(scores), set(FAMILIES))
        self.assertEqual(max(scores, key=scores.get), "CF01")
        self.assertTrue(all(scores[f] == 0.0 for f in FAMILIES[10:]))


if __name__ == "__main__":
    unittest.main()
