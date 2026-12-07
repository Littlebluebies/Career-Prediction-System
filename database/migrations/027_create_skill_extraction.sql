-- =============================================================
-- 027_create_skill_extraction.sql
-- Skills found in the resume BEFORE the user edits them, by both methods,
-- so hypothesis 7.1 can compare them with the reference list (ADR 0013 §4).
-- =============================================================

CREATE TABLE skill_extraction (
    session_id UUID NOT NULL
        REFERENCES user_session(session_id)
        ON DELETE CASCADE,

    skill_id BIGINT NOT NULL
        REFERENCES skill(skill_id)
        ON DELETE RESTRICT,

    method TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (session_id, skill_id, method),

    CONSTRAINT chk_skill_extraction_method
        CHECK (
            method IN (
                'PROPOSED',
                'BASELINE'
            )
        )
);
