-- =============================================================
-- 022_drop_portfolio_and_evidence.sql
-- Resume-only system: no Portfolio input and no evidence model (ADR 0013 §1)
-- Their indexes (021) are dropped with the tables.
-- =============================================================

DROP TABLE skill_evidence;
DROP TABLE portfolio_project;
DROP TABLE portfolio;
