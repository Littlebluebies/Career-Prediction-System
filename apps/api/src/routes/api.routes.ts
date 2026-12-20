import { Router } from "express";

import * as reference from "../controllers/reference.controller";
import * as researcher from "../controllers/researcher.controller";
import * as session from "../controllers/session.controller";
import { sessionAuth } from "../middlewares/session.middleware";

// User flow API (RESUME_ONLY_DESIGN §9), mounted at /api/v1.
// Researcher endpoints (§7) need a token from POST /researcher/login.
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

const research = Router();
research.post("/login", researcher.login);
research.use(researcher.requireResearcher);
research.get("/overview", researcher.overview);
research.patch("/sessions/:code/help", researcher.markHelp);
research.get("/export/:name.csv", researcher.exportCsv);
apiRouter.use("/researcher", research);
