# Skill Evidence Level Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ทักษะที่ผู้ใช้ยืนยันทุกตัวมีระดับ 1–3 (+ ธงใบรับรอง) ที่มาจากส่วนของเรซูเม่ที่พบทักษะนั้น

**Architecture:** AI service นับว่าแต่ละทักษะพบในกี่รายการของ projects / experience / certificates (ตัวสกัด PROPOSED เดิม).
API แปลงจำนวนเป็นระดับด้วยฟังก์ชันล้วน แล้วบันทึกลง `user_skill`. เว็บแสดงป้ายระดับ. แบบจำลองและ H1–H3 ไม่เปลี่ยน

**Tech Stack:** FastAPI + stdlib (unittest), Express + TypeScript (node:test via tsx), PostgreSQL migration, Next.js

**Spec:** `docs/superpowers/specs/2026-12-18-skill-evidence-level-design.md`

## Global Constraints

- ระดับ: 1 = CLAIMED (ไม่พบในโครงการ/ประสบการณ์), 2 = PROJECT (projects ≥ 1), 3 = WORK (experience ≥ 1); `has_certificate` = certificates ≥ 1 (ธง ไม่นับระดับ)
- ข้อความที่แสดง: "ระบุไว้ในทักษะ", "ใช้ในโครงการ N รายการ", "ใช้ในการทำงาน/ฝึกงาน N รายการ", "มีใบรับรอง" — ห้ามใช้ "ระดับต่ำ" / "ไม่มีทักษะ"
- ระดับไม่ส่งเข้า `/predict`; `proposed`/`baseline` ของ `/extract` คิดจากข้อความรวมเหมือนเดิม
- ไม่แก้ migration เดิม; ไม่เพิ่ม dependency
- Commit ในชื่อ Thanakorn Pengklin ไม่มี trailer ของ Claude

## Review Focus

- เรซูเม่ไม่มีโครงการ/ประสบการณ์ (array ว่าง) → ทุกทักษะระดับ 1, ไม่ error (Task 1, 3)
- ทักษะที่ผู้ใช้เพิ่มเองในหน้ายืนยัน (ADDED) ไม่อยู่ใน evidence → ระดับ 1, has_certificate false (Task 3)
- ทักษะเดียวกันพบหลายครั้งในรายการเดียว → นับ 1 รายการ (Task 1)
- เซสชันเก่าที่ `user_skill` ไม่มีระดับ (NULL) → หน้าเว็บไม่พัง ไม่แสดงป้าย (Task 2 nullable, Task 4)
- เบราว์เซอร์ส่งค่าระดับมาเอง → ถูกละทิ้ง; server คำนวณจากเรซูเม่ในฐานข้อมูล (Task 3)

---

### Task 1: AI — นับหลักฐานรายส่วน

**Files:**
- Modify: `services/ai/app/extractors/skills.py`, `services/ai/app/main.py`
- Test: `services/ai/tests/test_skill_extraction.py`

**Interfaces:**
- Produces: `count_sections(ex: Extractor, sections: dict[str, list[str]]) -> dict[str, dict[str, int]]` — `{skill: {"projects": n, "experience": n, "certificates": n}}` เฉพาะทักษะที่พบ (key ที่ไม่ส่งมา = 0)
- Produces: `POST /extract` body `{text, sections?: {projects?: str[], experience?: str[], certificates?: str[]}}` → `data: {proposed, baseline, evidence}`; ไม่ส่ง sections → `evidence: {}`; แต่ละ list ≤ 50 รายการ

- [ ] **Step 1: เขียน test `CountSections`**
  - `count_sections(Extractor(TERMS), {"projects": ["web design site in JS", "JS game, JS again"], "experience": ["ใช้Adobe Photoshopได้"], "certificates": []})`
    == `{"web design": {"projects":1,"experience":0,"certificates":0}, "JavaScript": {"projects":2,"experience":0,"certificates":0}, "Adobe Photoshop": {"projects":0,"experience":1,"certificates":0}}`
  - `count_sections(ex, {})` == `{}`
- [ ] **Step 2: รัน `cd services/ai && python -m unittest discover -s tests` → FAIL (ImportError)**
- [ ] **Step 3: เขียน `count_sections` (ใช้ `ex.find` ทีละรายการ แล้ว +1 ต่อรายการ) และเพิ่ม `sections` ใน `ExtractRequest` + `evidence` ใน `/extract` (ใช้ EXTRACTORS["PROPOSED"])**
- [ ] **Step 4: รัน unittest → PASS ทั้งหมด**
- [ ] **Step 5: Commit** `feat(ai): count skill evidence per resume section`

### Task 2: Database — migration 034

**Files:**
- Create: `database/migrations/034_alter_user_skill_evidence.sql`
- Modify: `database/schema/tests.sql`, `docs/02-database/DATABASE.md` (§66.1)

**Interfaces:**
- Produces: `user_skill.evidence_level SMALLINT NULL CHECK (evidence_level BETWEEN 1 AND 3)`, `user_skill.has_certificate BOOLEAN NOT NULL DEFAULT FALSE`

