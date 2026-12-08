import { pool } from "../config/database";

// Repository Layer: researcher pages (RESUME_ONLY_DESIGN §7). Read-only except help requests.
// "Program" = major.branch_name: the 4 programmes of the quota sample (thesis §12.1).
// A session counts as finished when task 4 has a finish time.

const FINISHED = `EXISTS (SELECT 1 FROM task_log t WHERE t.session_id = us.session_id AND t.task_no = 4 AND t.finished_at IS NOT NULL)`;

export async function quota(): Promise<{ program: string; started: number; finished: number }[]> {
  const r = await pool.query(
    `SELECT m.branch_name AS program,
            count(us.session_id)::int AS started,
            count(us.session_id) FILTER (WHERE ${FINISHED})::int AS finished
     FROM major m
     LEFT JOIN user_session us ON us.major_id = m.major_id AND us.status <> 'DELETED'
     WHERE m.is_active
     GROUP BY m.branch_name
     ORDER BY m.branch_name`,
  );
  return r.rows;
}

export interface HitRow {
  program: string | null;
  gender: string | null;
  grouping: "ALL" | "PROGRAM" | "GENDER";
  sessions: number;
  hits: number;
}

/** Hit@3: a target family is among the 3 recommended ones (thesis §9.2.3), overall / by programme / by gender. */
export async function hitAt3(): Promise<HitRow[]> {
  const r = await pool.query(
    `WITH s AS (
       SELECT m.branch_name, coalesce(us.gender, 'NOT_SPECIFIED') AS gender,
              EXISTS (SELECT 1 FROM session_target_career t
                      JOIN career_result cr ON cr.session_id = t.session_id AND cr.career_family_id = t.career_family_id
                      WHERE t.session_id = us.session_id) AS hit
       FROM user_session us JOIN major m USING (major_id)
       WHERE EXISTS (SELECT 1 FROM career_result cr WHERE cr.session_id = us.session_id)
         AND EXISTS (SELECT 1 FROM session_target_career t WHERE t.session_id = us.session_id)
     )
     SELECT CASE WHEN GROUPING(branch_name) = 0 THEN branch_name END AS program,
            CASE WHEN GROUPING(gender) = 0 THEN gender END AS gender,
            CASE WHEN GROUPING(branch_name) = 0 THEN 'PROGRAM' WHEN GROUPING(gender) = 0 THEN 'GENDER' ELSE 'ALL' END AS grouping,
            count(*)::int AS sessions, count(*) FILTER (WHERE hit)::int AS hits
     FROM s
     GROUP BY GROUPING SETS ((), (branch_name), (gender))
     ORDER BY 3, 1, 2`,
  );
  return r.rows;
}

/** H3 part 1: sessions that finished all 4 tasks successfully without help. */
export async function taskSummary(): Promise<{
  sessions: number;
  all_success_no_help: number;
  tasks: { task_no: number; finished: number; success: number; help: number; avg_seconds: number | null }[];
}> {
  const totals = await pool.query(
    `SELECT count(*)::int AS sessions,
            count(*) FILTER (WHERE ok)::int AS all_success_no_help
     FROM (SELECT session_id, bool_and(success) AND NOT bool_or(help_requested) AS ok
           FROM task_log WHERE finished_at IS NOT NULL
           GROUP BY session_id HAVING count(*) = 4) x`,
  );
  const tasks = await pool.query(
    `SELECT task_no::int,
            count(*) FILTER (WHERE finished_at IS NOT NULL)::int AS finished,
            count(*) FILTER (WHERE success)::int AS success,
            count(*) FILTER (WHERE help_requested)::int AS help,
            round(avg(extract(epoch FROM finished_at - started_at)))::float AS avg_seconds
     FROM task_log GROUP BY task_no ORDER BY task_no`,
  );
  return { ...totals.rows[0], tasks: tasks.rows };
}

/** H3 part 2: mean satisfaction per dimension (Best, 1977 bands are read on the page). */
export async function satisfaction(): Promise<{ dimension: string; respondents: number; mean: number | null }[]> {
  const r = await pool.query(
    `SELECT i.dimension, count(DISTINCT a.session_id)::int AS respondents, round(avg(a.score), 2)::float AS mean
     FROM survey_item i LEFT JOIN survey_answer a USING (item_id)
     WHERE i.is_active
     GROUP BY i.dimension ORDER BY i.dimension`,
  );
  return r.rows;
}

/** Notes that the participant with this on-screen code asked for help in a task. */
export async function markHelp(shortCode: string, taskNo: number): Promise<boolean> {
  const r = await pool.query(
    `INSERT INTO task_log (session_id, task_no, help_requested)
     SELECT session_id, $2, TRUE FROM user_session WHERE short_code = $1
     ON CONFLICT (session_id, task_no) DO UPDATE SET help_requested = TRUE`,
    [shortCode, taskNo],
  );
  return r.rowCount === 1;
}

