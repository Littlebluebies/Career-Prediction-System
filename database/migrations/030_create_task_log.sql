-- =============================================================
-- 030_create_task_log.sql
-- Usage test record (research instrument 12.2.3): 4 tasks per session,
-- time used, success, and help requests noted by the researcher (ADR 0013 §5).
-- =============================================================

CREATE TABLE task_log (
    session_id UUID NOT NULL
        REFERENCES user_session(session_id)
        ON DELETE CASCADE,

    task_no SMALLINT NOT NULL,

    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    finished_at TIMESTAMPTZ,

    success BOOLEAN,

    help_requested BOOLEAN NOT NULL DEFAULT FALSE,

    PRIMARY KEY (session_id, task_no),

    CONSTRAINT chk_task_log_task_no
        CHECK (task_no BETWEEN 1 AND 4),

    CONSTRAINT chk_task_log_finished
        CHECK (finished_at IS NULL OR finished_at >= started_at)
);
