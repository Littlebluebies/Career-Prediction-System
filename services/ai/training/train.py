"""Phase 6: train and compare the career-family models offline (RESUME_ONLY_DESIGN.md §5).

Input  — one CSV row per job posting (built in Phase 3 from FINAL labels and
         extracted skills):
             posting_ref, skills, labels
             JP-0001, "HTML|CSS|React", "CF10"
             JP-0002, "Figma|design user interface", "CF11|CF10"
Steps  — skills -> 0/1 matrix X, labels -> 0/1 matrix Y (CF01..CF15)
         -> iterative stratification 80/20 (Sechidis et al., 2011)
         -> 8 Binary Relevance models + Cosine Similarity baseline
         -> micro/macro P, R, F1 and Hamming Loss on the test set
         -> best Macro F1 is kept for the web system
Output — <out>/model.joblib, skill_vocab.json, cf_skill_profile.json,
         metadata.json, model_comparison.csv

Run from services/ai:
    python -m training.train --data <training.csv> --out <dir> [--seed 42]
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
from datetime import date
from pathlib import Path

import joblib
import numpy as np
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, hamming_loss, precision_score, recall_score
from sklearn.multiclass import OneVsRestClassifier
from sklearn.naive_bayes import BernoulliNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

FAMILIES = [f"CF{i:02d}" for i in range(1, 16)]
TEST_SIZE = 0.2
MIN_TRAIN_POSITIVES = 5
PROFILE_MIN_SHARE = 0.2  # a skill joins a family's profile when >= 20% of its postings ask for it


# ---------------------------------------------------------------- data
def load(path: Path) -> tuple[list[str], np.ndarray, np.ndarray, list[str]]:
    """refs, X (postings x skills), Y (postings x 15), skill vocabulary."""
    with path.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        raise SystemExit(f"{path}: no rows")
    split = lambda s: [x.strip() for x in s.split("|") if x.strip()]  # noqa: E731
    vocab = sorted({s for r in rows for s in split(r["skills"])})
    col = {s: i for i, s in enumerate(vocab)}
    X = np.zeros((len(rows), len(vocab)), dtype=np.uint8)
    Y = np.zeros((len(rows), len(FAMILIES)), dtype=np.uint8)
    for i, r in enumerate(rows):
        for s in split(r["skills"]):
            X[i, col[s]] = 1
        labels = split(r["labels"])
        unknown = set(labels) - set(FAMILIES)
        if not labels or unknown:
            raise SystemExit(f"{r['posting_ref']}: labels must be 1+ of CF01-CF15, got {r['labels']!r}")
        for c in labels:
            Y[i, FAMILIES.index(c)] = 1
    return [r["posting_ref"] for r in rows], X, Y, vocab


def iterative_split(Y: np.ndarray, test_size: float, seed: int) -> tuple[np.ndarray, np.ndarray]:
    """Iterative stratification for multi-label data (Sechidis et al., 2011).

    Repeatedly takes the label with the fewest remaining examples and hands each
    of its postings to the subset that still needs that label most, so every
    career family keeps about the same share in train and test.
    ponytail: own ~25 lines instead of scikit-multilearn (unmaintained since 2018).
    """
    rng = np.random.default_rng(seed)
    n = len(Y)
    ratios = np.array([1 - test_size, test_size])
    need = np.outer(ratios, Y.sum(axis=0)).astype(float)  # [subset, label]
    left = ratios * n                                      # postings each subset still takes
    subset = np.full(n, -1)
    remaining = np.ones(n, dtype=bool)
    while remaining.any():
        counts = Y[remaining].sum(axis=0)
        if counts.sum() == 0:  # postings without labels (not expected): fill by size
            for i in rng.permutation(np.flatnonzero(remaining)):
                s = int(np.argmax(left)); subset[i] = s; left[s] -= 1
            break
        label = int(np.argmin(np.where(counts > 0, counts, np.inf)))
        for i in rng.permutation(np.flatnonzero(remaining & (Y[:, label] == 1))):
            best = np.flatnonzero(need[:, label] == need[:, label].max())
            if len(best) > 1:
                best = best[left[best] == left[best].max()]
            s = int(rng.choice(best))
            subset[i] = s
            remaining[i] = False
            need[s] -= Y[i]
            left[s] -= 1
    return np.flatnonzero(subset == 0), np.flatnonzero(subset == 1)


# ---------------------------------------------------------------- models
def models(seed: int) -> dict:
    """The 8 models of the thesis, all as Binary Relevance (one classifier per family)."""
    br = lambda m: OneVsRestClassifier(m)  # noqa: E731
    found = {
        "Logistic Regression": br(LogisticRegression(max_iter=2000, random_state=seed)),
        "Naive Bayes": br(BernoulliNB()),  # features are 0/1
        "KNN": br(KNeighborsClassifier(n_neighbors=5)),
        # calibrated so the web system can rank families by a 0-1 score (SVC probability= is deprecated)
        "SVM": br(CalibratedClassifierCV(SVC(kernel="linear", random_state=seed), ensemble=False)),
        "Decision Tree": br(DecisionTreeClassifier(random_state=seed)),
        "Random Forest": br(RandomForestClassifier(n_estimators=300, random_state=seed)),
        "MLP": br(MLPClassifier(hidden_layer_sizes=(128,), max_iter=500, random_state=seed)),
    }
    try:
        from xgboost import XGBClassifier
        found["XGBoost"] = br(XGBClassifier(n_estimators=300, eval_metric="logloss", random_state=seed))
    except ImportError:  # only on a machine without requirements-train.txt installed
        print("WARNING: xgboost not installed, XGBoost skipped")
    return found


class CosineBaseline:
    """Baseline: cosine similarity between a posting and each family's mean skill vector.
    Predicts the k most similar families, k = average number of labels per training posting."""

    def fit(self, X, Y):
        self.centroids = np.vstack([X[Y[:, j] == 1].mean(axis=0) if Y[:, j].any() else np.zeros(X.shape[1])
                                    for j in range(Y.shape[1])])
        self.k = max(1, int(round(Y.sum(axis=1).mean())))
        return self

    def scores(self, X):
        X = np.asarray(X, dtype=float)
        norm = np.linalg.norm(X, axis=1, keepdims=True) * np.linalg.norm(self.centroids, axis=1)
        return np.divide(X @ self.centroids.T, norm, out=np.zeros((len(X), len(self.centroids))),
                         where=norm > 0)

    def predict(self, X):
        top = np.argsort(-self.scores(X), axis=1)[:, : self.k]
        P = np.zeros((len(X), self.centroids.shape[0]), dtype=np.uint8)
        np.put_along_axis(P, top, 1, axis=1)
        return P


def metrics(Y_true, Y_pred) -> dict:
    m = {}
    for avg in ("micro", "macro"):
        m[f"{avg}_precision"] = precision_score(Y_true, Y_pred, average=avg, zero_division=0)
        m[f"{avg}_recall"] = recall_score(Y_true, Y_pred, average=avg, zero_division=0)
        m[f"{avg}_f1"] = f1_score(Y_true, Y_pred, average=avg, zero_division=0)
    m["hamming_loss"] = hamming_loss(Y_true, Y_pred)
    return {k: round(float(v), 4) for k, v in m.items()}


def skill_profiles(X, Y, vocab) -> dict:
    """Per family: skills asked for by >= PROFILE_MIN_SHARE of its training postings, most frequent first."""
    out = {}
    for j, fam in enumerate(FAMILIES):
        rows = X[Y[:, j] == 1]
        if not len(rows):
            out[fam] = {"postings": 0, "skills": []}
            continue
        share = rows.mean(axis=0)
        keep = [i for i in np.argsort(-share, kind="stable") if share[i] >= PROFILE_MIN_SHARE]
        out[fam] = {"postings": int(len(rows)),
                    "skills": [{"skill": vocab[i], "share": round(float(share[i]), 4)} for i in keep]}
    return out


# ---------------------------------------------------------------- main
def train(data: Path, out: Path, seed: int = 42) -> dict:
    refs, X, Y, vocab = load(data)
    tr, te = iterative_split(Y, TEST_SIZE, seed)
    # A family is trained only with enough positives in train (the calibrated SVM splits
    # them into 5 folds) and at least one in test; the others score 0 when deployed.
    keep = [j for j in range(15) if Y[tr, j].sum() >= MIN_TRAIN_POSITIVES and Y[te, j].sum() >= 1]
    families = [FAMILIES[j] for j in keep]
    untrained = [f for f in FAMILIES if f not in families]
    if untrained:
        print(f"WARNING: not trained (too few postings): {untrained} (collect more postings)")
    Yk = Y[:, keep]

    results = []
    fitted = {}
    for name, model in models(seed).items():
        model.fit(X[tr], Yk[tr])
        fitted[name] = model
        results.append({"model": name, **metrics(Yk[te], model.predict(X[te]))})
    baseline = CosineBaseline().fit(X[tr], Yk[tr])
    results.append({"model": "Cosine Similarity (baseline)", **metrics(Yk[te], baseline.predict(X[te]))})

    best = max((r for r in results if r["model"] in fitted), key=lambda r: r["macro_f1"])

    out.mkdir(parents=True, exist_ok=True)
    with (out / "model_comparison.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(results[0]), lineterminator="\n")
        w.writeheader()
        w.writerows(sorted(results, key=lambda r: -r["macro_f1"]))
    joblib.dump(fitted[best["model"]], out / "model.joblib")
    dump = lambda name, obj: (out / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n",  # noqa: E731
                                                     encoding="utf-8")
    dump("skill_vocab.json", vocab)
    dump("cf_skill_profile.json", skill_profiles(X[tr], Y[tr], vocab))
    meta = {
        "model": best["model"], "trained_on": date.today().isoformat(), "seed": seed,
        "data_file": data.name, "data_sha256": hashlib.sha256(data.read_bytes()).hexdigest(),
        "postings": len(refs), "train": len(tr), "test": len(te), "skills": len(vocab),
        "families": families, "untrained_families": untrained, "test_metrics": {k: v for k, v in best.items() if k != "model"},
        "test_refs": sorted(refs[i] for i in te),
    }
    dump("metadata.json", meta)
    return {"best": best, "results": results}


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--data", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--seed", type=int, default=42)
    a = p.parse_args()
    r = train(a.data, a.out, a.seed)
    for row in sorted(r["results"], key=lambda r: -r["macro_f1"]):
        print(f"  {row['model']:<30} macro F1 {row['macro_f1']:.4f}  micro F1 {row['micro_f1']:.4f}"
              f"  Hamming {row['hamming_loss']:.4f}")
    print(f"Best: {r['best']['model']} -> {a.out}")


if __name__ == "__main__":
    main()
