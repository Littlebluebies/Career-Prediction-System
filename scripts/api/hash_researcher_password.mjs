// Prints the RESEARCHER_PASSWORD_HASH value for a password (same format as
// apps/api/src/services/researcher.auth.ts). Usage:
//   node scripts/api/hash_researcher_password.mjs "<password>"
// Also prints a random RESEARCHER_TOKEN_SECRET. Put both in .env, never in Git.
import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password) {
  console.error('Usage: node scripts/api/hash_researcher_password.mjs "<password>"');
  process.exit(1);
}
const salt = randomBytes(16).toString("hex");
console.log(`RESEARCHER_PASSWORD_HASH=scrypt:${salt}:${scryptSync(password, salt, 32).toString("hex")}`);
console.log(`RESEARCHER_TOKEN_SECRET=${randomBytes(32).toString("hex")}`);
