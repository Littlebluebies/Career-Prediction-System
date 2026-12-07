import { env } from "./env";

// Settings for calling the internal Python AI Service (API.md §34-35).
export const aiConfig = {
  baseUrl: env.aiServiceUrl,
  healthTimeoutMs: 3000,
  // /extract and /predict take milliseconds; allow for a cold start
  requestTimeoutMs: 10000,
} as const;
