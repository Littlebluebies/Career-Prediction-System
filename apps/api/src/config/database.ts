import { Pool, type PoolClient } from "pg";

import { env } from "./env";

// One shared connection pool for the whole backend (docs/decisions/0003-database-tooling.md §5).
// Only the Repository Layer may run SQL through it (CLAUDE.md §12).
export const pool = new Pool({
  connectionString: env.databaseUrl,
  // Give up quickly when PostgreSQL is unreachable instead of hanging.
  connectionTimeoutMillis: 3000,
  // Migration 001 sets this as the database default, but a session opened
  // before the migration ran (e.g. the first /health check) would keep the
  // old path, so every connection sets it itself.
  options: "-c search_path=career_system,public",
});

// An idle client can lose its connection (e.g. PostgreSQL restarts).
// Without this listener, that error would crash the whole process.
pool.on("error", (err) => {
  console.error("[database] idle client error:", err.message);
});

/** Runs fn in one transaction: all of its writes are kept, or none (CLAUDE.md §5 data safety). */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
