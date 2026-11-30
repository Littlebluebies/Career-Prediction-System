"""Each career family's example job title (thesis appendix B) must hit its ESCO
search target, and generic titles must not (ADR 0014).
Run: py -3.13 -m unittest discover -s scripts/dataset/tests"""

import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build_esco_reference import TARGETS  # noqa: E402

EXPECTED = {
    "camera operator": "Camera Operator", "video and motion picture director": "Director/Producer",
    "television producer": "Director/Producer", "film editor": "Video Editor",
    "motion graphics designer": "Motion Graphic Designer", "sound engineer": "Sound Engineer",
    "copywriter": "Copywriter", "advertising manager": "Account Executive",
    "social media manager": "Content Creator", "digital marketing manager": "Digital Marketer",
    "public relations officer": "Public Relations Officer", "graphic designer": "Graphic Designer",
    "packaging designer": "Packaging Designer", "prepress technician": "Prepress Technician",
    "printing machine operator": "Print Production Officer", "web content manager": "Web Content Manager",
    "search engine optimisation expert": "SEO Specialist", "game designer": "Game Designer",
    "games tester": "Game Tester", "game developer": "Game Developer",
    "3D modeller": "3D Artist", "2D animator": "2D/Concept Artist",
}


def hits(label):
    return [t for t, p in TARGETS.items() if re.search(p, label, re.IGNORECASE)]


class TargetPatterns(unittest.TestCase):
    def test_example_titles_hit_their_target(self):
        for label, target in EXPECTED.items():
            self.assertIn(target, hits(label), label)

    def test_generic_titles_do_not_match(self):
        for label in ("company director", "sales manager", "accountant", "research engineer"):
            self.assertEqual(hits(label), [], label)


if __name__ == "__main__":
    unittest.main()
