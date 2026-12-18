-- =============================================================
-- 034_alter_user_skill_evidence.sql
-- Evidence level of a confirmed skill, from the resume section it was
-- found in (docs/decisions/0016-skill-evidence-level.md):
--   1 = named in the skill list only (no project / work evidence found yet)
--   2 = found in at least one project
--   3 = found in at least one work / internship entry
-- has_certificate = found in the certificates section (a flag, not a level).
-- NULL level = session confirmed before this migration.
-- =============================================================

ALTER TABLE user_skill
    ADD COLUMN evidence_level SMALLINT,
    ADD COLUMN has_certificate BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT chk_user_skill_evidence_level
        CHECK (evidence_level IS NULL OR evidence_level BETWEEN 1 AND 3);
