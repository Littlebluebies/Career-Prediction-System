"""Build a PROVISIONAL training input for services/ai/training/train.py.

    posting_ref, skills, labels, label_source

- skills: the proposed extractor (ADR 0013 §4) over responsibilities + requirements + description
- labels: families whose job-title rule (column I of the progress sheet) matches the title.
  These are NOT the thesis labels: those come from two raters (R1/R2) + Kappa -> FINAL.
  label_source = TITLE_RULE marks every row so the output cannot be mistaken for them.

Postings whose notes start with "exclude" and postings no rule matches are skipped.
Raw postings and the output stay out of Git (datasets/interim/ is ignored).

    python scripts/dataset/build_training_input.py \
        --postings <postings.csv> --rules <progress.csv> --out datasets/interim/training_provisional.csv
"""

import argparse
import csv
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "services" / "ai"))
from app.extractors.skills import build_extractors  # noqa: E402

RULE_HEADER = "กฎนับจากชื่อตำแหน่ง"


def load_title_rules(path: Path) -> dict[str, str]:
    """{family_code: regex} from the progress sheet; families without a rule are left out."""
    rows = list(csv.reader(path.open(encoding="utf-8-sig")))
    head = next(i for i, r in enumerate(rows) if r and r[0] == "กลุ่ม")
    col = next(j for j, h in enumerate(rows[head]) if h.startswith(RULE_HEADER))
    return {r[0]: r[col].strip() for r in rows[head + 1:]
            if r and re.fullmatch(r"CF\d{2}", r[0]) and len(r) > col and r[col].strip()}


def title_labels(title: str, rules: dict[str, str]) -> list[str]:
    """Families (sorted) whose rule matches the job title, case-insensitive."""
    return sorted(code for code, rx in rules.items() if re.search(rx, title, re.IGNORECASE))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--postings", type=Path, required=True)
    ap.add_argument("--rules", type=Path, required=True, help="progress sheet exported as CSV")
    ap.add_argument("--out", type=Path, required=True)
    a = ap.parse_args()

    rules = load_title_rules(a.rules)
    extract = build_extractors(ROOT / "datasets" / "processed" / "skill")["PROPOSED"].find
    out, skipped = [], Counter()
    for p in csv.DictReader(a.postings.open(encoding="utf-8-sig")):
        if p.get("notes", "").strip().lower().startswith("exclude"):
            skipped["excluded"] += 1
            continue
        labels = title_labels(p["job_title"], rules)
        if not labels:
            skipped["no title rule matched"] += 1
            continue
        skills = sorted(extract("\n".join(p.get(k, "") for k in ("responsibilities", "requirements", "description"))))
        if not skills:
            skipped["no skill found"] += 1
            continue
        out.append({"posting_ref": p["posting_ref"], "skills": "|".join(skills),
                    "labels": "|".join(labels), "label_source": "TITLE_RULE"})

    a.out.parent.mkdir(parents=True, exist_ok=True)
    with a.out.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["posting_ref", "skills", "labels", "label_source"])
        w.writeheader()
        w.writerows(out)
    per_family = Counter(c for r in out for c in r["labels"].split("|"))
    print(f"wrote {len(out)} postings -> {a.out}; skipped {dict(skipped)}")
    print("postings per family:", ", ".join(f"{c}={per_family.get(c, 0)}" for c in sorted(rules)))


if __name__ == "__main__":
    main()
