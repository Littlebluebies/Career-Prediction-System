-- =============================================================
-- 031_create_survey.sql
-- Satisfaction questionnaire part 3 (5-point scale, 3 dimensions), one row
-- per item so Cronbach's alpha and per-dimension means can be computed.
-- Replaces user_feedback (SUS), which the research no longer uses (ADR 0013 §5).
-- Items are inserted after the IOC review; part 4 is user_session.survey_comment.
-- =============================================================

DROP TABLE user_feedback;

CREATE TABLE survey_item (
    item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    item_no SMALLINT NOT NULL UNIQUE,

    dimension TEXT NOT NULL,

    item_text TEXT NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_survey_item_dimension
        CHECK (
            dimension IN (
                'CONTENT',
                'USABILITY',
                'USEFULNESS'
            )
        )
);

CREATE TABLE survey_answer (
    session_id UUID NOT NULL
        REFERENCES user_session(session_id)
        ON DELETE CASCADE,

    item_id BIGINT NOT NULL
        REFERENCES survey_item(item_id)
        ON DELETE RESTRICT,

    score SMALLINT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (session_id, item_id),

    CONSTRAINT chk_survey_answer_score
        CHECK (score BETWEEN 1 AND 5)
);
