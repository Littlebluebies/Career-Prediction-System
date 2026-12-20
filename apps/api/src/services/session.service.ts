import { randomUUID } from "node:crypto";

import * as ai from "../clients/python.client";
import { pool, withTransaction } from "../config/database";
import { HttpError } from "../middlewares/error.middleware";
import * as repo from "../repositories/session.repository";
import type { Gender, ResumeContent } from "../validators/session.validators";
import { type EvidenceCounts, type EvidenceLevel, evidenceLevel, gapStatus, shortCode, skillSource, skillType } from "./session.rules";

// Service Layer: the user flow of RESUME_ONLY_DESIGN §3 (steps 0-7).

// ponytail: fixed retention for the study period; make it an env var if the ethics approval sets another
const RETENTION_DAYS = 180;
const TOP_FAMILIES = 3;

export async function createSession(majorId: number): Promise<{ session_id: string; short_code: string }> {
  if (!(await repo.findMajor(majorId))) throw new HttpError(400, "VALIDATION_ERROR", "Unknown major_id");
  const sessionId = randomUUID();
  // 36^6 codes: a clash is very rare, so a few retries are plenty
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = shortCode();
    if (await repo.insertSession(sessionId, majorId, code, RETENTION_DAYS)) {
      return { session_id: sessionId, short_code: code };
    }
  }
  throw new Error("Could not allocate a unique short code");
}

/** Throws 401/410 unless the session exists and can still be used. */
export async function requireSession(sessionId: string): Promise<repo.SessionRow> {
  const s = await repo.findSession(sessionId);
  if (!s) throw new HttpError(401, "SESSION_NOT_FOUND", "Session not found");
  if (s.status === "DELETED" || s.status === "EXPIRED" || s.expires_at < new Date()) {
    throw new HttpError(410, "SESSION_EXPIRED", "Session has expired");
  }
  return s;
}

export async function saveProfile(sessionId: string, gender: Gender, families: string[]): Promise<void> {
  await withTransaction(async (db) => {
    const saved = await repo.saveProfile(db, sessionId, gender, families);
    if (saved !== families.length) throw new HttpError(400, "VALIDATION_ERROR", "Unknown career family code");
  });
}

export interface SuggestedSkill {
  skill_name: string;
  category: string;
  type: "HARD" | "SOFT";
  source: "SELECTED" | "EXTRACTED";
  evidence_level: EvidenceLevel;
  has_certificate: boolean;
  /** items of each resume section mentioning the skill; null = none (ADR 0016) */
  evidence: EvidenceCounts | null;
}

const sectionsOf = (c: ResumeContent): ai.ResumeSections => ({
  projects: c.projects,
  experience: c.experience,
  certificates: c.certificates,
});

/**
 * Step 2-3: stores the form and both extraction results BEFORE the user edits
 * anything (H1 must compare untouched output, ADR 0013 §4), then returns the
 * skills to show on the confirm page.
 */
export async function saveResume(sessionId: string, content: ResumeContent, text: string): Promise<SuggestedSkill[]> {
  const found: ai.Extraction = text.trim()
    ? await ai.extractSkills(text, sectionsOf(content))
    : { proposed: [], baseline: [], evidence: {} };
  return withTransaction(async (db) => {
    const known = await repo.skillsByName(db, [...content.selected_skills, ...found.proposed, ...found.baseline]);
    const unknown = content.selected_skills.filter((n) => !known.has(n));
    if (unknown.length) throw new HttpError(400, "UNKNOWN_SKILL", `Unknown skill: ${unknown.slice(0, 5).join(", ")}`);

    await repo.saveResume(db, sessionId, content);
    const ids = (names: string[]) => names.filter((n) => known.has(n)).map((n) => known.get(n)!.id);
    await repo.saveExtraction(db, sessionId, "PROPOSED", ids(found.proposed));
    await repo.saveExtraction(db, sessionId, "BASELINE", ids(found.baseline));

    const suggested = new Map<string, SuggestedSkill>();
    for (const [names, source] of [[content.selected_skills, "SELECTED"], [found.proposed, "EXTRACTED"]] as const) {
      for (const n of names) {
        const k = known.get(n);
        if (k && !suggested.has(n)) {
          const { level, has_certificate } = evidenceLevel(found.evidence[n]);
          suggested.set(n, {
            skill_name: n, category: k.category, type: skillType(k.category), source,
            evidence_level: level, has_certificate, evidence: found.evidence[n] ?? null,
          });
        }
      }
    }
    return [...suggested.values()];
  });
}

