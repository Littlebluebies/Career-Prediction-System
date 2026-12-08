import { aiConfig } from "../config/ai";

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
}

/** Skills found in resume text by the proposed method and the exact-match baseline (H1). */
export function extractSkills(text: string): Promise<Extraction> {
  return post<Extraction>("/extract", { text });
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
