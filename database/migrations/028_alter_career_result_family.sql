-- =============================================================
-- 028_alter_career_result_family.sql
-- The model predicts career families (CF01-CF15), not ESCO occupations
-- (ADR 0013 §6). score = the model's 0-1 output for that family, shown as
-- a percentage; it is a match score, not an employment probability.
-- algorithm_version holds the model version.
-- =============================================================

ALTER TABLE career_result
    DROP CONSTRAINT uq_session_occupation_result,
    DROP CONSTRAINT chk_career_score,
    DROP COLUMN occupation_id,
    ADD COLUMN career_family_id BIGINT NOT NULL
        REFERENCES career_family(career_family_id)
        ON DELETE RESTRICT,
    ADD CONSTRAINT uq_session_family_result
        UNIQUE (session_id, career_family_id),
    ADD CONSTRAINT chk_career_score
        CHECK (
            score IS NULL
            OR score BETWEEN 0 AND 1
        );
