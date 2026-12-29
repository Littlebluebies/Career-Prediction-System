"""Check the raw job posting file collected by hand (Phase 3).

Reads  datasets/raw/job_posting/<version>/job_postings.csv  (not in Git, ADR 0012 §2)
and reports problems per posting_ref. It never prints the posting text,
only references, column names and short matched fragments, so the output
is safe to paste into a chat or a CI log.

Rules: scripts/dataset/jobs/COLLECTION_GUIDE.md, ADR 0012, DATASET_SPEC §12-18
check() is also used by clean.py, so the pipeline never runs on a file
that fails these checks.

Run from the repository root:  py -3.13 scripts/dataset/check_raw.py [path/to/file.csv]
Exit code 0 = no errors (warnings allowed), 1 = at least one error.
Standard library only (ADR 0010 §6).
"""

from __future__ import annotations

import csv
import re
import sys
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path

from common import JOB_CONFIG, JOB_RAW, rel

TEMPLATE = JOB_CONFIG / "job_posting_template.csv"
DEFAULT_FILE = JOB_RAW / "job_postings.csv"
# posting_ref numbers that were never used, confirmed by the researcher.
# A gap in the numbering that is not listed here is reported as a warning.
UNUSED_REFS = JOB_CONFIG / "unused_refs.csv"

SOURCES = {"JobsDB", "JobThai", "Jobbkk", "Company site", "Facebook", "Other job board"}  # same as collect.html
THAI_BOARDS = {"JobsDB", "JobThai", "Jobbkk"}  # the others must state a location (Thai or foreign posting)
SEARCH_KEYWORDS = {  # COLLECTION_GUIDE.md §2 (15 groups, ADR 0012 addendum 2026-11-30)
    # added 2026-12-29 (progress tab)
    "sound", "audio", "av", "live event technician", "creative agency", "seo specialist", "seo content writer",
    "narrative designer", "narrative writer", "quest designer", "systems designer", "mission designer", "qa lead",
    "unity programmer", "gameplay engineer", "unreal engine developer",
    # CF10 (collection stopped, kept to check the existing rows)
    "frontend developer", "front-end developer", "ui developer",
    "backend developer", "back-end developer",
    "full stack developer", "fullstack developer",
    "web developer", "web application developer", "web programmer",
    # CF11
    "ux ui designer", "ui designer", "ux designer", "web designer",
    "videographer", "ช่างภาพวิดีโอ", "video producer", "ผู้กำกับ", "cameraman",  # CF01
    "video editor", "ตัดต่อวิดีโอ", "motion graphic", "vfx",  # CF02
    "sound engineer", "audio engineer", "ช่างเสียง", "broadcast engineer",  # CF03
    "copywriter", "ก๊อปปี้ไรเตอร์", "creative director", "art director", "account executive",  # CF04
    "digital marketing", "content creator", "social media", "การตลาดออนไลน์",  # CF05
    "public relations", "corporate communication", "สื่อสารองค์กร", "ประชาสัมพันธ์",  # CF06
    "graphic designer", "กราฟิก", "กราฟฟิก",  # CF07
    "packaging designer", "ออกแบบบรรจุภัณฑ์",  # CF08
    "prepress", "print production", "งานพิมพ์",  # CF09
    "seo", "content writer", "web content", "content editor",  # CF12
    "game designer", "game tester", "game qa", "ทดสอบเกม",  # CF13
    "game developer", "game programmer", "unity", "unreal",  # CF14
    "3d artist", "2d artist", "concept artist", "animator", "แอนิเมชัน",  # CF15
    # Words added for the scarce groups, and where a company / Facebook posting was found (2026-12-22)
    "sound recordist", "บันทึกเสียง", "game modeler",
    "facebook group", "remote games sheet", "company careers page", "photographer", "ช่างภาพ",
    "โสตทัศนูปกรณ์", "audio visual", "av technician", "sound technician", "ระบบเสียง", "เครื่องเสียง",
    "ห้องส่ง", "ถ่ายทอดสด", "ผู้ดำเนินรายการ", "สถานีโทรทัศน์", "สถานีวิทยุ", "นักพากย์", "ช่างเทคนิคเสียง",
    "ช่างควบคุมเสียง", "sound designer", "ผู้ประกาศข่าว", "พิธีกร", "ผู้ผลิตรายการ", "ช่างเทคนิคโทรทัศน์",
    "ช่างเทคนิคห้องส่ง", "นักจัดรายการวิทยุ", "ดีเจ", "podcast", "creative", "ครีเอทีฟ", "pr",
    "pr marketing", "pr communication", "marketing communication", "สื่อสารการตลาด", "communications",
    "csr", "press release", "ผู้สื่อข่าว", "นิเทศศาสตร์", "นักประชาสัมพันธ์", "pr executive", "pr officer",
    "เจ้าหน้าที่สื่อสารองค์กร", "communication officer", "internal communication", "corporate affairs",
    "media relations", "brand communication", "packaging design", "packaging engineer", "product packaging",
    "structural designer", "ออกแบบกล่อง", "ออกแบบฉลาก", "ออกแบบสิ่งพิมพ์", "กล่องกระดาษ", "ก่อนพิมพ์",
    "เตรียมไฟล์พิมพ์", "พริ้นติ้ง", "pre-press operator", "artwork designer", "พิสูจน์อักษร",
    "ช่างพิมพ์สกรีน", "หลังพิมพ์", "เข้าเล่ม", "เทคโนโลยีการพิมพ์", "ช่างพิมพ์ออฟเซ็ท", "ช่างพิมพ์",
    "ช่างเพลท", "ฝ่ายผลิตสิ่งพิมพ์", "artwork", "อาร์ตเวิร์ค", "ตรวจปรู๊ฟ", "ควบคุมคุณภาพงานพิมพ์",
    "วางแผนการผลิตโรงพิมพ์", "ช่างไดคัท", "digital printing", "ช่างพิมพ์ดิจิทัล", "โรงพิมพ์", "เกม", "game",
    "in-game", "game operation", "game project manager", "game producer", "game planner", "game master",
    "game localization", "level designer", "นักออกแบบเกม", "พัฒนาเกม", "นักพัฒนาเกม", "unity developer",
    "gameplay programmer", "game server", "game engineer", "vr developer", "ar vr", "interactive developer",
    "3d modeler", "3d animator", "2d animator", "3d designer", "ปั้นโมเดล", "illustrator",
    "นักวาดภาพประกอบ", "character designer", "storyboard", "game artist", "vfx artist",
}
REQUIRED = ["posting_ref", "source", "source_url", "search_keyword", "date_collected", "job_title", "company"]
TEXT_COLUMNS = ["responsibilities", "requirements", "description", "company", "job_title", "notes"]
SHORT_COLUMNS = {"job_title": 120, "company": 120, "location": 80, "employment_type": 40}

