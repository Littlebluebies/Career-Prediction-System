import type { PoolClient } from "pg";

import { pool } from "../config/database";
import type { EvidenceLevel, GapStatus, SkillSource } from "../services/session.rules";
import type { Gender, ResumeContent } from "../validators/session.validators";

// Repository Layer: every SQL statement of the user flow (CLAUDE.md §12).
// Functions taking a PoolClient run inside the caller's transaction.

type Db = PoolClient | typeof pool;

export interface SessionRow {
  session_id: string;
  short_code: string;
  status: string;
  expires_at: Date;
}

export async function findMajor(majorId: number): Promise<boolean> {
  const r = await pool.query("SELECT 1 FROM major WHERE major_id = $1 AND is_active", [majorId]);
  return r.rowCount === 1;
}

/** Inserts a session; returns false when the short code is already taken (caller retries). */
export async function insertSession(
  sessionId: string,
  majorId: number,
  shortCode: string,
  retentionDays: number,
): Promise<boolean> {
  const r = await pool.query(
    `INSERT INTO user_session (session_id, major_id, consent_given, consent_given_at, expires_at, short_code)
     VALUES ($1, $2, TRUE, NOW(), NOW() + make_interval(days => $3), $4)
     ON CONFLICT (short_code) DO NOTHING`,
    [sessionId, majorId, retentionDays, shortCode],
  );
  return r.rowCount === 1;
}

export async function findSession(sessionId: string): Promise<SessionRow | null> {
  const r = await pool.query<SessionRow>(
    "SELECT session_id, short_code, status, expires_at FROM user_session WHERE session_id = $1",
    [sessionId],
  );
  return r.rows[0] ?? null;
}

export async function saveProfile(db: Db, sessionId: string, gender: Gender, familyCodes: string[]): Promise<number> {
  await db.query("UPDATE user_session SET gender = $2 WHERE session_id = $1", [sessionId, gender]);
  await db.query("DELETE FROM session_target_career WHERE session_id = $1", [sessionId]);
  const r = await db.query(
    `INSERT INTO session_target_career (session_id, career_family_id, choice_order)
     SELECT $1, cf.career_family_id, t.ord
     FROM unnest($2::text[]) WITH ORDINALITY AS t(code, ord)
     JOIN career_family cf ON cf.family_code = t.code`,
    [sessionId, familyCodes],
  );
  return r.rowCount ?? 0;
}

/** skill_name -> {id, category} for the names that exist (canonical names only). */
export async function skillsByName(db: Db, names: string[]): Promise<Map<string, { id: number; category: string }>> {
  const r = await db.query<{ skill_id: string; skill_name: string; category: string }>(
    "SELECT skill_id, skill_name, category FROM skill WHERE skill_name = ANY($1::text[]) AND is_active",
    [names],
  );
  return new Map(r.rows.map((x) => [x.skill_name, { id: Number(x.skill_id), category: x.category }]));
}

export async function saveResume(db: Db, sessionId: string, content: ResumeContent): Promise<void> {
  await db.query(
    `INSERT INTO resume (session_id, content) VALUES ($1, $2)
     ON CONFLICT (session_id) DO UPDATE SET content = EXCLUDED.content, updated_at = NOW()`,
    [sessionId, JSON.stringify(content)],
  );
}

export async function saveExtraction(
  db: Db,
  sessionId: string,
  method: "PROPOSED" | "BASELINE",
  skillIds: number[],
): Promise<void> {
  await db.query("DELETE FROM skill_extraction WHERE session_id = $1 AND method = $2", [sessionId, method]);
  await db.query(
    `INSERT INTO skill_extraction (session_id, skill_id, method)
     SELECT $1, unnest($2::bigint[]), $3`,
    [sessionId, skillIds, method],
  );
}

export async function findResumeContent(db: Db, sessionId: string): Promise<ResumeContent | null> {
  const r = await db.query<{ content: ResumeContent }>("SELECT content FROM resume WHERE session_id = $1", [sessionId]);
  return r.rows[0]?.content ?? null;
}

export async function findProposedExtraction(db: Db, sessionId: string): Promise<string[]> {
  const r = await db.query<{ skill_name: string }>(
    `SELECT s.skill_name FROM skill_extraction e JOIN skill s USING (skill_id)
     WHERE e.session_id = $1 AND e.method = 'PROPOSED'`,
    [sessionId],
  );
  return r.rows.map((x) => x.skill_name);
}

export async function saveUserSkills(
  db: Db,
  sessionId: string,
  skills: { id: number; source: SkillSource; level: EvidenceLevel; hasCertificate: boolean }[],
): Promise<void> {
  await db.query("DELETE FROM user_skill WHERE session_id = $1", [sessionId]);
  await db.query(
    `INSERT INTO user_skill (session_id, skill_id, source, evidence_level, has_certificate)
     SELECT $1, t.id, t.source, t.level, t.cert
     FROM unnest($2::bigint[], $3::text[], $4::smallint[], $5::boolean[]) AS t(id, source, level, cert)`,
    [sessionId, skills.map((s) => s.id), skills.map((s) => s.source), skills.map((s) => s.level), skills.map((s) => s.hasCertificate)],
  );
}

