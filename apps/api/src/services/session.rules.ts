// Business rules of the result and Skill Gap pages (RESUME_ONLY_DESIGN §6, ADR 0013 §7).
// Pure functions so they can be unit-tested without a database.

export type SkillSource = "SELECTED" | "EXTRACTED" | "ADDED";
export type GapStatus = "IDENTIFIED" | "NOT_IDENTIFIED";

// ponytail: first guess at the Hard/Soft split by ESCO category; confirm in Phase 7 (ADR 0013)
const SOFT_CATEGORIES = new Set(["COMMUNICATION", "BUSINESS"]);

export function skillType(category: string): "HARD" | "SOFT" {
  return SOFT_CATEGORIES.has(category) ? "SOFT" : "HARD";
}

/** Where a confirmed skill came from (migration 025). */
export function skillSource(name: string, selected: Set<string>, extracted: Set<string>): SkillSource {
  if (selected.has(name)) return "SELECTED";
  if (extracted.has(name)) return "EXTRACTED";
  return "ADDED";
}

/** Never "missing": a skill the user did not list is only "not identified yet". */
export function gapStatus(skill: string, userSkills: Set<string>): GapStatus {
  return userSkills.has(skill) ? "IDENTIFIED" : "NOT_IDENTIFIED";
}

/** Items of each resume section that mention a skill (AI /extract "evidence"). */
export interface EvidenceCounts {
  projects: number;
  experience: number;
  certificates: number;
}

export type EvidenceLevel = 1 | 2 | 3;

/**
 * ADR 0016: the best evidence found in the resume. 1 = named only (no project or
 * work evidence found yet), 2 = used in a project, 3 = used at work / internship.
 * A certificate is a flag, not a level.
 */
export function evidenceLevel(c: EvidenceCounts | undefined): { level: EvidenceLevel; has_certificate: boolean } {
  const level: EvidenceLevel = c && c.experience > 0 ? 3 : c && c.projects > 0 ? 2 : 1;
  return { level, has_certificate: (c?.certificates ?? 0) > 0 };
}

/** 6 characters A-Z / 0-9 shown on screen so the researcher can note help requests. */
export function shortCode(random: () => number = Math.random): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(random() * chars.length)]).join("");
}
