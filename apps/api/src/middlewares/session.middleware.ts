import type { RequestHandler } from "express";

import { requireSession } from "../services/session.service";
import { sessionId } from "../validators/session.validators";

// Temporary session instead of login (CLAUDE.md §6): the browser keeps the id
// from POST /sessions and sends it as X-Session-Id on every /sessions/me call.
// ponytail: header, not cookie — the web app runs on another origin; no cookie-parser or CSRF setup needed
export const sessionAuth: RequestHandler = async (req, res, next) => {
  try {
    const session = await requireSession(sessionId(req.header("X-Session-Id")));
    res.locals.sessionId = session.session_id;
    next();
  } catch (err) {
    next(err);
  }
};
