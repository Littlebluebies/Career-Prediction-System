// Shapes of `data` returned by the user flow API (apps/api, RESUME_ONLY_DESIGN §9).

export interface Major {
  major_id: number;
  branch_name: string;
  major_name: string;
}

export interface CareerFamily {
  family_code: string;
  family_name: string;
}

export interface SkillOption {
  skill_name: string;
  category: string;
}

export interface SuggestedSkill extends SkillOption {
  type: "HARD" | "SOFT";
  source: "SELECTED" | "EXTRACTED";
}

export interface GapSkill {
  skill_name: string;
  type: "HARD" | "SOFT";
  status: "IDENTIFIED" | "NOT_IDENTIFIED";
  posting_share: number;
  user_selected: boolean;
}

export interface CareerResult {
  rank: number;
  family_code: string;
  family_name: string;
  score: number;
  model_version: string;
  skills: GapSkill[];
}

export interface SurveyItem {
  item_no: number;
  dimension: "CONTENT" | "USABILITY" | "USEFULNESS";
  item_text: string;
}

/** Resume content sent to the server. Contact details are NOT here (ADR 0013 §2). */
export interface ResumeContent {
  skills_text: string;
  selected_skills: string[];
  projects: string[];
  experience: string[];
  certificates: string[];
}
