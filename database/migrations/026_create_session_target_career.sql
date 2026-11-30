-- =============================================================
-- 026_create_session_target_career.sql
-- Target career families from questionnaire part 2, answered before the
-- result is shown; used only for Hit@3, never as model input (ADR 0013 §3).
-- choice_order 1-3 + UNIQUE limits a session to 3 targets.
-- =============================================================

CREATE TABLE session_target_career (
    session_id UUID NOT NULL
        REFERENCES user_session(session_id)
        ON DELETE CASCADE,

    career_family_id BIGINT NOT NULL
        REFERENCES career_family(career_family_id)
        ON DELETE RESTRICT,

    choice_order SMALLINT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (session_id, career_family_id),

    CONSTRAINT uq_session_target_order
        UNIQUE (session_id, choice_order),

    CONSTRAINT chk_session_target_order
        CHECK (choice_order BETWEEN 1 AND 3)
);
