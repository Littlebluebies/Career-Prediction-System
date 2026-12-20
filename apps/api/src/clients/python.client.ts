import { aiConfig } from "../config/ai";
import type { EvidenceCounts } from "../services/session.rules";

// The only place in the backend that talks to the Python AI Service
// (docs/decisions/0001-repository-layout.md §5, API.md §64).

interface AiHealthResponse {
  success?: boolean;
  data?: { status?: string };
}

/** Resolves when the AI Service reports healthy; throws otherwise. */
export async function checkHealth(): Promise<void> {
  const response = await fetch(`${aiConfig.baseUrl}/health`, {
    signal: AbortSignal.timeout(aiConfig.healthTimeoutMs),
  });
  if (!response.ok) {
    throw new Error(`AI Service responded with HTTP ${response.status}`);
  }
  const body = (await response.json()) as AiHealthResponse;
  if (body.success !== true || body.data?.status !== "ok") {
    throw new Error("AI Service reported unhealthy");
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${aiConfig.baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(aiConfig.requestTimeoutMs),
  });
  if (!response.ok) {
    throw new Error(`AI Service ${path} responded with HTTP ${response.status}`);
  }
  return ((await response.json()) as { data: T }).data;
}

export interface Extraction {
  proposed: string[];
  baseline: string[];
  /** skill -> items of each section mentioning it (ADR 0016); empty without sections */
  evidence: Record<string, EvidenceCounts>;
}

export interface ResumeSections {
  projects: string[];
  experience: string[];
  certificates: string[];
}

/** Skills found in resume text by the proposed method and the exact-match baseline (H1),
 *  plus per-section evidence counts when the sections are given. */
export async function extractSkills(text: string, sections?: ResumeSections): Promise<Extraction> {
  const data = await post<Extraction>("/extract", { text, sections });
  // an AI container older than ADR 0016 sends no "evidence": every skill is then level 1
  return { ...data, evidence: data.evidence ?? {} };
}

export interface Prediction {
  model_version: string;
  scores: Record<string, number>;
  top: { family_code: string; score: number; profile: { skill: string; share: number }[] }[];
}

/** Score of every career family plus the top 3 with their skill profiles. */
export function predictFamilies(skills: string[]): Promise<Prediction> {
  return post<Prediction>("/predict", { skills });
}
