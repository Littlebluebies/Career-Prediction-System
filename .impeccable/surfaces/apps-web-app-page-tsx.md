---
version: 1
slug: "apps-web-app-page-tsx"
primary_target: "apps/web/app/page.tsx"
related_targets: ["apps/web/app/analyze/page.tsx","apps/web/app/about/page.tsx","apps/web/app/researcher/page.tsx"]
---

# Surface brief: student flow + home + about + researcher (whole web app)

Scope: every page of apps/web (home, about, analyze flow, researcher). Visitor mode: home = Persuade; analyze flow and researcher = Operate (inherit the world); about = Read.
Audience: Gen Z Mass Comm Tech students, lab computers and own phones equally; researcher on a laptop.
Constraints: flow, API calls, task timing, back-until-results rule, print-to-PDF unchanged; Tailwind v4 only, no new dependencies, system fonts; Thai first; copy rules in PRODUCT.md.
Unresolved: university identity (owner wants to compare a version without it and a version with RMUTT/faculty identity; assets not yet supplied). Accent lives in one token so the B version is a token swap plus a footer mark.

## Direction contract

THESIS: What the student has done is evidence, and the system issues it as a Skill Record: every skill is a ruled line with its evidence level, every recommendation is stamped by the skills that earned it. Refuses the category default of soft cards, progress bars and a blue SaaS hero.

OWN-WORLD: Apple-bright: #f5f5f7 desk, white record sheets, near-black ink, one electric cobalt accent used only for actions, the current step and the seal. Hairline rules instead of boxes, tabular numerals, three-bar level meters with a numeral beside them, pill actions, chevron text links. System faces (SF / Sukhumvit / Leelawadee), large confident headings.

STORY: The student sees that a resume becomes a record, fills it part by part, watches each confirmed skill post into the record with its level, and receives the top family stamped with a seal plus the next skills to earn.

FIRST VIEWPORT: Home: two-line display headline at 56px left-aligned on the desk, one line of plain promise, pill "เริ่มสร้างบันทึกทักษะ" and "วิธีใช้งาน ›"; below, a wide white record sheet labelled ตัวอย่าง with a record header, three skill lines (level 3 work, level 2 project, level 1 + certificate) and a stamped result line. Flow pages: record header (เลขที่บันทึก = session code, step x of 6, hairline progress) over one white sheet per step.

FORM: Skill Record (official transcript, translated to Apple minimal), candidate 7 of 7 on the resonance list; seed key 553db838. Signature: lines post into the record with a 40 ms stagger on confirm; the rank-1 seal draws its ring once on results (static under reduced motion).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
