"""Career-family scoring and skill profiles for the web system (RESUME_ONLY_DESIGN.md §5–6).

Two sources, same interface (`scores`, `profile`, `version`):

- TrainedModel: the Phase 6 output folder (model.joblib, skill_vocab.json,
  cf_skill_profile.json, metadata.json), used when MODEL_DIR is set.
- ReferenceModel: a stand-in until the job-posting model exists. Each family's
  skill profile comes from its ESCO occupations (share of the family's
  occupations that list the skill as essential); the score is the cosine
  similarity between the user's skills and that profile.
  ponytail: stand-in only; swap by setting MODEL_DIR once Phase 3 + 6 are done.
"""

from __future__ import annotations

import csv
import json
import math
from collections import defaultdict
from pathlib import Path

FAMILIES = [f"CF{i:02d}" for i in range(1, 16)]
GAP_LIMIT = 15  # skills shown per family on the Skill Gap page


def _rows(path: Path) -> list[dict]:
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


class ReferenceModel:
    def __init__(self, dataset_dir: Path):
        family_of = {r["occupation_name"]: r["career_family_code"]
                     for r in _rows(dataset_dir / "occupation" / "occupation.csv")}
        occupations = defaultdict(set)
        skills = defaultdict(lambda: defaultdict(int))
        for r in _rows(dataset_dir / "occupation_skill" / "occupation_skill.csv"):
            if r["relation_type"] != "essential":
                continue
            fam = family_of[r["occupation_name"]]
            occupations[fam].add(r["occupation_name"])
            skills[fam][r["skill_name"]] += 1
        self._profile = {
            fam: sorted(((s, n / len(occupations[fam])) for s, n in skills[fam].items()),
                        key=lambda x: (-x[1], x[0]))
            for fam in FAMILIES
        }
        self.version = "reference-esco-cosine-2026.02"

    def scores(self, user_skills: set[str]) -> dict[str, float]:
        out = {}
        for fam, profile in self._profile.items():
            dot = sum(share for s, share in profile if s in user_skills)
            norm = math.sqrt(len(user_skills)) * math.sqrt(sum(share * share for _, share in profile))
            out[fam] = round(dot / norm, 4) if norm else 0.0
        return out

    def profile(self, family: str) -> list[tuple[str, float]]:
        return self._profile[family][:GAP_LIMIT]


class TrainedModel:
    def __init__(self, model_dir: Path):
        import joblib  # only needed when a trained model is deployed

        self._model = joblib.load(model_dir / "model.joblib")
        self._vocab = {s: i for i, s in enumerate(json.loads((model_dir / "skill_vocab.json").read_text("utf-8")))}
        raw = json.loads((model_dir / "cf_skill_profile.json").read_text("utf-8"))
        self._profile = {fam: [(x["skill"], x["share"]) for x in raw[fam]["skills"]] for fam in FAMILIES}
        meta = json.loads((model_dir / "metadata.json").read_text("utf-8"))
        self.version = f"{meta['model']} {meta['trained_on']}"
        self._families = meta.get("families", FAMILIES)  # trained families, in model output order

    def scores(self, user_skills: set[str]) -> dict[str, float]:
        x = [[0] * len(self._vocab)]
        for s in user_skills:
            if s in self._vocab:
                x[0][self._vocab[s]] = 1
        proba = dict(zip(self._families, self._model.predict_proba(x)[0]))
        return {fam: round(float(proba.get(fam, 0.0)), 4) for fam in FAMILIES}  # untrained -> 0

    def profile(self, family: str) -> list[tuple[str, float]]:
        return self._profile[family][:GAP_LIMIT]


def predict(model, user_skills: set[str], top: int = 3) -> dict:
    """Top families with their score and skill profile; the caller marks each
    profile skill as identified or not (Express owns that rule and storage)."""
    scores = model.scores(user_skills)
    ranked = sorted(FAMILIES, key=lambda f: (-scores[f], f))[:top]
    return {
        "model_version": model.version,
        "scores": scores,
        "top": [{"family_code": f, "score": scores[f],
                 "profile": [{"skill": s, "share": round(share, 4)} for s, share in model.profile(f)]}
                for f in ranked],
    }
