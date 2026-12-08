// Request validation for the user flow (RESUME_ONLY_DESIGN §9). Pure functions,
// no I/O: each returns the cleaned value or throws a 400 HttpError.
import { HttpError } from "../middlewares/error.middleware";

const FAMILY_CODE = /^CF(0[1-9]|1[0-5])$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GENDERS = ["MALE", "FEMALE", "OTHER", "NOT_SPECIFIED"] as const;
// Resume free text sent to the AI Service (its own limit is 20,000 characters)
export const MAX_RESUME_TEXT = 20_000;

export type Gender = (typeof GENDERS)[number];

function bad(message: string): never {
  throw new HttpError(400, "VALIDATION_ERROR", message);
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function stringList(v: unknown, field: string, max: number): string[] {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== "string")) bad(`${field} must be a list of text`);
  const list = [...new Set((v as string[]).map((x) => x.trim()).filter(Boolean))];
  if (list.length > max) bad(`${field} allows at most ${max} items`);
  return list;
}

export function sessionId(v: unknown): string {
  if (typeof v !== "string" || !UUID.test(v)) {
    throw new HttpError(401, "SESSION_REQUIRED", "Missing or invalid X-Session-Id header");
  }
  return v.toLowerCase();
}

export function createSession(body: unknown): { majorId: number } {
  if (!isObject(body)) bad("Body must be a JSON object");
  // Ethics: nothing is stored without consent (RESUME_ONLY_DESIGN §3 step 0)
  if (body.consent !== true) bad("consent must be true");
  if (!Number.isInteger(body.major_id) || (body.major_id as number) < 1) bad("major_id must be a positive integer");
  return { majorId: body.major_id as number };
}

export function profile(body: unknown): { gender: Gender; targetFamilies: string[] } {
  if (!isObject(body)) bad("Body must be a JSON object");
  if (!GENDERS.includes(body.gender as Gender)) bad(`gender must be one of ${GENDERS.join(", ")}`);
  const targets = stringList(body.target_families, "target_families", 3);
  if (targets.length === 0) bad("target_families needs 1-3 career family codes");
  if (targets.some((c) => !FAMILY_CODE.test(c))) bad("target_families must be CF01-CF15");
  return { gender: body.gender as Gender, targetFamilies: targets };
}

export interface ResumeContent {
  skills_text: string;
  selected_skills: string[];
  projects: string[];
  experience: string[];
  certificates: string[];
}

/** The 5-step form without contact details (ADR 0013 §2: never sent to the server). */
export function resume(body: unknown): { content: ResumeContent; text: string } {
  if (!isObject(body) || !isObject(body.content)) bad("content must be a JSON object");
  const c = body.content;
  if (c.skills_text !== undefined && typeof c.skills_text !== "string") bad("skills_text must be text");
  const content: ResumeContent = {
    skills_text: ((c.skills_text as string | undefined) ?? "").trim(),
    selected_skills: stringList(c.selected_skills, "selected_skills", 200),
    projects: stringList(c.projects, "projects", 20),
    experience: stringList(c.experience, "experience", 20),
    certificates: stringList(c.certificates, "certificates", 20),
  };
  // Hypothesis 7.1 extracts from the free-text fields only; picked skills are not extraction
  const text = [content.skills_text, ...content.projects, ...content.experience, ...content.certificates].join("\n");
  if (text.length > MAX_RESUME_TEXT) bad(`Resume text allows at most ${MAX_RESUME_TEXT} characters`);
  if (!text.trim() && content.selected_skills.length === 0) bad("Resume is empty");
  return { content, text };
}

export function skillNames(body: unknown, min: number): string[] {
  if (!isObject(body)) bad("Body must be a JSON object");
  const skills = stringList(body.skills, "skills", 300);
  if (skills.length < min) bad(`skills needs at least ${min} item(s)`);
  return skills;
}

export function taskEvent(no: unknown, body: unknown): { taskNo: number; event: "start" | "finish"; success: boolean | null } {
  const taskNo = Number(no);
  if (!Number.isInteger(taskNo) || taskNo < 1 || taskNo > 4) bad("task number must be 1-4");
  if (!isObject(body) || (body.event !== "start" && body.event !== "finish")) bad("event must be start or finish");
  if (body.event === "finish" && typeof body.success !== "boolean") bad("finish needs success true/false");
  return { taskNo, event: body.event, success: body.event === "finish" ? (body.success as boolean) : null };
}

export function survey(body: unknown): { answers: { itemNo: number; score: number }[]; comment: string | null } {
  if (!isObject(body) || !Array.isArray(body.answers) || body.answers.length === 0) bad("answers must be a non-empty list");
  const answers = (body.answers as unknown[]).map((a) => {
    if (!isObject(a) || !Number.isInteger(a.item_no) || !Number.isInteger(a.score)) bad("each answer needs item_no and score");
    if ((a.score as number) < 1 || (a.score as number) > 5) bad("score must be 1-5");
    return { itemNo: a.item_no as number, score: a.score as number };
  });
  if (new Set(answers.map((a) => a.itemNo)).size !== answers.length) bad("item_no must not repeat");
  if (body.comment !== undefined && body.comment !== null && typeof body.comment !== "string") bad("comment must be text");
  const comment = typeof body.comment === "string" && body.comment.trim() ? body.comment.trim() : null;
  if (comment && comment.length > 2000) bad("comment allows at most 2000 characters");
  return { answers, comment };
}
