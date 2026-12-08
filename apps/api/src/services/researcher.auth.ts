import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Researcher sign-in (RESUME_ONLY_DESIGN §7): one shared password, stored only
// as a scrypt hash in the environment, and a short-lived signed token.
// ponytail: stateless HMAC token instead of sessions/cookies — the web app and
// API are on different origins, and there is a single researcher role.

export const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

/** "scrypt:<salt hex>:<hash hex>" (no $, which Docker Compose would read as a variable) — what RESEARCHER_PASSWORD_HASH holds. */
export function hashPassword(password: string, salt = randomBytes(16).toString("hex")): string {
  return `scrypt:${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

const sign = (secret: string, payload: string) => createHmac("sha256", secret).update(payload).digest("base64url");

/** Token = "<expiry ms>.<signature>". */
export function issueToken(secret: string, now = Date.now()): { token: string; expiresAt: Date } {
  const expires = now + TOKEN_TTL_MS;
  return { token: `${expires}.${sign(secret, String(expires))}`, expiresAt: new Date(expires) };
}

export function verifyToken(secret: string, token: string, now = Date.now()): boolean {
  const [expires, signature] = token.split(".");
  if (!expires || !signature || !/^\d+$/.test(expires) || Number(expires) < now) return false;
  const expected = Buffer.from(sign(secret, expires));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Counts failed logins per client; blocks after MAX_FAILURES within WINDOW_MS. */
export class LoginLimiter {
  static readonly MAX_FAILURES = 5;
  static readonly WINDOW_MS = 15 * 60 * 1000;
  private readonly failures = new Map<string, { count: number; resetAt: number }>();

  blocked(key: string, now = Date.now()): boolean {
    const f = this.failures.get(key);
    if (f && f.resetAt <= now) this.failures.delete(key);
    return (this.failures.get(key)?.count ?? 0) >= LoginLimiter.MAX_FAILURES;
  }

  fail(key: string, now = Date.now()): void {
    const f = this.failures.get(key);
    if (!f || f.resetAt <= now) this.failures.set(key, { count: 1, resetAt: now + LoginLimiter.WINDOW_MS });
    else f.count += 1;
  }

  succeed(key: string): void {
    this.failures.delete(key);
  }
}

/** CSV with a UTF-8 BOM so Excel shows Thai text correctly. */
export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const cell = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = v instanceof Date ? v.toISOString() : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [columns.join(","), ...rows.map((r) => columns.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
}
