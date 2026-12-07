import { Router } from "express";

import * as reference from "../controllers/reference.controller";
import * as session from "../controllers/session.controller";
import { sessionAuth } from "../middlewares/session.middleware";

// User flow API (RESUME_ONLY_DESIGN §9), mounted at /api/v1.
// Researcher endpoints (§7, Phase 9) are not here yet.
export const apiRouter = Router();

apiRouter.get("/reference", reference.getReference);
apiRouter.get("/skills", reference.getSkills);
apiRouter.get("/survey-items", reference.getSurveyItems);

apiRouter.post("/sessions", session.createSession);

const me = Router();
me.use(sessionAuth);
me.get("/", session.getSession);
me.put("/profile", session.putProfile);
me.put("/resume", session.putResume);
me.put("/skills", session.putSkills);
me.get("/result", session.getResult);
me.put("/gap-selection", session.putGapSelection);
me.post("/tasks/:no", session.postTask);
me.put("/survey", session.putSurvey);
apiRouter.use("/sessions/me", me);