# Personal data that must never be collected (COLLECTION_GUIDE.md §5)
PII_PATTERNS = {
    "email address": re.compile(r"[\w.+-]+@[\w-]+\.[A-Za-z]{2,}"),
    "phone number": re.compile(r"(?<!\d)(?:\+66|0)[\s-]?\d{1,2}[\s-]?\d{3}[\s-]?\d{3,4}(?!\d)"),
    "LINE ID": re.compile(r"(?i)\bline\s*(?:id)?\s*[:@]"),
}

# Rough web-occupation tally from job titles, used for the level-split warning
# (ADR 0012 §9) and a quick count. The real mapping is done (and reviewed) later.
# Progress per CF group lives in the Google Sheet tab (sheet_append.gs GROUPS, ADR 0012 §13).
ROUGH_OCCUPATION = [
    ("Full-stack", re.compile(r"(?i)full[\s-]?stack")),
    ("Back-end", re.compile(r"(?i)back[\s-]?end")),
    ("Front-end", re.compile(r"(?i)front[\s-]?end|\bui developer")),
    ("UI/UX Designer", re.compile(r"(?i)\bux\b|\bui\b.*designer|user experience")),
    ("Web Designer", re.compile(r"(?i)web designer")),
    ("Web Developer", re.compile(r"(?i)web|programmer")),
]



def parse_date(text: str) -> date | None:
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", text):
        return None
    try:
        return date.fromisoformat(text)
    except ValueError:
        return None


def url_key(url: str) -> str:
    """Same job -> same key; same rules as urlKey() in jobs/collect.html and sheet_append.gs."""
    raw = url.strip()
    bare = raw.split("?")[0].split("#")[0].rstrip("/").lower()
    if m := re.search(r"(jobsdb|jobthai|jobbkk)\.com/.*/(\d+)$", bare):
        return f"{m[1]}:{m[2]}"
    if re.search(r"(jobsdb|jobthai|jobbkk)\.", bare):
        return bare
    if "facebook.com" in bare:
        m = (re.search(r"(?i)(?:posts|permalink|videos|reel)/(?:[^/?#]*/)?(\d+|pfbid\w+)", raw)
             or re.search(r"(?i)(?:story_fbid|multi_permalinks|fbid)=(\d+|pfbid\w+)", raw))
        if m:
            return "facebook:" + m[1].lower()
    # Company sites may name the job only after ? or # (careers/?vacancy=7, jobs/#LEAD): keep both, drop tracking.
    head, sep, frag = raw.partition("#")
    frag = "" if frag.startswith(":~:") else sep + frag
    path, _, query = head.partition("?")
    kept = "&".join(sorted(p for p in query.split("&") if p and not re.match(
        r"(?i)utm_|fbclid|gclid|gh_src|lever-|trk|refid|trackingid|(ref|source|src)=", p)))
    path = re.sub(r"(?i)^https?://(www\.)?", "", path).rstrip("/")
    return (path + ("?" + kept if kept else "") + frag).lower()


