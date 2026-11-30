-- =============================================================
-- 033_create_indexes_resume_only.sql
-- Lookups on foreign keys that are not the first column of a key (ADR 0013 §8)
-- =============================================================

CREATE INDEX idx_career_result_family ON career_result(career_family_id);
CREATE INDEX idx_session_target_family ON session_target_career(career_family_id);
CREATE INDEX idx_skill_extraction_skill ON skill_extraction(skill_id);
CREATE INDEX idx_survey_answer_item ON survey_answer(item_id);
CREATE INDEX idx_job_posting_label_family ON job_posting_label(career_family_id, rater);
