import type { NextFunction, Request, Response } from "express";

import * as service from "../services/session.service";
import * as v from "../validators/session.validators";

// Controller Layer: validate input -> call service -> send response (FOLDER_STRUCTURE §13).

type Handler = (req: Request, res: Response) => Promise<unknown>;

/** Express 4 does not catch rejected promises: pass them to the error handler. */
function handle(fn: Handler) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
}

const sid = (res: Response): string => res.locals.sessionId as string;
const ok = (res: Response, data: unknown, status = 200) => res.status(status).json({ success: true, data });

export const createSession = handle(async (req, res) => {
  const { majorId } = v.createSession(req.body);
  ok(res, await service.createSession(majorId), 201);
});

export const getSession = handle(async (_req, res) => {
  const s = await service.requireSession(sid(res));
  ok(res, { short_code: s.short_code, status: s.status });
});

export const putProfile = handle(async (req, res) => {
  const { gender, targetFamilies } = v.profile(req.body);
  await service.saveProfile(sid(res), gender, targetFamilies);
  ok(res, null);
});

export const putResume = handle(async (req, res) => {
  const { content, text } = v.resume(req.body);
  ok(res, { suggested_skills: await service.saveResume(sid(res), content, text) });
});

export const putSkills = handle(async (req, res) => {
  ok(res, { results: await service.confirmSkills(sid(res), v.skillNames(req.body, 1)) });
});

export const getResult = handle(async (_req, res) => {
  ok(res, { results: await service.getResults(sid(res)) });
});

export const putGapSelection = handle(async (req, res) => {
  await service.saveGapSelection(sid(res), v.skillNames(req.body, 1));
  ok(res, null);
});

export const postTask = handle(async (req, res) => {
  const { taskNo, event, success } = v.taskEvent(req.params.no, req.body);
  await service.recordTask(sid(res), taskNo, event, success);
  ok(res, null);
});

export const putSurvey = handle(async (req, res) => {
  const { answers, comment } = v.survey(req.body);
  await service.saveSurvey(sid(res), answers, comment);
  ok(res, null);
});
