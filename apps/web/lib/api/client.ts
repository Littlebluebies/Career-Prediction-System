import type {
  CareerFamily,
  CareerResult,
  Major,
  ResumeContent,
  SkillOption,
  SuggestedSkill,
  SurveyItem,
} from "@/types/flow";
import type { BackendHealth } from "@/types/health";
import type { ResearcherOverview } from "@/types/researcher";

// HTTP configuration for calling the Express backend (FOLDER_STRUCTURE §9).
// Components must not call fetch() directly; they call functions from lib/api/.
// The frontend never talks to PostgreSQL or the Python service (CLAUDE.md §5).

// Inlined into the browser bundle at build time because of the NEXT_PUBLIC_ prefix
// (API.md §3, ENVIRONMENT_SETUP §16).
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function requireBaseUrl(): string {
  if (!API_BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not set");
  }
  return API_BASE_URL;
}

interface SuccessResponse<T> {
  success: true;
  data: T;
}

/** Calls the backend health check (ENVIRONMENT_SETUP §32, §40). */
export async function getBackendHealth(): Promise<BackendHealth> {
  // Feature APIs live under /api, but /health is at the backend root,
  // so use only the origin (scheme + host + port) of the base URL.
  const origin = new URL(requireBaseUrl()).origin;

  const response = await fetch(`${origin}/health`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Backend responded with HTTP ${response.status}`);
  }
  const body = (await response.json()) as SuccessResponse<BackendHealth>;
  return body.data;
}

// ---------------------------------------------------------------- user flow (/api/v1)

interface ErrorResponse {
  success: false;
  error: { code: string; message: string };
}

/** Error from the API with its code, e.g. SESSION_EXPIRED. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  sessionId?: string,
  researcherToken?: string,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (sessionId) headers["X-Session-Id"] = sessionId;
  if (researcherToken) headers.Authorization = `Bearer ${researcherToken}`;
  const response = await fetch(`${requireBaseUrl()}/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const json = (await response.json().catch(() => null)) as SuccessResponse<T> | ErrorResponse | null;
  if (!json || !json.success) {
    throw new ApiError(json?.error.code ?? "HTTP_" + response.status, json?.error.message ?? "Request failed");
  }
  return json.data;
}

export const api = {
  reference: () => request<{ majors: Major[]; career_families: CareerFamily[] }>("GET", "/reference"),
  searchSkills: (q: string) => request<SkillOption[]>("GET", `/skills?q=${encodeURIComponent(q)}`),
  surveyItems: () => request<SurveyItem[]>("GET", "/survey-items"),
  createSession: (majorId: number) =>
    request<{ session_id: string; short_code: string }>("POST", "/sessions", { consent: true, major_id: majorId }),
  saveProfile: (sid: string, gender: string, targetFamilies: string[]) =>
    request<null>("PUT", "/sessions/me/profile", { gender, target_families: targetFamilies }, sid),
  saveResume: (sid: string, content: ResumeContent) =>
    request<{ suggested_skills: SuggestedSkill[] }>("PUT", "/sessions/me/resume", { content }, sid),
  confirmSkills: (sid: string, skills: string[]) =>
    request<{ results: CareerResult[] }>("PUT", "/sessions/me/skills", { skills }, sid),
  saveGapSelection: (sid: string, skills: string[]) =>
    request<null>("PUT", "/sessions/me/gap-selection", { skills }, sid),
  task: (sid: string, no: 1 | 2 | 3 | 4, event: "start" | "finish", success?: boolean) =>
    request<null>("POST", `/sessions/me/tasks/${no}`, { event, success }, sid),
  saveSurvey: (sid: string, answers: { item_no: number; score: number }[], comment: string) =>
    request<null>("PUT", "/sessions/me/survey", { answers, comment }, sid),
};

// ---------------------------------------------------------------- researcher (/api/v1/researcher)

export const researcherApi = {
  login: (password: string) => request<{ token: string; expires_at: string }>("POST", "/researcher/login", { password }),
  overview: (token: string) => request<ResearcherOverview>("GET", "/researcher/overview", undefined, undefined, token),
  markHelp: (token: string, code: string, taskNo: number) =>
    request<null>("PATCH", `/researcher/sessions/${encodeURIComponent(code)}/help`, { task_no: taskNo }, undefined, token),
  /** Downloads a CSV export through fetch (the token cannot go in a plain link). */
  async download(token: string, name: "sessions" | "tasks" | "survey" | "extraction"): Promise<void> {
    const response = await fetch(`${requireBaseUrl()}/v1/researcher/export/${name}.csv`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!response.ok) throw new ApiError("HTTP_" + response.status, "Download failed");
    const url = URL.createObjectURL(await response.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