/** Replaces the session's results; skill_gap rows go with them (ON DELETE CASCADE). */
export async function saveResults(
  db: Db,
  sessionId: string,
  modelVersion: string,
  results: { familyCode: string; rank: number; score: number; gap: { skillId: number; status: GapStatus; share: number }[] }[],
): Promise<void> {
  await db.query("DELETE FROM career_result WHERE session_id = $1", [sessionId]);
  for (const res of results) {
    const r = await db.query<{ result_id: string }>(
      `INSERT INTO career_result (session_id, career_family_id, rank_position, score, algorithm_version)
       SELECT $1, career_family_id, $3, $4, $5 FROM career_family WHERE family_code = $2
       RETURNING result_id`,
      [sessionId, res.familyCode, res.rank, res.score, modelVersion],
    );
    await db.query(
      `INSERT INTO skill_gap (result_id, skill_id, status, posting_share)
       SELECT $1, t.skill_id, t.status, t.share
       FROM unnest($2::bigint[], $3::text[], $4::numeric[]) AS t(skill_id, status, share)`,
      [r.rows[0].result_id, res.gap.map((g) => g.skillId), res.gap.map((g) => g.status), res.gap.map((g) => g.share)],
    );
  }
}

export interface ResultRow {
  rank_position: number;
  family_code: string;
  family_name: string;
  score: string;
  algorithm_version: string;
  skill_name: string | null;
  category: string | null;
  status: GapStatus | null;
  posting_share: string | null;
  user_selected: boolean | null;
  evidence_level: EvidenceLevel | null;
  has_certificate: boolean | null;
}

/** One row per (result, gap skill), ordered for the result page. */
export async function findResults(sessionId: string): Promise<ResultRow[]> {
  const r = await pool.query<ResultRow>(
    `SELECT cr.rank_position, cf.family_code, cf.family_name, cr.score, cr.algorithm_version,
            s.skill_name, s.category, g.status, g.posting_share, g.user_selected,
            us.evidence_level, us.has_certificate
     FROM career_result cr
     JOIN career_family cf USING (career_family_id)
     LEFT JOIN skill_gap g ON g.result_id = cr.result_id
     LEFT JOIN skill s ON s.skill_id = g.skill_id
     LEFT JOIN user_skill us ON us.session_id = cr.session_id AND us.skill_id = g.skill_id
     WHERE cr.session_id = $1
     ORDER BY cr.rank_position, g.posting_share DESC NULLS LAST, s.skill_name`,
    [sessionId],
  );
  return r.rows;
}

/** Task 4: marks the gap skills the user wants to develop; returns how many matched. */
export async function saveGapSelection(sessionId: string, skillNames: string[]): Promise<number> {
  const r = await pool.query(
    `UPDATE skill_gap g SET user_selected = (s.skill_name = ANY($2::text[]))
     FROM career_result cr, skill s
     WHERE g.result_id = cr.result_id AND s.skill_id = g.skill_id AND cr.session_id = $1
     RETURNING user_selected`,
    [sessionId, skillNames],
  );
  return r.rows.filter((x) => x.user_selected).length;
}

export async function startTask(sessionId: string, taskNo: number): Promise<void> {
  await pool.query(
    `INSERT INTO task_log (session_id, task_no) VALUES ($1, $2)
     ON CONFLICT (session_id, task_no)
     DO UPDATE SET started_at = NOW(), finished_at = NULL, success = NULL`,
    [sessionId, taskNo],
  );
}

/** Returns false when the task was never started. */
export async function finishTask(sessionId: string, taskNo: number, success: boolean): Promise<boolean> {
  const r = await pool.query(
    "UPDATE task_log SET finished_at = NOW(), success = $3 WHERE session_id = $1 AND task_no = $2",
    [sessionId, taskNo, success],
  );
  return r.rowCount === 1;
}

/** item_no -> item_id of the active questionnaire items. */
export async function activeSurveyItems(): Promise<Map<number, number>> {
  const r = await pool.query<{ item_no: number; item_id: string }>(
    "SELECT item_no, item_id FROM survey_item WHERE is_active",
  );
  return new Map(r.rows.map((x) => [x.item_no, Number(x.item_id)]));
}

export async function saveSurvey(
  db: Db,
  sessionId: string,
  answers: { itemId: number; score: number }[],
  comment: string | null,
): Promise<void> {
  await db.query(
    `INSERT INTO survey_answer (session_id, item_id, score)
     SELECT $1, t.item_id, t.score FROM unnest($2::bigint[], $3::smallint[]) AS t(item_id, score)
     ON CONFLICT (session_id, item_id) DO UPDATE SET score = EXCLUDED.score`,
    [sessionId, answers.map((a) => a.itemId), answers.map((a) => a.score)],
  );
  await db.query(
    "UPDATE user_session SET survey_comment = $2, completed_at = NOW(), status = 'COMPLETED' WHERE session_id = $1",
    [sessionId, comment],
  );
}
