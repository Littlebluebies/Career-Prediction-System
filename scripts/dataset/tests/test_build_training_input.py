"""Tests for the provisional training-input builder (title-rule labels)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build_training_input import load_title_rules, title_labels  # noqa: E402

RULES = {
    "CF02": r"video editor|ตัดต่อ|motion",
    "CF07": r"graphic|กราฟิก",
    "CF10": r"full[\s-]?stack|programmer",
}


class TitleLabels(unittest.TestCase):
    def test_one_or_more_families(self):
        self.assertEqual(title_labels("Graphic Designer / Motion Graphic", RULES), ["CF02", "CF07"])
        self.assertEqual(title_labels("Full-Stack Developer", RULES), ["CF10"])

    def test_case_insensitive_and_thai(self):
        self.assertEqual(title_labels("พนักงานตัดต่อวิดีโอ", RULES), ["CF02"])
        self.assertEqual(title_labels("GRAPHIC", RULES), ["CF07"])

    def test_no_match(self):
        self.assertEqual(title_labels("Accountant", RULES), [])


class LoadRules(unittest.TestCase):
    def test_reads_progress_sheet(self):
        import tempfile

        sheet = (
            "note row,,,,,,,,\n"
            "กลุ่ม,ชื่อ,คำค้น,รวม,JobsDB,JobThai,ยังขาด,สถานะ,กฎนับจากชื่อตำแหน่ง (ไม่ต้องแก้)\n"
            'CF07,Graphic,"graphic designer, กราฟิก",40,20,20,0,ครบ,graphic|กราฟิก\n'
            "CF09,Prepress,prepress,0,0,0,30,,\n"
        )
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, encoding="utf-8") as f:
            f.write(sheet)
        self.assertEqual(load_title_rules(Path(f.name)), {"CF07": "graphic|กราฟิก"})


if __name__ == "__main__":
    unittest.main()
