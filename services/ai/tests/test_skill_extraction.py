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

    def test_game_wording(self):
        """Names game postings use: short software names, engine versions, craft terms (ADR 0015)."""
        cases = {
            "In depth knowledge of Maya. Experience in UE5 advantageous.": {"Autodesk Maya", "Unreal Engine"},
            "Unreal 5 / UE4, Unity 6 and Unity 3D": {"Unreal Engine", "Unity (digital game creation systems)"},
            "MotionBuilder, Houdini, Krita, Spine 2D": {"Autodesk MotionBuilder", "Houdini", "Krita", "Spine (2D animation)"},
            "character rigging, texturing, VFX, shaders": {"rig 3D characters", "3D texturing", "visual effects", "shader programming"},
            "level design, game balancing, economy design": {"level design", "game balancing"},
            "playtesting, test cases, bug reports in Jira": {"game testing", "execute software tests", "report test findings", "Jira"},
            "ออกแบบเกม พัฒนาเกม ทดสอบเกม": {"game design", "game development", "game testing"},
        }
        for text, expected in cases.items():
            self.assertLessEqual(expected, self.ex["PROPOSED"].find(text), text)

    def test_game_words_do_not_hit_other_fields(self):
        text = "Print the book spine. Drilling rigs. Unity of the team. Line shaded in blueprint colour."
        found = self.ex["PROPOSED"].find(text)
        self.assertFalse(found & {"Spine (2D animation)", "rig 3D characters", "shader programming"}, found)
        # normalize() drops Thai tone marks, so "ด่าน" (level) and "ด้าน" (field) look the same
        self.assertNotIn("level design", self.ex["PROPOSED"].find("มี creative ออกแบบด้าน VDO, Artwork"))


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