def rough_occupation(title: str) -> str:
    for name, pattern in ROUGH_OCCUPATION:
        if pattern.search(title):
            return name
    return "unclassified"


def load_unused_refs(path: Path = UNUSED_REFS) -> dict[str, str]:
    """posting_ref -> reason, from jobs/unused_refs.csv."""
    with path.open(encoding="utf-8", newline="") as f:
        return {r["posting_ref"].strip(): r["reason"].strip() for r in csv.DictReader(f)}


@dataclass
class RawCheck:
    """Result of check(). Values in rows / active / excluded are stripped strings."""
    rows: list[dict[str, str]] = field(default_factory=list)
    active: list[dict[str, str]] = field(default_factory=list)
    excluded: list[dict[str, str]] = field(default_factory=list)
    unfilled: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


def check(path: Path, unused_refs: dict[str, str] | None = None) -> RawCheck:
    """Run every check on one raw file. Never raises for data problems:
    they are returned in .errors / .warnings."""
    result = RawCheck()
    errors, warnings = result.errors, result.warnings
    if unused_refs is None:
        unused_refs = load_unused_refs()

    with TEMPLATE.open(encoding="utf-8", newline="") as f:
        expected = next(csv.reader(f))
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        header = reader.fieldnames or []
        rows = list(reader)
    if header != expected:
        errors.append("columns differ from job_posting_template.csv"
                      f"  missing: {[c for c in expected if c not in header]}"
                      f"  extra: {[c for c in header if c not in expected]}")
        return result

    def err(ref: str, msg: str) -> None:
        errors.append(f"{ref:<9} {msg}")

    def warn(ref: str, msg: str) -> None:
        warnings.append(f"{ref:<9} {msg}")

    result.rows = [{k: (v or "").strip() for k, v in r.items()} for r in rows]

    # posting_ref: format and uniqueness (also for unfilled / excluded rows)
    refs = Counter(v["posting_ref"] for v in result.rows)
    for ref, n in refs.items():
        if not re.fullmatch(r"JP-\d{4}", ref):
            err(ref or "(empty)", "posting_ref is not JP-0000 format")
        if n > 1:
            err(ref, f"posting_ref used {n} times")

    # Gaps in the numbering: rows must never be deleted (COLLECTION_GUIDE.md §4)
    numbers = {int(ref[3:]) for ref in refs if re.fullmatch(r"JP-\d{4}", ref)}
    if numbers:
        for n in range(1, max(numbers)):
            ref = f"JP-{n:04d}"
            if n not in numbers and ref not in unused_refs:
                warn(ref, "posting_ref is missing: restore the row with 'exclude: <reason>', "
                          "or add it to jobs/unused_refs.csv if the number was never used")
    for ref in sorted(unused_refs):
        if ref in refs:
            warn(ref, "listed in jobs/unused_refs.csv but the file has this row")

    unfilled, excluded, active = result.unfilled, result.excluded, result.active
    for v in result.rows:
        if not v["job_title"] and not v["source_url"]:
            unfilled.append(v["posting_ref"])
        elif v["notes"].lower().startswith("exclude:"):
            excluded.append(v)
        else:
            active.append(v)

    for v in excluded:
        if len(v["notes"]) <= len("exclude:"):
            err(v["posting_ref"], "excluded without a reason after 'exclude:'")
        target = re.search(r"merged into (JP-\d{4})", v["notes"])
        if target and target.group(1) not in refs:
            err(v["posting_ref"], f"merged into {target.group(1)}, which does not exist")

    seen_url_title: dict[tuple[str, str], str] = {}
    by_url: dict[str, list[dict]] = defaultdict(list)
    for v in active:
        ref = v["posting_ref"]
        missing = [c for c in REQUIRED if not v[c]]
        if not (v["requirements"] or v["description"]):
            missing.append("requirements or description")
        if missing:
            err(ref, "missing: " + ", ".join(missing))
        if v["source"] and v["source"] not in SOURCES:
            err(ref, f"source '{v['source']}' is not one of {sorted(SOURCES)}")
        elif v["source"] and v["source"] not in THAI_BOARDS and not v["location"]:
            err(ref, f"source '{v['source']}' needs a location (Thai or foreign posting)")
        if v["search_keyword"] and v["search_keyword"].lower() not in SEARCH_KEYWORDS:
            warn(ref, f"search_keyword '{v['search_keyword']}' is not in the guide's list")
        if v["source_url"] and not v["source_url"].lower().startswith(("http://", "https://")):
            err(ref, "source_url is not a URL (columns swapped?)")

        collected = parse_date(v["date_collected"]) if v["date_collected"] else None
        if v["date_collected"] and collected is None:
            err(ref, f"date_collected '{v['date_collected']}' is not a valid YYYY-MM-DD date")
        if v["date_posted"]:
            posted = parse_date(v["date_posted"])
            if posted is None:
                err(ref, f"date_posted '{v['date_posted']}' is not a valid YYYY-MM-DD date")
            elif collected and posted > collected:
                err(ref, "date_posted is after date_collected")

        for column, limit in SHORT_COLUMNS.items():
            if len(v[column]) > limit:
                err(ref, f"{column} is {len(v[column])} characters (text pasted into the wrong column?)")
        for column in TEXT_COLUMNS:
            for label, pattern in PII_PATTERNS.items():
                match = pattern.search(v[column])
                if match:
                    err(ref, f"possible {label} in {column}: replace it with [removed]")

        key = (url_key(v["source_url"]), v["job_title"].lower())
        if key in seen_url_title:
            err(ref, f"duplicate of {seen_url_title[key]} (same URL and job title)")
        else:
            seen_url_title[key] = ref
        by_url[url_key(v["source_url"])].append(v)

    # Same URL in several active rows is fine only for documented splits
    for url, group in by_url.items():
        if len(group) > 1:
            for v in group:
                if "split from multi-role" not in v["notes"].lower():
                    warn(v["posting_ref"], "same URL as " + ", ".join(
                        g["posting_ref"] for g in group if g is not v) + " without a 'split from multi-role' note")
    # Same company + same rough occupation + same URL looks like a level split (ADR 0012 §9).
    # "unclassified" is skipped: two different roles outside the rough patterns
    # (e.g. Odoo Developer / Python Developer) are not the same occupation.
    for url, group in by_url.items():
        occupations = Counter(rough_occupation(v["job_title"]) for v in group)
        for occ, n in occupations.items():
            if n > 1 and occ != "unclassified":
                warn(", ".join(v["posting_ref"] for v in group if rough_occupation(v["job_title"]) == occ),
                     f"one posting, {n} rows of the same occupation ({occ}): merge levels into one row (ADR 0012 §9)")
    return result


