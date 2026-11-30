-- =============================================================
-- 024_alter_user_session_participant.sql
-- Fields of questionnaire part 1 / part 4 and the code the researcher
-- uses to note help requests (ADR 0013 §3, §5). No name or student ID.
-- =============================================================

ALTER TABLE user_session
    ADD COLUMN short_code TEXT,
    ADD COLUMN gender TEXT,
    ADD COLUMN survey_comment TEXT,
    ADD COLUMN completed_at TIMESTAMPTZ,
    ADD CONSTRAINT uq_user_session_short_code UNIQUE (short_code),
    ADD CONSTRAINT chk_user_session_short_code
        CHECK (short_code IS NULL OR short_code ~ '^[A-Z0-9]{6}$'),
    ADD CONSTRAINT chk_user_session_gender
        CHECK (
            gender IS NULL
            OR gender IN (
                'MALE',
                'FEMALE',
                'OTHER',
                'NOT_SPECIFIED'
            )
        );
