import { env } from "../config/env";
import { HttpError } from "../middlewares/error.middleware";
import * as repo from "../repositories/researcher.repository";
import { issueToken, LoginLimiter, toCsv, verifyPassword, verifyToken } from "./researcher.auth";

// Service Layer: researcher pages (RESUME_ONLY_DESIGN §7).

// Quota sampling: 43 per programme × 4 = 172 (thesis §9.4, §12.1)
export const QUOTA_PER_PROGRAM = 43;

const limiter = new LoginLimiter();

function configured(): void {
  if (!env.researcherPasswordHash || !env.researcherTokenSecret) {
    throw new HttpError(503, "RESEARCHER_NOT_CONFIGURED", "Researcher sign-in is not configured on this server");
  }
}

export function login(password: string, client: string): { token: string; expires_at: string } {
  configured();
  if (limiter.blocked(client)) throw new HttpError(429, "TOO_MANY_ATTEMPTS", "Too many wrong passwords, try again in 15 minutes");
  if (!verifyPassword(password, env.researcherPasswordHash)) {
    limiter.fail(client);
    throw new HttpError(401, "WRONG_PASSWORD", "Wrong password");
  }
  limiter.succeed(client);
  const { token, expiresAt } = issueToken(env.researcherTokenSecret);
  return { token, expires_at: expiresAt.toISOString() };
}

export function requireResearcher(authorization: string | undefined): void {
  configured();
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!verifyToken(env.researcherTokenSecret, token)) {
    throw new HttpError(401, "RESEARCHER_AUTH_REQUIRED", "Sign in as researcher first");
  }
}

export async function overview() {
  const [quota, hits, tasks, satisfaction] = await Promise.all([
    repo.quota(),
    repo.hitAt3(),
    repo.taskSummary(),
    repo.satisfaction(),
  ]);
  return { quota_per_program: QUOTA_PER_PROGRAM, quota, hit_at_3: hits, tasks, satisfaction };
}

export async function markHelp(shortCode: string, taskNo: number): Promise<void> {
  if (!(await repo.markHelp(shortCode, taskNo))) throw new HttpError(404, "SESSION_NOT_FOUND", `No session with code ${shortCode}`);
}

export function isExportName(name: string): name is repo.ExportName {
  return Object.hasOwn(repo.EXPORTS, name);
}

export async function exportCsv(name: repo.ExportName): Promise<string> {
  return toCsv(await repo.exportRows(name), [...repo.EXPORTS[name].columns]);
}
