import { pool } from "../config/database";

// Repository Layer: read-only reference data for the forms (CLAUDE.md §12).

export async function listMajors(): Promise<{ major_id: number; branch_name: string; major_name: string }[]> {
  const r = await pool.query(
    "SELECT major_id::int, branch_name, major_name FROM major WHERE is_active ORDER BY branch_name, major_name",
  );
  return r.rows;
}

export async function listCareerFamilies(): Promise<{ family_code: string; family_name: string }[]> {
  const r = await pool.query("SELECT family_code, family_name FROM career_family WHERE is_active ORDER BY family_code");
  return r.rows;
}

/** Skills whose name or alias contains q (case-insensitive); canonical names first. */
export async function searchSkills(
  q: string,
  limit: number,
): Promise<{ skill_name: string; category: string; description: string | null }[]> {
  const r = await pool.query(
    `SELECT s.skill_name, s.category, s.description
     FROM skill s
     WHERE s.is_active AND (s.skill_name ILIKE $1
           OR EXISTS (SELECT 1 FROM skill_alias a WHERE a.skill_id = s.skill_id AND a.alias ILIKE $1))
     ORDER BY (s.skill_name ILIKE $2) DESC, length(s.skill_name), s.skill_name
     LIMIT $3`,
    [`%${q.replace(/[\\%_]/g, "\\$&")}%`, `${q.replace(/[\\%_]/g, "\\$&")}%`, limit],
  );
  return r.rows;
}

/** Questionnaire part 3 items in display order (empty until the IOC review is done). */
export async function listSurveyItems(): Promise<{ item_no: number; dimension: string; item_text: string }[]> {
  const r = await pool.query("SELECT item_no, dimension, item_text FROM survey_item WHERE is_active ORDER BY item_no");
  return r.rows;
}
