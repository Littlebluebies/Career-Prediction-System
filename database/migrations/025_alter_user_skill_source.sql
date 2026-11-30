-- =============================================================
-- 025_alter_user_skill_source.sql
-- Where a confirmed skill came from, now that Portfolio is gone (ADR 0013 §2):
--   SELECTED  = picked from the skill list in the form
--   EXTRACTED = found in the resume text and kept by the user
--   ADDED     = added by the user on the confirm page
-- =============================================================

ALTER TABLE user_skill
    DROP CONSTRAINT chk_user_skill_source;

UPDATE user_skill SET source = 'EXTRACTED';

ALTER TABLE user_skill
    ADD CONSTRAINT chk_user_skill_source
        CHECK (
            source IN (
                'SELECTED',
                'EXTRACTED',
                'ADDED'
            )
        );
