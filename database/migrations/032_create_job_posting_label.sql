-- =============================================================
-- 032_create_job_posting_label.sql
-- Multi-label career family labels per job posting (ADR 0013 §6):
-- R1 / R2 = the two researchers labelling independently (Cohen's Kappa),
-- FINAL = the agreed label used to train the model.
-- =============================================================

CREATE TABLE job_posting_label (
    job_id BIGINT NOT NULL
        REFERENCES job_posting(job_id)
        ON DELETE CASCADE,

    career_family_id BIGINT NOT NULL
        REFERENCES career_family(career_family_id)
        ON DELETE RESTRICT,

    rater TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (job_id, career_family_id, rater),

    CONSTRAINT chk_job_posting_label_rater
        CHECK (
            rater IN (
                'R1',
                'R2',
                'FINAL'
            )
        )
);
