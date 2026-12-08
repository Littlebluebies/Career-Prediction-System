// Shape of GET /api/v1/researcher/overview (apps/api researcher.service.ts).

export interface ResearcherOverview {
  quota_per_program: number;
  quota: { program: string; started: number; finished: number }[];
  hit_at_3: { program: string | null; gender: string | null; grouping: "ALL" | "PROGRAM" | "GENDER"; sessions: number; hits: number }[];
  tasks: {
    sessions: number;
    all_success_no_help: number;
    tasks: { task_no: number; finished: number; success: number; help: number; avg_seconds: number | null }[];
  };
  satisfaction: { dimension: string; respondents: number; mean: number | null }[];
}
