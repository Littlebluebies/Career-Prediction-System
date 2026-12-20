import type { NextFunction, Request, Response } from "express";

import * as repo from "../repositories/reference.repository";

// Reference data for the forms; read-only, no business rules, so no service layer.

export async function getReference(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [majors, careerFamilies] = await Promise.all([repo.listMajors(), repo.listCareerFamilies()]);
    res.json({ success: true, data: { majors, career_families: careerFamilies } });
  } catch (err) {
    next(err);
  }
}

export async function getSkills(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    res.json({ success: true, data: q.length < 2 ? [] : await repo.searchSkills(q, 20) });
  } catch (err) {
    next(err);
  }
}

export async function getSurveyItems(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await repo.listSurveyItems() });
  } catch (err) {
    next(err);
  }
}