- [ ] **Step 1: เพิ่ม assertion ใน tests.sql: insert `evidence_level = 4` ต้องถูกปฏิเสธ (ตามรูปแบบ assertion ที่ไฟล์ใช้อยู่)**
- [ ] **Step 2: รัน migrate + tests.sql บน Postgres (CI job database หรือ docker compose) → FAIL ก่อนมี migration**
- [ ] **Step 3: เขียน migration 034 (หัวไฟล์อ้าง ADR 0016) และบรรทัดใน DATABASE.md**
- [ ] **Step 4: รัน migrate + tests.sql → PASS**
- [ ] **Step 5: Commit** `feat(db): user_skill evidence level (migration 034)`

### Task 3: API — คำนวณ บันทึก และส่งระดับ

**Files:**
- Modify: `apps/api/src/services/session.rules.ts`, `apps/api/src/clients/python.client.ts`, `apps/api/src/validators/session.validators.ts`, `apps/api/src/services/session.service.ts`, `apps/api/src/repositories/session.repository.ts`, `scripts/api/smoke_user_flow.sh`
- Test: `apps/api/src/services/session.rules.test.ts`

**Interfaces:**
- Consumes: `/extract` `evidence` (Task 1), คอลัมน์ (Task 2)
- Produces:
  - `type EvidenceCounts = { projects: number; experience: number; certificates: number }`
  - `evidenceLevel(c: EvidenceCounts | undefined): { level: 1 | 2 | 3; has_certificate: boolean }`
  - `extractSkills(text: string, sections?: { projects: string[]; experience: string[]; certificates: string[] }): Promise<Extraction & { evidence: Record<string, EvidenceCounts> }>`
  - `SuggestedSkill` และ `CareerResult.skills[]` เพิ่ม `evidence_level: 1|2|3|null`, `has_certificate: boolean`, `evidence: EvidenceCounts | null` (null ใน result)
  - `repo.findResumeContent(db, sessionId): Promise<ResumeContent | null>` (แทนที่ `findResumeSelected`)
  - `repo.saveUserSkills` รับ `{ id, source, level, hasCertificate }[]`

- [ ] **Step 1: test `evidenceLevel`**: `undefined` → `{level:1,has_certificate:false}`; `{0,0,1}` → `{1,true}`; `{2,0,0}` → `{2,false}`; `{1,1,0}` → `{3,false}`
- [ ] **Step 2: `npm test -w apps/api` → FAIL**
- [ ] **Step 3: เขียน `evidenceLevel` ใน session.rules.ts**
- [ ] **Step 4: `npm test -w apps/api` → PASS**
- [ ] **Step 5: ต่อสาย**: `saveResume` ส่ง sections จาก content แล้วแนบระดับให้แต่ละ suggestion; `confirmSkills` โหลด content จากฐานข้อมูล เรียก `extractSkills` อีกครั้ง คำนวณระดับทุกทักษะที่ยืนยัน (รวม ADDED) แล้วบันทึก; `findResults` เลือก `us.evidence_level, us.has_certificate` ด้วย LEFT JOIN `user_skill us ON us.session_id = cr.session_id AND us.skill_id = g.skill_id`
- [ ] **Step 6: smoke test ตรวจว่า response ของ confirm มี `evidence_level` ที่ไม่ใช่ null สำหรับทักษะที่ IDENTIFIED; รัน `npm run lint && npm run typecheck && npm test` ใน apps/api → ผ่าน**
- [ ] **Step 7: Commit** `feat(api): evidence level for confirmed skills`

### Task 4: Web — ป้ายระดับ + เอกสาร

**Files:**
- Modify: `apps/web/types/flow.ts`, `apps/web/components/flow/result-steps.tsx`, `apps/web/components/flow/ui.tsx`
- Create: `docs/decisions/0016-skill-evidence-level.md`
- Modify: `docs/00-source-of-truth/RESUME_ONLY_DESIGN.md` (หัวข้อใหม่ §6.1), `docs/decisions/README.md`

**Interfaces:**
- Consumes: ฟิลด์จาก Task 3
- Produces: `EvidenceBadge({ level, hasCertificate, evidence }: …)` ใน ui.tsx — `level === null` → ไม่ render อะไร

- [ ] **Step 1: เพิ่มชนิดใน flow.ts และ `EvidenceBadge` ตามข้อความใน Global Constraints (N จาก evidence ถ้ามี)**
- [ ] **Step 2: ใช้ป้ายใน `ConfirmStep` ทุกทักษะ และในรายการทักษะ IDENTIFIED ของผลลัพธ์**
- [ ] **Step 3: `npm run lint && npm run typecheck && npm run build -w apps/web` → ผ่าน**
- [ ] **Step 4: เขียน ADR 0016 (ตัดสินใจ, ทางที่พิจารณา, ข้อจำกัด) และ §6.1 ใน RESUME_ONLY_DESIGN**
- [ ] **Step 5: Commit** `feat(web): show skill evidence level` / `docs: ADR 0016 skill evidence level`
- [ ] **Step 6: ทดสอบทั้งระบบด้วย docker compose + `scripts/api/smoke_user_flow.sh` → ผ่าน แล้ว push branch (ไม่เปิด PR เอง)**
