"""Career scoring with the reference stand-in model (committed ESCO dataset).
Run from services/ai:  python -m unittest discover -s tests -t ."""

import unittest
from pathlib import Path

from app.matching.careers import FAMILIES, GAP_LIMIT, ReferenceModel, predict

DATA = Path(__file__).resolve().parents[3] / "datasets" / "processed"


class Reference(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = ReferenceModel(DATA)

    def test_every_family_has_a_profile(self):
        for fam in FAMILIES:
            profile = self.model.profile(fam)
            self.assertTrue(0 < len(profile) <= GAP_LIMIT, fam)
            shares = [s for _, s in profile]
            self.assertEqual(shares, sorted(shares, reverse=True), fam)

    def test_scores_are_0_to_1_for_all_15(self):
        scores = self.model.scores({"graphic design", "Adobe Illustrator"})
        self.assertEqual(set(scores), set(FAMILIES))
        self.assertTrue(all(0 <= v <= 1 for v in scores.values()))

    def test_no_skills_scores_zero(self):
        self.assertEqual(set(self.model.scores(set()).values()), {0.0})

    def test_a_family_profile_ranks_its_family_first(self):
        for fam in ("CF03", "CF09", "CF15"):
            skills = {s for s, _ in self.model.profile(fam)}
            self.assertEqual(predict(self.model, skills)["top"][0]["family_code"], fam)

    def test_predict_shape(self):
        out = predict(self.model, {"edit digital moving images"})
        self.assertEqual(len(out["top"]), 3)
        self.assertEqual(len({t["family_code"] for t in out["top"]}), 3)
        self.assertTrue(out["model_version"])


if __name__ == "__main__":
    unittest.main()
