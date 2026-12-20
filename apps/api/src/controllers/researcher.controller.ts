import type { NextFunction, Request, Response } from "express";

import { HttpError } from "../middlewares/error.middleware";
import * as service from "../services/researcher.service";

// Controller Layer: researcher pages (RESUME_ONLY_DESIGN §7).

type Handler = (req: Request, res: Response) => Promise<unknown> | unknown;
const handle = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve()
    .then(() => fn(req, res))
    .catch(next);
};

export const login = handle((req, res) => {
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!password || password.length > 200) throw new HttpError(400, "VALIDATION_ERROR", "password is required");
  res.json({ success: true, data: service.login(password, req.ip ?? "unknown") });
});

/** Middleware: every route after it needs a valid researcher token. */
export function requireResearcher(req: Request, _res: Response, next: NextFunction): void {
  try {
    service.requireResearcher(req.header("Authorization"));
    next();
  } catch (err) {
    next(err);
  }
}

export const overview = handle(async (_req, res) => {
  res.json({ success: true, data: await service.overview() });
});

export const markHelp = handle(async (req, res) => {
  const code = String(req.params.code ?? "").toUpperCase();
  const taskNo = Number(req.body?.task_no);
  if (!/^[A-Z0-9]{6}$/.test(code)) throw new HttpError(400, "VALIDATION_ERROR", "code must be 6 letters or digits");
  if (!Number.isInteger(taskNo) || taskNo < 1 || taskNo > 4) throw new HttpError(400, "VALIDATION_ERROR", "task_no must be 1-4");
  await service.markHelp(code, taskNo);
  res.json({ success: true, data: null });
});

export const exportCsv = handle(async (req, res) => {
  const name = String(req.params.name ?? "");
  if (!service.isExportName(name)) throw new HttpError(404, "NOT_FOUND", "Unknown export");
  res
    .type("text/csv; charset=utf-8")
    .attachment(`${name}.csv`)
    .send(await service.exportCsv(name));
});
