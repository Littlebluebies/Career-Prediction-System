-- =============================================================
-- 023_alter_resume_form_content.sql
-- Resume comes from the 5-step web form, not a file upload (ADR 0013 §2).
-- content = projects / experience / certificates / typed skills as JSON.
-- Contact details (name, phone, e-mail) are never sent to the database.
-- One resume per session.
-- =============================================================

ALTER TABLE resume
    DROP CONSTRAINT chk_resume_status,
    DROP COLUMN file_name,
    DROP COLUMN file_type,
    DROP COLUMN file_size_bytes,
    DROP COLUMN storage_reference,
    DROP COLUMN extracted_text,
    DROP COLUMN processing_status,
    ADD COLUMN content JSONB NOT NULL,
    ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ADD CONSTRAINT chk_resume_content_object
        CHECK (jsonb_typeof(content) = 'object');

-- the unique constraint's index replaces idx_resume_session (021)
DROP INDEX idx_resume_session;

ALTER TABLE resume
    ADD CONSTRAINT uq_resume_session UNIQUE (session_id);
