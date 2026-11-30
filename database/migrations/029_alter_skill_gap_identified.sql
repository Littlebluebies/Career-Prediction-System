-- =============================================================
-- 029_alter_skill_gap_identified.sql
-- Two statuses only: IDENTIFIED / NOT_IDENTIFIED ("ยังไม่ได้ระบุ"),
-- never "missing" (ADR 0013 §7). posting_share = share of the family's
-- job postings that ask for the skill (sort order). user_selected = task 4.
-- =============================================================

ALTER TABLE skill_gap
    DROP CONSTRAINT chk_skill_gap_status;

UPDATE skill_gap
SET status = CASE status WHEN 'EVIDENCE_NOT_FOUND' THEN 'NOT_IDENTIFIED' ELSE 'IDENTIFIED' END;

ALTER TABLE skill_gap
    ADD COLUMN posting_share NUMERIC(5,4),
    ADD COLUMN user_selected BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT chk_skill_gap_status
        CHECK (
            status IN (
                'IDENTIFIED',
                'NOT_IDENTIFIED'
            )
        ),
    ADD CONSTRAINT chk_skill_gap_posting_share
        CHECK (
            posting_share IS NULL
            OR posting_share BETWEEN 0 AND 1
        );