/** Step 3-4: confirmed skills -> model -> top 3 families -> Skill Gap rows. */
export async function confirmSkills(sessionId: string, names: string[]): Promise<CareerResult[]> {
  const content = await repo.findResumeContent(pool, sessionId);
  if (content === null) throw new HttpError(409, "RESUME_REQUIRED", "Submit the resume first");
  // Evidence is recomputed from the stored resume, never taken from the browser (ADR 0016)
  const [prediction, found] = await Promise.all([
    ai.predictFamilies(names),
    ai.extractSkills("", sectionsOf(content)),
  ]);
  await withTransaction(async (db) => {
    const selected = content.selected_skills;
    const extracted = new Set(await repo.findProposedExtraction(db, sessionId));
    const profileSkills = prediction.top.flatMap((t) => t.profile.map((p) => p.skill));
    const known = await repo.skillsByName(db, [...names, ...profileSkills]);
    const unknown = names.filter((n) => !known.has(n));
    if (unknown.length) throw new HttpError(400, "UNKNOWN_SKILL", `Unknown skill: ${unknown.slice(0, 5).join(", ")}`);

    const selectedSet = new Set(selected);
    await repo.saveUserSkills(db, sessionId, names.map((n) => {
      const { level, has_certificate } = evidenceLevel(found.evidence[n]);
      return { id: known.get(n)!.id, source: skillSource(n, selectedSet, extracted), level, hasCertificate: has_certificate };
    }));

    const userSkills = new Set(names);
    await repo.saveResults(db, sessionId, prediction.model_version, prediction.top.slice(0, TOP_FAMILIES).map((t, i) => ({
      familyCode: t.family_code,
      rank: i + 1,
      score: t.score,
      gap: t.profile.filter((p) => known.has(p.skill)).map((p) => ({
        skillId: known.get(p.skill)!.id,
        status: gapStatus(p.skill, userSkills),
        share: p.share,
      })),
    })));
  });
  return getResults(sessionId);
}

export interface CareerResult {
  rank: number;
  family_code: string;
  family_name: string;
  score: number;
  model_version: string;
  skills: {
    skill_name: string;
    type: "HARD" | "SOFT";
    status: string;
    posting_share: number;
    user_selected: boolean;
    /** set only for skills the user confirmed; null for sessions before migration 034 */
    evidence_level: EvidenceLevel | null;
    has_certificate: boolean;
  }[];
}

export async function getResults(sessionId: string): Promise<CareerResult[]> {
  const out: CareerResult[] = [];
  for (const row of await repo.findResults(sessionId)) {
    let res = out[out.length - 1];
    if (!res || res.rank !== row.rank_position) {
      res = {
        rank: row.rank_position,
        family_code: row.family_code,
        family_name: row.family_name,
        score: Number(row.score),
        model_version: row.algorithm_version,
        skills: [],
      };
      out.push(res);
    }
    if (row.skill_name) {
      res.skills.push({
        skill_name: row.skill_name,
        type: skillType(row.category ?? ""),
        status: row.status ?? "NOT_IDENTIFIED",
        posting_share: Number(row.posting_share ?? 0),
        user_selected: row.user_selected ?? false,
        evidence_level: row.evidence_level,
        has_certificate: row.has_certificate ?? false,
      });
    }
  }
  return out;
}

export async function saveGapSelection(sessionId: string, names: string[]): Promise<void> {
  if ((await repo.saveGapSelection(sessionId, names)) === 0) {
    throw new HttpError(400, "VALIDATION_ERROR", "None of the skills is on the Skill Gap page");
  }
}

export async function recordTask(sessionId: string, taskNo: number, event: "start" | "finish", success: boolean | null): Promise<void> {
  if (event === "start") return repo.startTask(sessionId, taskNo);
  if (!(await repo.finishTask(sessionId, taskNo, success!))) throw new HttpError(409, "TASK_NOT_STARTED", "Start the task first");
}

/** Step 7: every active item must be answered (Cronbach's alpha needs complete rows). */
export async function saveSurvey(sessionId: string, answers: { itemNo: number; score: number }[], comment: string | null): Promise<void> {
  const items = await repo.activeSurveyItems();
  if (items.size === 0) throw new HttpError(409, "SURVEY_NOT_READY", "No questionnaire items yet");
  const given = new Set(answers.map((a) => a.itemNo));
  if (answers.some((a) => !items.has(a.itemNo)) || [...items.keys()].some((n) => !given.has(n))) {
    throw new HttpError(400, "VALIDATION_ERROR", `Answer each of the ${items.size} items exactly once`);
  }
  await withTransaction((db) =>
    repo.saveSurvey(db, sessionId, answers.map((a) => ({ itemId: items.get(a.itemNo)!, score: a.score })), comment),
  );
}