// ---------------------------------------------------------------- CSV exports (short_code, never a name)

export const EXPORTS = {
  sessions: {
    columns: ["short_code", "program", "major", "gender", "created_at", "completed_at",
      "target_1", "target_2", "target_3", "result_1", "score_1", "result_2", "score_2", "result_3", "score_3",
      "hit_at_3", "model_version", "survey_comment"],
    sql: `SELECT us.short_code, m.branch_name AS program, m.major_name AS major, us.gender, us.created_at, us.completed_at,
                 t.codes[1] AS target_1, t.codes[2] AS target_2, t.codes[3] AS target_3,
                 r.codes[1] AS result_1, r.scores[1] AS score_1, r.codes[2] AS result_2, r.scores[2] AS score_2,
                 r.codes[3] AS result_3, r.scores[3] AS score_3,
                 CASE WHEN t.codes IS NULL OR r.codes IS NULL THEN NULL ELSE t.codes && r.codes END AS hit_at_3,
                 r.model_version, us.survey_comment
          FROM user_session us JOIN major m USING (major_id)
          LEFT JOIN LATERAL (SELECT array_agg(cf.family_code ORDER BY st.choice_order) AS codes
                             FROM session_target_career st JOIN career_family cf USING (career_family_id)
                             WHERE st.session_id = us.session_id) t ON TRUE
          LEFT JOIN LATERAL (SELECT array_agg(cf.family_code ORDER BY cr.rank_position) AS codes,
                                    array_agg(cr.score ORDER BY cr.rank_position) AS scores,
                                    max(cr.algorithm_version) AS model_version
                             FROM career_result cr JOIN career_family cf USING (career_family_id)
                             WHERE cr.session_id = us.session_id) r ON TRUE
          WHERE us.status <> 'DELETED'
          ORDER BY us.created_at`,
  },
  tasks: {
    columns: ["short_code", "program", "task_no", "started_at", "finished_at", "seconds", "success", "help_requested"],
    sql: `SELECT us.short_code, m.branch_name AS program, t.task_no, t.started_at, t.finished_at,
                 round(extract(epoch FROM t.finished_at - t.started_at)) AS seconds, t.success, t.help_requested
          FROM task_log t JOIN user_session us USING (session_id) JOIN major m USING (major_id)
          ORDER BY us.created_at, t.task_no`,
  },
  survey: {
    columns: ["short_code", "program", "gender", "item_no", "dimension", "score"],
    sql: `SELECT us.short_code, m.branch_name AS program, us.gender, i.item_no, i.dimension, a.score
          FROM survey_answer a JOIN survey_item i USING (item_id)
          JOIN user_session us USING (session_id) JOIN major m USING (major_id)
          ORDER BY us.created_at, i.item_no`,
  },
  // H1: resume free text + both extraction results, before the user edited anything
  extraction: {
    columns: ["short_code", "program", "resume_text", "proposed", "baseline", "confirmed"],
    sql: `SELECT us.short_code, m.branch_name AS program,
                 concat_ws(E'\\n', nullif(r.content->>'skills_text', ''),
                   (SELECT string_agg(x, E'\\n') FROM jsonb_array_elements_text(r.content->'projects') x),
                   (SELECT string_agg(x, E'\\n') FROM jsonb_array_elements_text(r.content->'experience') x),
                   (SELECT string_agg(x, E'\\n') FROM jsonb_array_elements_text(r.content->'certificates') x)) AS resume_text,
                 (SELECT string_agg(s.skill_name, '|' ORDER BY s.skill_name) FROM skill_extraction e JOIN skill s USING (skill_id)
                  WHERE e.session_id = us.session_id AND e.method = 'PROPOSED') AS proposed,
                 (SELECT string_agg(s.skill_name, '|' ORDER BY s.skill_name) FROM skill_extraction e JOIN skill s USING (skill_id)
                  WHERE e.session_id = us.session_id AND e.method = 'BASELINE') AS baseline,
                 (SELECT string_agg(s.skill_name, '|' ORDER BY s.skill_name) FROM user_skill u JOIN skill s USING (skill_id)
                  WHERE u.session_id = us.session_id) AS confirmed
          FROM resume r JOIN user_session us USING (session_id) JOIN major m USING (major_id)
          ORDER BY us.created_at`,
  },
} as const;

export type ExportName = keyof typeof EXPORTS;

export async function exportRows(name: ExportName): Promise<Record<string, unknown>[]> {
  return (await pool.query(EXPORTS[name].sql)).rows;
}
