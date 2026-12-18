"""Skill extraction from resume / job posting text (RESUME_ONLY_DESIGN.md §4, ADR 0013 §4).

Two methods, compared for hypothesis 7.1:

- PROPOSED: canonical skill names + aliases (ESCO altLabels), with text
  normalisation (Unicode NFKC, case folding, punctuation -> space).
- BASELINE (Exact Match): canonical skill names only, case-insensitive,
  whole-word, no other normalisation.

Both scan left to right and take the longest term at each position, so
"web design" wins over "design". A term is a whole word when the characters
around it are not ASCII letters/digits/+/#, which also lets an English term sit
next to Thai text ("ใช้Photoshop") and a Thai term match inside Thai text.

Standard library only. The dictionary comes from datasets/processed/skill/
(skill.csv + skill_alias.csv) or from any {term: skill_name} mapping.
"""

from __future__ import annotations

import csv
import re
import unicodedata
from pathlib import Path

# Terms this short (e.g. "PR", "AR", "Io") are acronyms: matched case-sensitively,
# otherwise "pr", "ar", "io" inside ordinary text would become skills.
SHORT_TERM = 3

_EDGE = r"[0-9A-Za-z+#]"
_PUNCT = re.compile(r"[^\w+#]+")  # keeps letters (incl. Thai), digits, _, +, #


def normalize(text: str, fold_case: bool = True) -> str:
    """NFKC, optional case folding, punctuation to single spaces."""
    text = unicodedata.normalize("NFKC", text)
    if fold_case:
        text = text.casefold()
    return _PUNCT.sub(" ", text).strip()


def _pattern(terms: list[str], flags: int = 0) -> re.Pattern | None:
    if not terms:
        return None
    # longest first: at one position the regex tries alternatives in order
    alternatives = "|".join(re.escape(t) for t in sorted(set(terms), key=lambda t: (-len(t), t)))
    return re.compile(rf"(?<!{_EDGE})(?:{alternatives})(?!{_EDGE})", flags)


class Extractor:
    """Finds skills in text with a {term: skill_name} dictionary."""

    def __init__(self, terms: dict[str, str], normalized: bool = True):
        self.normalized = normalized
        self.long: dict[str, str] = {}
        self.short: dict[str, str] = {}
        for term, skill in terms.items():
            if normalized:
                key = normalize(term, fold_case=len(term) > SHORT_TERM)
            else:
                key = term if len(term) <= SHORT_TERM else term.casefold()
            if not key:
                continue
            (self.short if len(term) <= SHORT_TERM else self.long)[key] = skill
        self._long = _pattern(list(self.long))
        self._short = _pattern(list(self.short))

    def find(self, text: str) -> set[str]:
        """Skill names mentioned in the text."""
        found: set[str] = set()
        if not text:
            return found
        if self.normalized:
            long_text, short_text = normalize(text), normalize(text, fold_case=False)
        else:
            long_text, short_text = text.casefold(), text
        if self._long:
            found.update(self.long[m.group(0)] for m in self._long.finditer(long_text))
        if self._short:
            found.update(self.short[m.group(0)] for m in self._short.finditer(short_text))
        return found


SECTIONS = ("projects", "experience", "certificates")


def count_sections(ex: Extractor, sections: dict[str, list[str]]) -> dict[str, dict[str, int]]:
    """{skill: {section: number of items mentioning it}} for the resume sections
    that decide the evidence level (ADR 0016). A skill named twice in one item counts once."""
    counts: dict[str, dict[str, int]] = {}
    for section in SECTIONS:
        for item in sections.get(section) or []:
            for skill in ex.find(item):
                counts.setdefault(skill, dict.fromkeys(SECTIONS, 0))[section] += 1
    return counts


def load_terms(skill_dir: Path) -> tuple[dict[str, str], dict[str, str]]:
    """(canonical terms, canonical + alias terms) from the processed skill CSVs."""
    with (skill_dir / "skill.csv").open(encoding="utf-8", newline="") as f:
        canonical = {r["skill_name"]: r["skill_name"] for r in csv.DictReader(f)}
    with (skill_dir / "skill_alias.csv").open(encoding="utf-8", newline="") as f:
        aliases = {r["alias"]: r["skill_name"] for r in csv.DictReader(f)}
    # a canonical name wins over an alias with the same text
    return canonical, {**aliases, **canonical}


def build_extractors(skill_dir: Path) -> dict[str, Extractor]:
    """{'PROPOSED': ..., 'BASELINE': ...} — the two methods stored in skill_extraction.method."""
    canonical, with_aliases = load_terms(skill_dir)
    return {
        "PROPOSED": Extractor(with_aliases, normalized=True),
        "BASELINE": Extractor(canonical, normalized=False),
    }