def main() -> None:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_FILE
    if not path.is_file():
        print(f"ERROR: {path} not found (see COLLECTION_GUIDE.md §1)")
        sys.exit(1)

    result = check(path)
    rows, active, excluded = result.rows, result.active, result.excluded
    warnings, errors = result.warnings, result.errors

    print(f"File: {rel(path) if path.is_relative_to(JOB_RAW.parents[3]) else path}")
    print(f"Rows: {len(rows)}  active: {len(active)}  excluded: {len(excluded)}  not filled yet: {len(result.unfilled)}")
    dates = sorted(v["date_collected"] for v in active if parse_date(v["date_collected"]))
    if dates:
        print(f"Collection period so far: {dates[0]} .. {dates[-1]}")
    print("By source:  ", dict(Counter(v["source"] for v in active)))
    print("By keyword: ", dict(Counter(v["search_keyword"] for v in active)))
    print("Rough occupation count (from titles, progress only):")
    for occ, n in Counter(rough_occupation(v["job_title"]) for v in active).most_common():
        print(f"  {occ:<16} {n}")
    print("Progress per CF group: see the 'ความคืบหน้า' tab in the Google Sheet (COLLECTION_GUIDE.md §8)")
    if excluded:
        print("Excluded:")
        for v in excluded:
            print(f"  {v['posting_ref']}  {v['notes'][:80]}")

    if warnings:
        print(f"\n{len(warnings)} WARNING(S)")
        print("\n".join(warnings))
    if errors:
        print(f"\n{len(errors)} ERROR(S)")
        print("\n".join(errors))
        sys.exit(1)
    print("\nRAW FILE OK" + (" (with warnings)" if warnings else ""))


if __name__ == "__main__":
    main()
