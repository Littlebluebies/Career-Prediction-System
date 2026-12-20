-- =============================================================
-- tests.sql — database tests (run by scripts/database/test.sh)
-- Sources: DATABASE_MIGRATION_PLAN §49 (Test 1-5), §73;
--          DATABASE.md §38, §59, §62; CLAUDE.md §6
--
-- Runs inside ONE transaction that is rolled back at the end,
-- on the throw-away database career_system_test.
-- Every check prints "INFO: PASS ..." or raises "FAIL ..." and stops.
-- =============================================================

BEGIN;
SET search_path TO career_system, public;

-- ---------- helpers (temporary, disappear with the session) ----------

CREATE FUNCTION pg_temp.check(ok boolean, label text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    IF ok IS TRUE THEN
        RAISE INFO 'PASS  %', label;
    ELSE
        RAISE EXCEPTION 'FAIL  %', label;
    END IF;
END $$;

-- Runs a statement that MUST fail with the given SQLSTATE:
--   23502 not_null_violation   23503 foreign_key_violation
--   23505 unique_violation     23514 check_violation
CREATE FUNCTION pg_temp.expect_error(stmt text, expected_state text, label text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    BEGIN
        EXECUTE stmt;
    EXCEPTION WHEN OTHERS THEN
        IF SQLSTATE = expected_state THEN
            RAISE INFO 'PASS  % (rejected: %)', label, SQLSTATE;
            RETURN;
        END IF;
        RAISE EXCEPTION 'FAIL  % (expected %, got %: %)', label, expected_state, SQLSTATE, SQLERRM;
    END;
    RAISE EXCEPTION 'FAIL  % (expected error %, but statement succeeded)', label, expected_state;
END $$;

-- =============================================================
-- Test 1 / 2 — Fresh database and migration order (MIG §49)
-- =============================================================

SELECT pg_temp.check(
    (SELECT count(*) FROM public.schema_migrations) = :expected_migrations,
    'T1 all migration files applied on a fresh database');

SELECT pg_temp.check(
    (SELECT array_agg(version ORDER BY applied_at, version) FROM public.schema_migrations)
  = (SELECT array_agg(version ORDER BY version) FROM public.schema_migrations),
    'T2 migrations applied in numeric order');

SELECT pg_temp.check(
    (SELECT count(*) FROM information_schema.schemata WHERE schema_name = 'career_system') = 1,
    'T2 schema career_system exists');

SELECT pg_temp.check(
    (SELECT array_agg(table_name::text ORDER BY table_name)
       FROM information_schema.tables
      WHERE table_schema = 'career_system' AND table_type = 'BASE TABLE')
  = ARRAY['career_family','career_result','dataset_version','job_posting','job_posting_label',
          'job_posting_skill','major','occupation','occupation_alias','occupation_skill',
          'resume','session_target_career','skill','skill_alias','skill_extraction',
          'skill_gap','survey_answer','survey_item','task_log','user_session','user_skill'],
    'T2 exactly the 21 tables of the resume-only schema (ADR 0013)');

-- =============================================================
-- Test 3 — Foreign keys (MIG §49)
-- =============================================================

SELECT pg_temp.check(
    (SELECT count(*) FROM information_schema.table_constraints
      WHERE constraint_schema = 'career_system' AND constraint_type = 'FOREIGN KEY') = 27,
    'T3 27 foreign keys exist');

SELECT pg_temp.expect_error(
    $$INSERT INTO occupation_skill (occupation_id, skill_id) VALUES (-1, (SELECT min(skill_id) FROM skill))$$,
    '23503', 'T3 occupation_skill cannot reference a missing occupation');

SELECT pg_temp.expect_error(
    $$INSERT INTO resume (session_id, content)
      VALUES ('00000000-0000-0000-0000-00000000dead', '{}')$$,
    '23503', 'T3 resume cannot reference a missing session');

SELECT pg_temp.expect_error(
    $$INSERT INTO skill_gap (result_id, skill_id, status) VALUES (-1, (SELECT min(skill_id) FROM skill), 'IDENTIFIED')$$,
    '23503', 'T3 skill_gap cannot reference a missing career_result');

SELECT pg_temp.expect_error(
    $$INSERT INTO job_posting (job_title, source, date_collected, dataset_version_id)
      VALUES ('x', 'test', NOW(), -1)$$,
    '23503', 'T3 job_posting cannot reference a missing dataset_version');

-- =============================================================
-- Test 4 — Constraints: PK, UNIQUE, NOT NULL, CHECK (MIG §49, §73)
-- =============================================================

-- one valid session used by the following checks
INSERT INTO user_session (session_id, major_id, expires_at)
VALUES ('00000000-0000-0000-0000-000000000001',
        (SELECT major_id FROM major WHERE major_name = 'Web Full Stack'),
        NOW() + INTERVAL '1 hour');

SELECT pg_temp.expect_error(
    $$INSERT INTO user_session (session_id, expires_at)
      VALUES ('00000000-0000-0000-0000-000000000001', NOW())$$,
    '23505', 'T4 PRIMARY KEY: duplicate session_id rejected');

SELECT pg_temp.expect_error(
    $$INSERT INTO major (branch_name, major_name) VALUES ('ครีเอทีฟมีเดียเทคโนโลยี', 'Web Full Stack')$$,
    '23505', 'T4 UNIQUE: duplicate (branch_name, major_name) rejected');

SELECT pg_temp.expect_error(
    $$INSERT INTO skill (skill_name, category) VALUES ('React', 'TECHNICAL')$$,
    '23505', 'T4 UNIQUE: duplicate skill_name rejected');

SELECT pg_temp.expect_error(
    $$INSERT INTO skill_alias (skill_id, alias) VALUES ((SELECT min(skill_id) FROM skill), 'ReactJS')$$,
    '23505', 'T4 UNIQUE: duplicate skill alias rejected');

INSERT INTO user_skill (session_id, skill_id, source)
VALUES ('00000000-0000-0000-0000-000000000001', (SELECT skill_id FROM skill WHERE skill_name = 'React'), 'SELECTED');

SELECT pg_temp.expect_error(
    $$INSERT INTO user_skill (session_id, skill_id, source)
      VALUES ('00000000-0000-0000-0000-000000000001', (SELECT skill_id FROM skill WHERE skill_name = 'React'), 'EXTRACTED')$$,
    '23505', 'T4 UNIQUE: same skill twice in one session rejected');

SELECT pg_temp.expect_error(
    $$INSERT INTO skill (skill_name) VALUES ('No Category')$$,
    '23502', 'T4 NOT NULL: skill.category required');

SELECT pg_temp.expect_error(
    $$INSERT INTO user_session (session_id) VALUES ('00000000-0000-0000-0000-000000000002')$$,
    '23502', 'T4 NOT NULL: user_session.expires_at required');

SELECT pg_temp.expect_error(
    $$INSERT INTO user_session (session_id, expires_at, status)
      VALUES ('00000000-0000-0000-0000-000000000003', NOW(), 'UNKNOWN')$$,
    '23514', 'T4 CHECK: invalid session status rejected');

SELECT pg_temp.expect_error(
    $$INSERT INTO skill (skill_name, category) VALUES ('Bad Category', 'MAGIC')$$,
    '23514', 'T4 CHECK: invalid skill category rejected');

SELECT pg_temp.expect_error(
    $$UPDATE user_skill SET confidence = 1.5 WHERE session_id = '00000000-0000-0000-0000-000000000001'$$,
    '23514', 'T4 CHECK: confidence outside 0-1 rejected');

SELECT pg_temp.expect_error(
    $$INSERT INTO user_skill (session_id, skill_id, source)
      VALUES ('00000000-0000-0000-0000-000000000001', (SELECT skill_id FROM skill WHERE skill_name = 'TypeScript'), 'PORTFOLIO')$$,
    '23514', 'T4 CHECK: user_skill source PORTFOLIO no longer exists');

SELECT pg_temp.expect_error(
    $$UPDATE user_skill SET evidence_level = 4 WHERE session_id = '00000000-0000-0000-0000-000000000001'$$,
    '23514', 'T4 CHECK: evidence_level outside 1-3 rejected (ADR 0016)');

SELECT pg_temp.check(
    (SELECT evidence_level IS NULL AND has_certificate = FALSE FROM user_skill
      WHERE session_id = '00000000-0000-0000-0000-000000000001'),
    'T4 DEFAULT: evidence_level NULL and has_certificate FALSE when not given');

SELECT pg_temp.expect_error(
    $$INSERT INTO career_result (session_id, career_family_id, rank_position)
      VALUES ('00000000-0000-0000-0000-000000000001', (SELECT min(career_family_id) FROM career_family), 0)$$,
    '23514', 'T4 CHECK: rank_position must be > 0');

SELECT pg_temp.expect_error(
    $$INSERT INTO career_result (session_id, career_family_id, rank_position, score)
      VALUES ('00000000-0000-0000-0000-000000000001', (SELECT min(career_family_id) FROM career_family), 1, 1.2)$$,
    '23514', 'T4 CHECK: career score above 1 rejected (model output is 0-1)');

SELECT pg_temp.expect_error(
    $$UPDATE user_session SET short_code = 'ab12' WHERE session_id = '00000000-0000-0000-0000-000000000001'$$,
    '23514', 'T4 CHECK: short_code must be 6 upper-case letters or digits');

SELECT pg_temp.expect_error(
    $$UPDATE user_session SET gender = 'X' WHERE session_id = '00000000-0000-0000-0000-000000000001'$$,
    '23514', 'T4 CHECK: invalid gender rejected');

SELECT pg_temp.expect_error(
    $$INSERT INTO session_target_career (session_id, career_family_id, choice_order)
      VALUES ('00000000-0000-0000-0000-000000000001', (SELECT min(career_family_id) FROM career_family), 4)$$,
    '23514', 'T4 CHECK: at most 3 target career families (choice_order 1-3)');

SELECT pg_temp.expect_error(
    $$INSERT INTO skill_extraction (session_id, skill_id, method)
      VALUES ('00000000-0000-0000-0000-000000000001', (SELECT min(skill_id) FROM skill), 'MANUAL')$$,
    '23514', 'T4 CHECK: extraction method is PROPOSED or BASELINE');

SELECT pg_temp.expect_error(
    $$INSERT INTO task_log (session_id, task_no) VALUES ('00000000-0000-0000-0000-000000000001', 5)$$,
    '23514', 'T4 CHECK: task_no must be 1-4');

SELECT pg_temp.expect_error(
    $$INSERT INTO task_log (session_id, task_no, started_at, finished_at)
      VALUES ('00000000-0000-0000-0000-000000000001', 1, NOW(), NOW() - INTERVAL '1 minute')$$,
    '23514', 'T4 CHECK: task cannot finish before it starts');

INSERT INTO survey_item (item_no, dimension, item_text) VALUES (1, 'USABILITY', 'synthetic item');

SELECT pg_temp.expect_error(
    $$INSERT INTO survey_answer (session_id, item_id, score)
      VALUES ('00000000-0000-0000-0000-000000000001', (SELECT item_id FROM survey_item WHERE item_no = 1), 6)$$,
    '23514', 'T4 CHECK: survey score must be 1-5');

SELECT pg_temp.expect_error(
    $$INSERT INTO survey_item (item_no, dimension, item_text) VALUES (2, 'DESIGN', 'x')$$,
    '23514', 'T4 CHECK: survey dimension is CONTENT, USABILITY or USEFULNESS');

-- =============================================================
-- Test 5 — Indexes (MIG §49, §38; DATABASE.md §39)
-- =============================================================

SELECT pg_temp.check(
    (SELECT array_agg(indexname::text ORDER BY indexname) FROM pg_indexes
      WHERE schemaname = 'career_system' AND indexname LIKE 'idx\_%')
  = ARRAY['idx_career_result_family','idx_career_result_rank','idx_career_result_session',
          'idx_job_posting_dataset_version','idx_job_posting_date','idx_job_posting_label_family',
          'idx_job_posting_occupation','idx_job_posting_skill_job','idx_job_posting_skill_skill',
          'idx_occupation_alias_occupation','idx_occupation_family','idx_occupation_skill_occupation',
          'idx_occupation_skill_skill','idx_session_target_family','idx_skill_extraction_skill',
          'idx_skill_gap_result','idx_survey_answer_item','idx_user_session_expires',
          'idx_user_session_major','idx_user_session_status','idx_user_skill_session',
          'idx_user_skill_skill'],
    'T5 all 22 indexes exist with the documented names');

-- The planner can use an index for a typical lookup (seq scan disabled to force the choice)
SET LOCAL enable_seqscan = off;
CREATE FUNCTION pg_temp.plan_uses(query text, index_name text) RETURNS boolean
LANGUAGE plpgsql AS $$
DECLARE
    line text;
BEGIN
    FOR line IN EXECUTE 'EXPLAIN ' || query LOOP
        IF position(index_name IN line) > 0 THEN
            RETURN TRUE;
        END IF;
    END LOOP;
    RETURN FALSE;
END $$;

SELECT pg_temp.check(
    pg_temp.plan_uses($$SELECT * FROM resume WHERE session_id = '00000000-0000-0000-0000-000000000001'$$,
                      'uq_resume_session'),
    'T5 resume lookup by session can use uq_resume_session');

SELECT pg_temp.check(
    pg_temp.plan_uses($$SELECT * FROM job_posting WHERE date_collected >= NOW() - INTERVAL '30 days'$$,
                      'idx_job_posting_date'),
    'T5 job_posting lookup by date can use idx_job_posting_date');
RESET enable_seqscan;

-- =============================================================
-- Relationships + cascade (DATABASE.md §38, §59, §62)
-- =============================================================

-- Build one complete chain of user data for session ...0001
INSERT INTO resume (session_id, content)
VALUES ('00000000-0000-0000-0000-000000000001', '{"projects": [{"title": "Synthetic project"}]}');

SELECT pg_temp.expect_error(
    $$INSERT INTO resume (session_id, content) VALUES ('00000000-0000-0000-0000-000000000001', '{}')$$,
    '23505', 'T4 UNIQUE: one resume per session');

SELECT pg_temp.expect_error(
    $$UPDATE resume SET content = '[]'$$,
    '23514', 'T4 CHECK: resume content must be a JSON object');

INSERT INTO session_target_career (session_id, career_family_id, choice_order)
SELECT '00000000-0000-0000-0000-000000000001', career_family_id, 1
FROM career_family WHERE family_code = 'CF10';

INSERT INTO skill_extraction (session_id, skill_id, method)
SELECT '00000000-0000-0000-0000-000000000001', skill_id, m
FROM skill, (VALUES ('PROPOSED'), ('BASELINE')) AS v(m)
WHERE skill_name = 'React';

INSERT INTO dataset_version (dataset_name, version_name) VALUES ('test', 'v0');

INSERT INTO career_result (session_id, career_family_id, rank_position, score, algorithm_version, dataset_version_id)
SELECT '00000000-0000-0000-0000-000000000001', career_family_id, 1, 0.8, 'test', (SELECT dataset_version_id FROM dataset_version WHERE dataset_name = 'test')
FROM career_family WHERE family_code = 'CF10';

INSERT INTO skill_gap (result_id, skill_id, status, posting_share, user_selected)
SELECT cr.result_id, s.skill_id, 'NOT_IDENTIFIED', 0.65, TRUE
FROM career_result cr, skill s
WHERE cr.session_id = '00000000-0000-0000-0000-000000000001' AND s.skill_name = 'TypeScript';

INSERT INTO task_log (session_id, task_no, finished_at, success)
VALUES ('00000000-0000-0000-0000-000000000001', 1, NOW(), TRUE);

INSERT INTO survey_answer (session_id, item_id, score)
SELECT '00000000-0000-0000-0000-000000000001', item_id, 4 FROM survey_item WHERE item_no = 1;

INSERT INTO job_posting (job_title, source, date_collected) VALUES ('Synthetic Web Developer', 'test', NOW());

INSERT INTO job_posting_label (job_id, career_family_id, rater)
SELECT j.job_id, cf.career_family_id, r
FROM job_posting j, career_family cf, (VALUES ('R1'), ('R2'), ('FINAL')) AS v(r)
WHERE j.job_title = 'Synthetic Web Developer' AND cf.family_code IN ('CF10', 'CF11');

SELECT pg_temp.expect_error(
    $$INSERT INTO job_posting_label (job_id, career_family_id, rater)
      SELECT job_id, (SELECT min(career_family_id) FROM career_family), 'R3' FROM job_posting$$,
    '23514', 'T4 CHECK: posting label rater is R1, R2 or FINAL');

SELECT pg_temp.check(
    (SELECT count(*) FROM resume WHERE session_id = '00000000-0000-0000-0000-000000000001') = 1
    AND (SELECT count(*) FROM session_target_career) = 1
    AND (SELECT count(*) FROM skill_extraction) = 2
    AND (SELECT count(*) FROM skill_gap) = 1
    AND (SELECT count(*) FROM task_log) = 1
    AND (SELECT count(*) FROM survey_answer) = 1
    AND (SELECT count(*) FROM job_posting_label) = 6,
    'REL session -> resume / targets / extraction / result -> gap / tasks / survey; posting -> labels');

-- Wording rule (ADR 0013 §7): there is no "missing skill" status
SELECT pg_temp.expect_error(
    $$UPDATE skill_gap SET status = 'MISSING'$$,
    '23514', 'RULE skill_gap status cannot claim a skill is MISSING (only NOT_IDENTIFIED)');

-- RESTRICT: knowledge in use cannot be deleted (DATABASE.md §38)
SELECT pg_temp.expect_error(
    $$DELETE FROM skill WHERE skill_name = 'React'$$,
    '23503', 'DELETE RESTRICT: skill used by user_skill cannot be deleted');

SELECT pg_temp.expect_error(
    $$DELETE FROM career_family WHERE family_code = 'CF10'$$,
    '23503', 'DELETE RESTRICT: career family used by results and labels cannot be deleted');

SELECT pg_temp.expect_error(
    $$DELETE FROM survey_item WHERE item_no = 1$$,
    '23503', 'DELETE RESTRICT: answered survey item cannot be deleted');

-- CASCADE: deleting a posting removes its labels
DELETE FROM job_posting WHERE job_title = 'Synthetic Web Developer';
SELECT pg_temp.check(
    (SELECT count(*) FROM job_posting_label) = 0,
    'DELETE CASCADE: posting deletion removes its labels');

-- CASCADE: deleting the session removes all temporary user data
DELETE FROM user_session WHERE session_id = '00000000-0000-0000-0000-000000000001';

SELECT pg_temp.check(
    (SELECT count(*) FROM resume) = 0
    AND (SELECT count(*) FROM session_target_career) = 0
    AND (SELECT count(*) FROM user_skill) = 0
    AND (SELECT count(*) FROM skill_extraction) = 0
    AND (SELECT count(*) FROM career_result) = 0
    AND (SELECT count(*) FROM skill_gap) = 0
    AND (SELECT count(*) FROM task_log) = 0
    AND (SELECT count(*) FROM survey_answer) = 0,
    'DELETE CASCADE: session deletion removes all temporary user data');

SELECT pg_temp.check(
    (SELECT count(*) FROM skill) = 24
    AND (SELECT count(*) FROM occupation) = 9
    AND (SELECT count(*) FROM survey_item) = 1
    AND (SELECT count(*) FROM dataset_version) = 1,
    'DELETE CASCADE: skill / occupation / survey item / dataset knowledge is kept');

-- SET NULL: deleting a major keeps sessions (major is context only)
INSERT INTO user_session (session_id, major_id, expires_at)
VALUES ('00000000-0000-0000-0000-000000000004',
        (SELECT major_id FROM major WHERE major_name = 'Game Development'), NOW());
DELETE FROM major WHERE major_name = 'Game Development';
SELECT pg_temp.check(
    (SELECT major_id FROM user_session WHERE session_id = '00000000-0000-0000-0000-000000000004') IS NULL,
    'DELETE SET NULL: session survives major deletion with major_id = NULL');

-- =============================================================
-- Development seed rules (MIG §44-48, IMPLEMENTATION_PLAN §5.4)
-- Re-checked after rollback-safe changes above, so use seeded totals.
-- =============================================================

SELECT pg_temp.check(
    (SELECT count(DISTINCT branch_name) FROM major) = 4,
    'SEED 4 faculty branches');

SELECT pg_temp.check(
    (SELECT count(*) FROM career_family) = 15,
    'SEED 15 career families');

SELECT pg_temp.check(
    (SELECT count(*) FROM skill_alias) >= 1 AND (SELECT count(*) FROM occupation_alias) >= 1,
    'SEED sample skill and occupation aliases');

SELECT pg_temp.check(
    NOT EXISTS (SELECT 1 FROM occupation WHERE source IS DISTINCT FROM 'DEMO / DEVELOPMENT DATA'),
    'SEED every occupation is labelled DEMO / DEVELOPMENT DATA');

SELECT pg_temp.check(
    (SELECT count(*) FROM occupation_skill) = 0,
    'SEED no occupation_skill importance/demand invented without methodology');

ROLLBACK;
