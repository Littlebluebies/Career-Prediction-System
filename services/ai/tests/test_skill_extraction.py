"""Skill extraction: proposed method vs Exact Match baseline (ADR 0013 §4).
Run from services/ai:  python -m unittest discover -s tests"""

import unittest
from pathlib import Path

from app.extractors.skills import Extractor, build_extractors, count_sections, normalize

TERMS = {
    "web design": "web design", "design": "design", "JavaScript": "JavaScript",
    "JS": "JavaScript", "Node.js": "Node.js", "C++": "C++", "public relations": "public relations",
    "PR": "public relations", "ตัดต่อวิดีโอ": "video editing", "Adobe Photoshop": "Adobe Photoshop",
}
CANONICAL = {v: v for v in set(TERMS.values())}


class Normalize(unittest.TestCase):
    def test_punctuation_case_and_width(self):
        self.assertEqual(normalize("  Node.JS / ＲＥＡＣＴ!! "), "node js react")
        self.assertEqual(normalize("C++ & C#"), "c++ c#")


class Proposed(unittest.TestCase):
    ex = Extractor(TERMS)

    def test_aliases_and_normalisation(self):
        self.assertEqual(self.ex.find("Built APIs in NODE.JS and js"), {"Node.js", "JavaScript"})

    def test_longest_term_wins(self):
        self.assertEqual(self.ex.find("Responsive Web-Design projects"), {"web design"})

    def test_whole_words_only(self):
        self.assertEqual(self.ex.find("javascripting, nodejs, redesigned"), set())

    def test_short_acronyms_are_case_sensitive(self):
        self.assertEqual(self.ex.find("Led the PR campaign"), {"public relations"})
        self.assertEqual(self.ex.find("approach to pr, appraisal"), set())

    def test_thai_and_mixed_text(self):
        self.assertEqual(self.ex.find("มีประสบการณ์ตัดต่อวิดีโอ ใช้Adobe Photoshopได้"),
                         {"video editing", "Adobe Photoshop"})

    def test_symbols_in_names(self):
        self.assertEqual(self.ex.find("C++, C, Java"), {"C++"})

    def test_empty(self):
        self.assertEqual(self.ex.find(""), set())


class Baseline(unittest.TestCase):
    ex = Extractor(CANONICAL, normalized=False)

    def test_only_canonical_names(self):
        self.assertEqual(self.ex.find("JS and Node.js"), {"Node.js"})

    def test_no_punctuation_normalisation(self):
        self.assertEqual(self.ex.find("web-design"), {"design"})  # not "web design"
        self.assertEqual(Extractor(TERMS).find("web-design"), {"web design"})


class RealDictionary(unittest.TestCase):
    """Uses the committed reference dataset (ESCO 2026.02)."""

    @classmethod
    def setUpClass(cls):
        root = Path(__file__).resolve().parents[3]
        cls.ex = build_extractors(root / "datasets" / "processed" / "skill")

    def test_proposed_finds_at_least_what_baseline_finds_here(self):
        text = ("Designed user interfaces and edited video for social media. "
                "Skills: Javascript, HTML, CSS, public relations, graphic design, 3D modelling.")
        proposed, baseline = self.ex["PROPOSED"].find(text), self.ex["BASELINE"].find(text)
        self.assertTrue(baseline)
        self.assertLessEqual(baseline, proposed)
        self.assertIn("public relations", proposed)

    def test_custom_skills_and_aliases(self):
        """Software names and Thai wording from esco/custom_*.csv (ADR 0015)."""
        text = "ใช้ Premiere, After Effects และ Figma ตัดต่อวิดีโอ ทำงานเป็นทีม, ReactJS + NodeJS"
        proposed, baseline = self.ex["PROPOSED"].find(text), self.ex["BASELINE"].find(text)
        self.assertLessEqual({"Adobe Premiere Pro", "Adobe After Effects", "Figma", "React", "Node.js",
                              "edit digital moving images", "teamwork principles"}, proposed)
        self.assertEqual(baseline, {"Figma"})


if __name__ == "__main__":
    unittest.main()


class CountSections(unittest.TestCase):
    ex = Extractor(TERMS)

    def test_counts_items_per_section(self):
        got = count_sections(self.ex, {
            "projects": ["web design site in JS", "JS game, JS again"],
            "experience": ["ใช้Adobe Photoshopได้"],
            "certificates": [],
        })
        self.assertEqual(got, {
            "web design": {"projects": 1, "experience": 0, "certificates": 0},
            "JavaScript": {"projects": 2, "experience": 0, "certificates": 0},
            "Adobe Photoshop": {"projects": 0, "experience": 1, "certificates": 0},
        })

    def test_no_sections(self):
        self.assertEqual(count_sections(self.ex, {}), {})
